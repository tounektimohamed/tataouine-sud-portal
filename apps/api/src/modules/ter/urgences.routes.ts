import type { FastifyInstance } from 'fastify';
import { prisma, Prisma, PublishStatus, TranslationStatus } from '@tataouine/db';
import { LocalizedTextSchema } from '@tataouine/shared';
import { z } from 'zod';
import { optionalAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';
import {
  canManageResource,
  handlePrismaMutationError,
  requirePublishResponse,
  validatePublishLocalized,
} from './helpers.js';

const optionalLocalized = LocalizedTextSchema.optional();
const requiredLocalized = LocalizedTextSchema;

export async function urgencesRoutes(app: FastifyInstance) {
  app.get('/urgences', { preHandler: [optionalAuth] }, async (request) => {
    const { all } = request.query as { all?: string };
    const showAll = all === 'true' && canManageResource(request, 'urgences');
    const items = await prisma.numeroUrgence.findMany({
      where: showAll ? {} : { isActive: true, status: PublishStatus.PUBLISHED },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return { items };
  });

  app.get('/urgences/:id', { preHandler: [optionalAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const item = await prisma.numeroUrgence.findFirst({
      where: { OR: [{ id }, { code: id }] },
    });
    if (!item) return reply.status(404).send({ error: 'Numéro d’urgence introuvable' });
    if (!canManageResource(request, 'urgences') && (!item.isActive || item.status !== PublishStatus.PUBLISHED)) {
      return reply.status(404).send({ error: 'Numéro d’urgence introuvable' });
    }
    return { item };
  });

  app.post(
    '/urgences',
    { preHandler: [requirePermission('urgences', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        code: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9_-]+$/, 'Code alphanumérique requis'),
        nameJson: requiredLocalized,
        phone: z.string().trim().min(1).max(120),
        secondaryPhone: z.string().trim().max(120).nullable().optional(),
        hoursJson: requiredLocalized,
        whenToCallJson: requiredLocalized,
        notesJson: LocalizedTextSchema.nullable().optional(),
        icon: z.string().trim().max(60).nullable().optional(),
        colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).nullable().optional(),
        sortOrder: z.number().int().default(0),
        isActive: z.boolean().default(true),
        status: z.nativeEnum(PublishStatus).default(PublishStatus.DRAFT),
        translationStatus: z.nativeEnum(TranslationStatus).default(TranslationStatus.TO_VALIDATE),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      if (parsed.data.status === PublishStatus.PUBLISHED) {
        if (!requirePublishResponse(request, reply, 'urgences')) return;
        if (
          !validatePublishLocalized(reply, [
            { label: 'nom du service', value: parsed.data.nameJson },
            { label: 'horaires', value: parsed.data.hoursJson },
            { label: 'quand appeler', value: parsed.data.whenToCallJson },
          ])
        ) {
          return;
        }
      }

      try {
        const created = await prisma.numeroUrgence.create({
          data: {
            ...parsed.data,
            code: parsed.data.code.toUpperCase(),
            secondaryPhone: parsed.data.secondaryPhone ?? null,
            notesJson: parsed.data.notesJson ?? undefined,
            icon: parsed.data.icon ?? undefined,
            colorHex: parsed.data.colorHex ?? undefined,
            source: parsed.data.source ?? undefined,
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'CREATE_NUMERO_URGENCE',
          entityType: 'NumeroUrgence',
          entityId: created.id,
          afterJson: { code: created.code, phone: created.phone, status: created.status },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['urgences']);
        return reply.status(201).send({ item: created });
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Numéro d’urgence');
      }
    }
  );

  app.patch(
    '/urgences/:id',
    { preHandler: [requirePermission('urgences', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        code: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9_-]+$/).optional(),
        nameJson: optionalLocalized,
        phone: z.string().trim().min(1).max(120).optional(),
        secondaryPhone: z.string().trim().max(120).nullable().optional(),
        hoursJson: optionalLocalized,
        whenToCallJson: optionalLocalized,
        notesJson: LocalizedTextSchema.nullable().optional(),
        icon: z.string().trim().max(60).nullable().optional(),
        colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).nullable().optional(),
        sortOrder: z.number().int().optional(),
        isActive: z.boolean().optional(),
        status: z.nativeEnum(PublishStatus).optional(),
        translationStatus: z.nativeEnum(TranslationStatus).optional(),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const existing = await prisma.numeroUrgence.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Numéro d’urgence introuvable' });

      if (parsed.data.status === PublishStatus.PUBLISHED) {
        if (!requirePublishResponse(request, reply, 'urgences')) return;
        if (
          !validatePublishLocalized(reply, [
            { label: 'nom du service', value: parsed.data.nameJson ?? existing.nameJson },
            { label: 'horaires', value: parsed.data.hoursJson ?? existing.hoursJson },
            { label: 'quand appeler', value: parsed.data.whenToCallJson ?? existing.whenToCallJson },
          ])
        ) {
          return;
        }
      }

      try {
        const updated = await prisma.numeroUrgence.update({
          where: { id },
          data: {
            ...(parsed.data.code ? { code: parsed.data.code.toUpperCase() } : {}),
            ...(parsed.data.nameJson ? { nameJson: parsed.data.nameJson } : {}),
            ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
            ...(parsed.data.secondaryPhone !== undefined ? { secondaryPhone: parsed.data.secondaryPhone } : {}),
            ...(parsed.data.hoursJson ? { hoursJson: parsed.data.hoursJson } : {}),
            ...(parsed.data.whenToCallJson ? { whenToCallJson: parsed.data.whenToCallJson } : {}),
            ...(parsed.data.notesJson !== undefined
              ? { notesJson: parsed.data.notesJson === null ? Prisma.DbNull : parsed.data.notesJson }
              : {}),
            ...(parsed.data.icon !== undefined ? { icon: parsed.data.icon } : {}),
            ...(parsed.data.colorHex !== undefined ? { colorHex: parsed.data.colorHex } : {}),
            ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
            ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
            ...(parsed.data.status ? { status: parsed.data.status } : {}),
            ...(parsed.data.translationStatus ? { translationStatus: parsed.data.translationStatus } : {}),
            ...(parsed.data.source !== undefined ? { source: parsed.data.source } : {}),
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'UPDATE_NUMERO_URGENCE',
          entityType: 'NumeroUrgence',
          entityId: updated.id,
          afterJson: { code: updated.code, phone: updated.phone, status: updated.status, isActive: updated.isActive },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['urgences']);
        return { item: updated };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Numéro d’urgence');
      }
    }
  );

  app.delete(
    '/urgences/:id',
    { preHandler: [requirePermission('urgences', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      try {
        const deleted = await prisma.numeroUrgence.delete({ where: { id } });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'DELETE_NUMERO_URGENCE',
          entityType: 'NumeroUrgence',
          entityId: deleted.id,
          beforeJson: { code: deleted.code },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['urgences']);
        return { ok: true };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Numéro d’urgence');
      }
    }
  );
}
