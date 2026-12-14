import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { prisma, PublishStatus } from '@tataouine/db';
import { LocalizedTextSchema, hasPermission } from '@tataouine/shared';
import { z } from 'zod';
import { optionalAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { readBinaryObject, saveBinaryObject } from '../../utils/storage.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';

export async function documentsRoutes(app: FastifyInstance) {
  app.get('/document-categories', async () => {
    const categories = await prisma.documentCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { documents: true } } },
    });
    return { categories };
  });

  app.get('/documents', { preHandler: [optionalAuth] }, async (request) => {
    const {
      categoryCode,
      idm,
      fiscalYear,
      search,
      localityTag,
      status,
      limit = '30',
      offset = '0',
    } = request.query as Record<string, string>;
    const canSeeDrafts = hasPermission(request.user?.role, 'documents', 'update');

    const docs = await prisma.document.findMany({
      where: {
        ...(canSeeDrafts ? (status ? { status: status as PublishStatus } : {}) : { status: PublishStatus.PUBLISHED }),
        ...(categoryCode ? { category: { code: categoryCode } } : {}),
        ...(idm ? { category: { legacyIdm: Number(idm) } } : {}),
        ...(fiscalYear ? { fiscalYear: Number(fiscalYear) } : {}),
        ...(localityTag ? { localityTag } : {}),
      },
      include: {
        category: true,
        media: { select: { id: true, fileName: true, originalName: true, sizeBytes: true, mimeType: true } },
      },
      orderBy: [{ fiscalYear: 'desc' }, { publishedDate: 'desc' }],
    });

    const filtered = search
      ? docs.filter((d) => {
          const q = search.toLowerCase();
          return (
            JSON.stringify(d.titleJson).toLowerCase().includes(q) ||
            JSON.stringify(d.summaryJson || {}).toLowerCase().includes(q) ||
            (d.referenceCode || '').toLowerCase().includes(q)
          );
        })
      : docs;

    const start = Number(offset) || 0;
    const take = Math.min(Number(limit) || 30, 100);
    return {
      items: filtered.slice(start, start + take),
      total: filtered.length,
    };
  });

  app.post(
    '/documents',
    { preHandler: [requirePermission('documents', 'create')] },
    async (request, reply) => {
      const parts = request.parts();
      const fields: Record<string, string> = {};
      let fileBuffer: Buffer | null = null;
      let originalName = 'document.pdf';
      let mimeType = 'application/pdf';

      for await (const part of parts) {
        if (part.type === 'file') {
          originalName = part.filename || 'document.pdf';
          mimeType = part.mimetype;
          fileBuffer = await part.toBuffer();
        } else {
          fields[part.fieldname] = String(part.value ?? '');
        }
      }

      if (!fileBuffer) {
        return reply.status(400).send({ error: 'Fichier PDF requis.' });
      }
      if (fileBuffer.length > 25 * 1024 * 1024) {
        return reply.status(413).send({ error: 'Taille maximale dépassée (25 Mo).' });
      }
      if (fileBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        return reply.status(400).send({ error: 'Le fichier envoyé n’est pas un PDF valide (%PDF- manquant).' });
      }

      const metaSchema = z.object({
        categoryCode: z.string().min(1),
        referenceCode: z.string().optional(),
        fiscalYear: z.coerce.number().int().min(1956).max(2035),
        localityTag: z.string().optional(),
        titleJson: z.string().transform((s) => LocalizedTextSchema.parse(JSON.parse(s))),
        status: z.nativeEnum(PublishStatus).default(PublishStatus.DRAFT),
      });

      const parsed = metaSchema.safeParse(fields);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Métadonnées invalides', details: parsed.error.flatten() });
      }

      const category = await prisma.documentCategory.findUnique({
        where: { code: parsed.data.categoryCode },
      });
      if (!category) {
        return reply.status(404).send({ error: `Catégorie '${parsed.data.categoryCode}' introuvable.` });
      }

      const sha256 = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      const safeFileName = `${Date.now()}-${originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

      let media = await prisma.mediaAsset.findUnique({ where: { sha256 } });
      if (!media) {
        const stored = await saveBinaryObject({
          folder: 'pdfs',
          fileName: safeFileName,
          mimeType,
          buffer: fileBuffer,
        });
        media = await prisma.mediaAsset.create({
          data: {
            fileName: safeFileName,
            originalName,
            mimeType,
            sizeBytes: fileBuffer.length,
            sha256,
            storagePath: stored.storagePath,
          },
        });
      }

      const doc = await prisma.document.create({
        data: {
          categoryId: category.id,
          mediaId: media.id,
          referenceCode: parsed.data.referenceCode,
          titleJson: parsed.data.titleJson,
          fiscalYear: parsed.data.fiscalYear,
          localityTag: parsed.data.localityTag,
          publishedDate: new Date(),
          status: parsed.data.status,
          uploaderId: request.user.sub,
        },
        include: { category: true, media: true },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPLOAD_DOCUMENT',
        entityType: 'Document',
        entityId: doc.id,
        afterJson: { referenceCode: doc.referenceCode, category: category.code },
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['documents']);
      return reply.status(201).send({ document: doc });
    }
  );

  app.get('/documents/:id/download', { preHandler: [optionalAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const doc = await prisma.document.findUnique({
      where: { id },
      include: { media: true },
    });
    const canSeeDrafts = hasPermission(request.user?.role, 'documents', 'update');
    if (!doc || (!canSeeDrafts && doc.status !== PublishStatus.PUBLISHED)) {
      return reply.status(404).send({ error: 'Document introuvable' });
    }

    const buffer = await readBinaryObject(doc.media.storagePath);
    if (!buffer) {
      return reply.status(404).send({ error: 'Fichier physique introuvable sur le stockage' });
    }

    await prisma.document.update({
      where: { id },
      data: { downloadCount: { increment: 1 } },
    });

    const mime = doc.media.mimeType || 'application/pdf';
    const disposition = mime === 'application/pdf' ? 'inline' : 'attachment';
    reply
      .header('Content-Type', mime)
      .header('Content-Disposition', `${disposition}; filename="${encodeURIComponent(doc.media.originalName)}"`)
      .send(buffer);
  });

  app.patch(
    '/documents/:id/status',
    { preHandler: [requirePermission('documents', 'publish')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({ status: z.nativeEnum(PublishStatus) });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const updated = await prisma.document.update({
        where: { id },
        data: { status: parsed.data.status },
      });
      return { document: updated };
    }
  );

  app.delete(
    '/documents/:id',
    { preHandler: [requirePermission('documents', 'delete')] },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.document.delete({ where: { id } });
      return { ok: true };
    }
  );
}
