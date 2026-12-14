import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { prisma, PublishStatus } from '@tataouine/db';
import {
  LocalizedTextSchema,
  PageBlockInputSchema,
  StrictPublishedLocalizedTextSchema,
  hasPermission,
} from '@tataouine/shared';
import { z } from 'zod';
import { optionalAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { sanitizeLocalizedRichText } from '../../utils/sanitize.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';

function sanitizeBlockInput(b: any) {
  if (b.type === 'RICH_TEXT' && b.contentJson?.body) {
    return {
      ...b,
      contentJson: {
        ...b.contentJson,
        body: sanitizeLocalizedRichText(b.contentJson.body),
      },
    };
  }
  return b;
}

export async function pagesRoutes(app: FastifyInstance) {
  app.get('/pages', { preHandler: [optionalAuth] }, async (request) => {
    const { status, templateKey } = request.query as {
      status?: PublishStatus;
      templateKey?: string;
    };
    const canSeeDrafts = hasPermission(request.user?.role, 'pages', 'update');

    const pages = await prisma.page.findMany({
      where: {
        ...(canSeeDrafts ? (status ? { status } : {}) : { status: PublishStatus.PUBLISHED }),
        ...(templateKey ? { templateKey } : {}),
      },
      orderBy: { slug: 'asc' },
      include: {
        _count: { select: { blocks: true } },
      },
    });
    return { pages };
  });

  app.get('/pages/preview/*', { preHandler: [optionalAuth] }, async (request, reply) => {
    const wildcard = (request.params as { '*': string })['*'] || 'home';
    const slug = wildcard.replace(/^\/+|\/+$/g, '') || 'home';
    const { token } = request.query as { token?: string };
    const canSeeDrafts = hasPermission(request.user?.role, 'pages', 'update');

    const page = await prisma.page.findUnique({
      where: { slug },
      include: { blocks: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!page) return reply.status(404).send({ error: `Page '${slug}' introuvable.` });

    const validToken = Boolean(token && page.previewToken && token === page.previewToken);
    if (!canSeeDrafts && !validToken && page.status !== PublishStatus.PUBLISHED) {
      return reply.status(403).send({ error: 'Jeton de prévisualisation invalide.' });
    }
    return { page, isPreview: true };
  });

  app.get('/pages/*', { preHandler: [optionalAuth] }, async (request, reply) => {
    const wildcard = (request.params as { '*': string })['*'] || 'home';
    const slug = wildcard.replace(/^\/+|\/+$/g, '') || 'home';
    const canSeeDrafts = hasPermission(request.user?.role, 'pages', 'update');

    const page = await prisma.page.findUnique({
      where: { slug },
      include: {
        blocks: {
          where: canSeeDrafts ? {} : { isVisible: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!page || (!canSeeDrafts && page.status !== PublishStatus.PUBLISHED)) {
      return reply.status(404).send({ error: `Page '${slug}' introuvable ou non publiée.` });
    }
    return { page };
  });

  app.post(
    '/pages',
    { preHandler: [requirePermission('pages', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        slug: z.string().trim().min(1).max(160),
        templateKey: z.string().default('T4'),
        titleJson: LocalizedTextSchema,
        seoDescJson: LocalizedTextSchema.optional(),
        breadcrumbParent: z.string().optional(),
        blocks: z.array(PageBlockInputSchema).default([]),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const cleanSlug = parsed.data.slug.replace(/^\/+|\/+$/g, '');
      const existing = await prisma.page.findUnique({ where: { slug: cleanSlug } });
      if (existing) return reply.status(409).send({ error: 'Une page avec ce slug existe déjà.' });

      const page = await prisma.page.create({
        data: {
          slug: cleanSlug,
          templateKey: parsed.data.templateKey,
          titleJson: parsed.data.titleJson,
          seoDescJson: parsed.data.seoDescJson,
          breadcrumbParent: parsed.data.breadcrumbParent,
          status: PublishStatus.DRAFT,
          authorId: request.user.sub,
          blocks: {
            create: parsed.data.blocks.map((b, idx) => ({
              type: b.type,
              sectionKey: b.sectionKey,
              contentJson: b.contentJson,
              settingsJson: b.settingsJson,
              sortOrder: b.sortOrder ?? idx + 1,
              isVisible: b.isVisible,
            })),
          },
        },
        include: { blocks: { orderBy: { sortOrder: 'asc' } } },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CREATE_PAGE',
        entityType: 'Page',
        entityId: page.id,
        afterJson: { slug: page.slug },
        ipAddress: request.ip,
      });

      return reply.status(201).send({ page });
    }
  );

  app.put(
    '/pages/:id/blocks',
    { preHandler: [requirePermission('pages', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        titleJson: LocalizedTextSchema.optional(),
        blocks: z.array(PageBlockInputSchema),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const page = await prisma.page.findUnique({ where: { id }, include: { blocks: true } });
      if (!page) return reply.status(404).send({ error: 'Page introuvable' });

      await prisma.$transaction(async (tx) => {
        if (parsed.data.titleJson) {
          await tx.page.update({ where: { id }, data: { titleJson: parsed.data.titleJson } });
        }
        await tx.pageBlock.deleteMany({ where: { pageId: id } });
        for (let i = 0; i < parsed.data.blocks.length; i++) {
          const b = sanitizeBlockInput(parsed.data.blocks[i]);
          await tx.pageBlock.create({
            data: {
              pageId: id,
              type: b.type,
              sectionKey: b.sectionKey,
              contentJson: b.contentJson,
              settingsJson: b.settingsJson,
              sortOrder: b.sortOrder ?? i + 1,
              isVisible: b.isVisible,
            },
          });
        }
        const lastRev = await tx.pageRevision.findFirst({
          where: { pageId: id },
          orderBy: { version: 'desc' },
          select: { version: true },
        });
        await tx.pageRevision.create({
          data: {
            pageId: id,
            version: (lastRev?.version ?? 0) + 1,
            titleJson: parsed.data.titleJson ?? (page.titleJson as any),
            blocksJson: parsed.data.blocks.map(sanitizeBlockInput) as any,
            note: 'Sauvegarde blocs CMS',
            authorId: request.user.sub,
          },
        });
      });

      const updated = await prisma.page.findUnique({
        where: { id },
        include: { blocks: { orderBy: { sortOrder: 'asc' } } },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_PAGE_BLOCKS',
        entityType: 'Page',
        entityId: id,
        beforeJson: { blockCount: page.blocks.length },
        afterJson: { blockCount: updated?.blocks.length },
        ipAddress: request.ip,
      });

      if (page.status === PublishStatus.PUBLISHED) {
        await triggerFrontendRevalidation(['pages']);
      }

      return { page: updated };
    }
  );

  app.get(
    '/pages/:id/revisions',
    { preHandler: [requirePermission('pages', 'update')] },
    async (request) => {
      const { id } = request.params as { id: string };
      const revisions = await prisma.pageRevision.findMany({
        where: { pageId: id },
        orderBy: { version: 'desc' },
        take: 25,
        include: { author: { select: { username: true, fullName: true } } },
      });
      return { revisions };
    }
  );

  app.post(
    '/pages/:id/restore/:revId',
    { preHandler: [requirePermission('pages', 'update')] },
    async (request, reply) => {
      const { id, revId } = request.params as { id: string; revId: string };
      const rev = await prisma.pageRevision.findFirst({ where: { id: revId, pageId: id } });
      if (!rev) return reply.status(404).send({ error: 'Révision introuvable' });

      const blocks = Array.isArray(rev.blocksJson) ? (rev.blocksJson as any[]) : [];
      await prisma.$transaction(async (tx) => {
        await tx.page.update({ where: { id }, data: { titleJson: rev.titleJson as any } });
        await tx.pageBlock.deleteMany({ where: { pageId: id } });
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          await tx.pageBlock.create({
            data: {
              pageId: id,
              type: b.type,
              sectionKey: b.sectionKey,
              contentJson: b.contentJson,
              settingsJson: b.settingsJson,
              sortOrder: b.sortOrder ?? i + 1,
              isVisible: b.isVisible ?? true,
            },
          });
        }
      });

      const updated = await prisma.page.findUnique({
        where: { id },
        include: { blocks: { orderBy: { sortOrder: 'asc' } } },
      });
      await triggerFrontendRevalidation(['pages']);
      return { page: updated };
    }
  );

  app.post(
    '/pages/:id/preview-token',
    { preHandler: [requirePermission('pages', 'update')] },
    async (request) => {
      const { id } = request.params as { id: string };
      const previewToken = crypto.randomBytes(20).toString('hex');
      const updated = await prisma.page.update({
        where: { id },
        data: { previewToken },
        select: { id: true, slug: true, previewToken: true },
      });
      return updated;
    }
  );

  app.patch(
    '/pages/:id/status',
    { preHandler: [requirePermission('pages', 'publish')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({ status: z.nativeEnum(PublishStatus) });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const page = await prisma.page.findUnique({ where: { id } });
      if (!page) return reply.status(404).send({ error: 'Page introuvable' });

      if (parsed.data.status === PublishStatus.PUBLISHED) {
        const titleCheck = StrictPublishedLocalizedTextSchema.safeParse(page.titleJson);
        if (!titleCheck.success) {
          return reply.status(400).send({
            error: 'Les 3 langues (ar, fr, en) sont obligatoires dans le titre avant publication.',
            details: titleCheck.error.flatten(),
          });
        }
      }

      const updated = await prisma.page.update({
        where: { id },
        data: {
          status: parsed.data.status,
          publishedAt: parsed.data.status === PublishStatus.PUBLISHED ? new Date() : page.publishedAt,
        },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: `PAGE_STATUS_${parsed.data.status}`,
        entityType: 'Page',
        entityId: id,
        beforeJson: { status: page.status },
        afterJson: { status: updated.status },
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['pages']);
      return { page: updated };
    }
  );

  app.delete(
    '/pages/:id',
    { preHandler: [requirePermission('pages', 'delete')] },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.page.delete({ where: { id } });
      return { ok: true };
    }
  );
}
