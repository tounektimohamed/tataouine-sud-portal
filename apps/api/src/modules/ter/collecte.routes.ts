import type { FastifyInstance } from 'fastify';
import { prisma, PublishStatus, TranslationStatus, WasteType, AlertLevel } from '@tataouine/db';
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
const nullableLocalized = LocalizedTextSchema.nullable().optional();

function activeAlertWhere(now = new Date()) {
  return {
    isActive: true,
    status: PublishStatus.PUBLISHED,
    AND: [
      { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
      { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
    ],
  };
}

function sortCreneaux<T extends { dayOfWeek: number | null; sortOrder: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const dayA = a.dayOfWeek ?? 99;
    const dayB = b.dayOfWeek ?? 99;
    return dayA - dayB || a.sortOrder - b.sortOrder;
  });
}

export async function collecteRoutes(app: FastifyInstance) {
  // ------------------------------------------------------------
  // LECTURE PUBLIQUE (+ accès complet admin via ?all=true)
  // ------------------------------------------------------------

  app.get('/collecte/quartiers', { preHandler: [optionalAuth] }, async (request) => {
    const { all } = request.query as { all?: string };
    const showAll = all === 'true' && canManageResource(request, 'collecte');
    const items = await prisma.quartier.findMany({
      where: showAll ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { creneaux: true } } },
    });
    return { items };
  });

  app.get('/collecte/creneaux', { preHandler: [optionalAuth] }, async (request) => {
    const { quartierId, all } = request.query as { quartierId?: string; all?: string };
    const showAll = all === 'true' && canManageResource(request, 'collecte');
    const items = await prisma.creneauCollecte.findMany({
      where: {
        ...(quartierId ? { quartierId } : {}),
        ...(showAll ? {} : { isActive: true, quartier: { isActive: true } }),
      },
      include: { quartier: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return { items: sortCreneaux(items) };
  });

  app.get('/collecte/alertes', { preHandler: [optionalAuth] }, async (request) => {
    const { all } = request.query as { all?: string };
    const showAll = all === 'true' && canManageResource(request, 'collecte');
    const items = await prisma.collecteAlerte.findMany({
      where: showAll ? {} : activeAlertWhere(),
      orderBy: [{ createdAt: 'desc' }],
    });
    return { items };
  });

  app.get('/collecte/calendrier', async () => {
    const [quartiers, creneaux, alertes] = await Promise.all([
      prisma.quartier.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.creneauCollecte.findMany({
        where: { isActive: true, quartier: { isActive: true } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.collecteAlerte.findMany({
        where: activeAlertWhere(),
        orderBy: [{ createdAt: 'desc' }],
      }),
    ]);
    return { quartiers, creneaux: sortCreneaux(creneaux), alertes };
  });

  // ------------------------------------------------------------
  // ADMIN — QUARTIERS
  // ------------------------------------------------------------

  app.post(
    '/collecte/quartiers',
    { preHandler: [requirePermission('collecte', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        code: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9_-]+$/, 'Code alphanumérique requis'),
        nameJson: LocalizedTextSchema,
        descriptionJson: nullableLocalized,
        isActive: z.boolean().default(true),
        sortOrder: z.number().int().default(0),
        translationStatus: z.nativeEnum(TranslationStatus).default(TranslationStatus.TO_VALIDATE),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      try {
        const created = await prisma.quartier.create({
          data: {
            ...parsed.data,
            code: parsed.data.code.toUpperCase(),
            descriptionJson: parsed.data.descriptionJson ?? undefined,
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'CREATE_QUARTIER',
          entityType: 'Quartier',
          entityId: created.id,
          afterJson: { code: created.code, nameJson: created.nameJson },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return reply.status(201).send({ item: created });
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Quartier');
      }
    }
  );

  app.patch(
    '/collecte/quartiers/:id',
    { preHandler: [requirePermission('collecte', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        code: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9_-]+$/).optional(),
        nameJson: optionalLocalized,
        descriptionJson: nullableLocalized,
        isActive: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
        translationStatus: z.nativeEnum(TranslationStatus).optional(),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      try {
        const updated = await prisma.quartier.update({
          where: { id },
          data: {
            ...parsed.data,
            ...(parsed.data.code ? { code: parsed.data.code.toUpperCase() } : {}),
            descriptionJson: parsed.data.descriptionJson === null ? undefined : parsed.data.descriptionJson,
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'UPDATE_QUARTIER',
          entityType: 'Quartier',
          entityId: updated.id,
          afterJson: { code: updated.code, isActive: updated.isActive },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return { item: updated };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Quartier');
      }
    }
  );

  app.delete(
    '/collecte/quartiers/:id',
    { preHandler: [requirePermission('collecte', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      try {
        const deleted = await prisma.quartier.delete({ where: { id } });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'DELETE_QUARTIER',
          entityType: 'Quartier',
          entityId: deleted.id,
          beforeJson: { code: deleted.code },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return { ok: true };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Quartier');
      }
    }
  );

  // ------------------------------------------------------------
  // ADMIN — CRÉNEAUX DE COLLECTE
  // ------------------------------------------------------------

  app.post(
    '/collecte/creneaux',
    { preHandler: [requirePermission('collecte', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        quartierId: z.string().min(1),
        dayOfWeek: z.number().int().min(1).max(7).nullable().optional(),
        timeLabel: z.string().trim().min(1).max(160),
        wasteType: z.nativeEnum(WasteType).default(WasteType.NON_RENSEIGNE),
        remarkJson: nullableLocalized,
        isActive: z.boolean().default(true),
        sortOrder: z.number().int().default(0),
        translationStatus: z.nativeEnum(TranslationStatus).default(TranslationStatus.TO_VALIDATE),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      try {
        const created = await prisma.creneauCollecte.create({
          data: {
            ...parsed.data,
            dayOfWeek: parsed.data.dayOfWeek ?? null,
            remarkJson: parsed.data.remarkJson ?? undefined,
          },
          include: { quartier: true },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'CREATE_CRENEAU_COLLECTE',
          entityType: 'CreneauCollecte',
          entityId: created.id,
          afterJson: { quartierId: created.quartierId, dayOfWeek: created.dayOfWeek },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return reply.status(201).send({ item: created });
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Créneau de collecte');
      }
    }
  );

  app.patch(
    '/collecte/creneaux/:id',
    { preHandler: [requirePermission('collecte', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        quartierId: z.string().min(1).optional(),
        dayOfWeek: z.number().int().min(1).max(7).nullable().optional(),
        timeLabel: z.string().trim().min(1).max(160).optional(),
        wasteType: z.nativeEnum(WasteType).optional(),
        remarkJson: nullableLocalized,
        isActive: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
        translationStatus: z.nativeEnum(TranslationStatus).optional(),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      try {
        const updated = await prisma.creneauCollecte.update({
          where: { id },
          data: {
            ...parsed.data,
            remarkJson: parsed.data.remarkJson === null ? undefined : parsed.data.remarkJson,
          },
          include: { quartier: true },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'UPDATE_CRENEAU_COLLECTE',
          entityType: 'CreneauCollecte',
          entityId: updated.id,
          afterJson: { quartierId: updated.quartierId, dayOfWeek: updated.dayOfWeek, isActive: updated.isActive },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return { item: updated };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Créneau de collecte');
      }
    }
  );

  app.delete(
    '/collecte/creneaux/:id',
    { preHandler: [requirePermission('collecte', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      try {
        await prisma.creneauCollecte.delete({ where: { id } });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'DELETE_CRENEAU_COLLECTE',
          entityType: 'CreneauCollecte',
          entityId: id,
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return { ok: true };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Créneau de collecte');
      }
    }
  );

  // ------------------------------------------------------------
  // ADMIN — ALERTES EXCEPTIONNELLES
  // ------------------------------------------------------------

  app.post(
    '/collecte/alertes',
    { preHandler: [requirePermission('collecte', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        titleJson: LocalizedTextSchema,
        messageJson: LocalizedTextSchema,
        level: z.nativeEnum(AlertLevel).default(AlertLevel.WARNING),
        startsAt: z.string().datetime().nullable().optional(),
        endsAt: z.string().datetime().nullable().optional(),
        isActive: z.boolean().default(true),
        status: z.nativeEnum(PublishStatus).default(PublishStatus.DRAFT),
        translationStatus: z.nativeEnum(TranslationStatus).default(TranslationStatus.TO_VALIDATE),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      if (parsed.data.status === PublishStatus.PUBLISHED) {
        if (!requirePublishResponse(request, reply, 'collecte')) return;
        if (
          !validatePublishLocalized(reply, [
            { label: 'titre', value: parsed.data.titleJson },
            { label: 'message', value: parsed.data.messageJson },
          ])
        ) {
          return;
        }
      }
      if (parsed.data.startsAt && parsed.data.endsAt && new Date(parsed.data.endsAt) < new Date(parsed.data.startsAt)) {
        return reply.status(400).send({ error: 'La date de fin doit être postérieure à la date de début.' });
      }

      try {
        const created = await prisma.collecteAlerte.create({
          data: {
            ...parsed.data,
            startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
            endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
            source: parsed.data.source ?? undefined,
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'CREATE_COLLECTE_ALERTE',
          entityType: 'CollecteAlerte',
          entityId: created.id,
          afterJson: { level: created.level, status: created.status, isActive: created.isActive },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return reply.status(201).send({ item: created });
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Alerte de collecte');
      }
    }
  );

  app.patch(
    '/collecte/alertes/:id',
    { preHandler: [requirePermission('collecte', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        titleJson: optionalLocalized,
        messageJson: optionalLocalized,
        level: z.nativeEnum(AlertLevel).optional(),
        startsAt: z.string().datetime().nullable().optional(),
        endsAt: z.string().datetime().nullable().optional(),
        isActive: z.boolean().optional(),
        status: z.nativeEnum(PublishStatus).optional(),
        translationStatus: z.nativeEnum(TranslationStatus).optional(),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const existing = await prisma.collecteAlerte.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Alerte de collecte introuvable' });

      if (parsed.data.status === PublishStatus.PUBLISHED) {
        if (!requirePublishResponse(request, reply, 'collecte')) return;
        const nextTitle = parsed.data.titleJson ?? existing.titleJson;
        const nextMessage = parsed.data.messageJson ?? existing.messageJson;
        if (
          !validatePublishLocalized(reply, [
            { label: 'titre', value: nextTitle },
            { label: 'message', value: nextMessage },
          ])
        ) {
          return;
        }
      }

      const nextStarts = parsed.data.startsAt !== undefined ? parsed.data.startsAt : existing.startsAt?.toISOString() ?? null;
      const nextEnds = parsed.data.endsAt !== undefined ? parsed.data.endsAt : existing.endsAt?.toISOString() ?? null;
      if (nextStarts && nextEnds && new Date(nextEnds) < new Date(nextStarts)) {
        return reply.status(400).send({ error: 'La date de fin doit être postérieure à la date de début.' });
      }

      try {
        const updated = await prisma.collecteAlerte.update({
          where: { id },
          data: {
            ...(parsed.data.titleJson ? { titleJson: parsed.data.titleJson } : {}),
            ...(parsed.data.messageJson ? { messageJson: parsed.data.messageJson } : {}),
            ...(parsed.data.level ? { level: parsed.data.level } : {}),
            ...(parsed.data.startsAt !== undefined
              ? { startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null }
              : {}),
            ...(parsed.data.endsAt !== undefined
              ? { endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null }
              : {}),
            ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
            ...(parsed.data.status ? { status: parsed.data.status } : {}),
            ...(parsed.data.translationStatus ? { translationStatus: parsed.data.translationStatus } : {}),
            ...(parsed.data.source !== undefined ? { source: parsed.data.source } : {}),
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'UPDATE_COLLECTE_ALERTE',
          entityType: 'CollecteAlerte',
          entityId: updated.id,
          afterJson: { level: updated.level, status: updated.status, isActive: updated.isActive },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return { item: updated };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Alerte de collecte');
      }
    }
  );

  app.delete(
    '/collecte/alertes/:id',
    { preHandler: [requirePermission('collecte', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      try {
        await prisma.collecteAlerte.delete({ where: { id } });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'DELETE_COLLECTE_ALERTE',
          entityType: 'CollecteAlerte',
          entityId: id,
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['collecte']);
        return { ok: true };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Alerte de collecte');
      }
    }
  );
}
