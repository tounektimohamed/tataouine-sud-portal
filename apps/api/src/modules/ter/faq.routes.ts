import type { FastifyInstance } from 'fastify';
import { prisma, Prisma, PublishStatus, TranslationStatus, FaqValidationStatus } from '@tataouine/db';
import { LocalizedTextSchema } from '@tataouine/shared';
import { z } from 'zod';
import { optionalAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { sanitizeLocalizedRichText } from '../../utils/sanitize.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';
import {
  canManageResource,
  handlePrismaMutationError,
  requirePublishResponse,
  validatePublishLocalized,
} from './helpers.js';

const optionalLocalized = LocalizedTextSchema.optional();
const nullableLocalized = LocalizedTextSchema.nullable().optional();

function sortItems<T extends { sortOrder: number; isFeatured?: boolean }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const featuredDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    return featuredDiff || a.sortOrder - b.sortOrder;
  });
}

export async function faqRoutes(app: FastifyInstance) {
  // ------------------------------------------------------------
  // LECTURE PUBLIQUE (+ accès complet admin via ?all=true)
  // ------------------------------------------------------------

  app.get('/faq/categories', { preHandler: [optionalAuth] }, async (request) => {
    const { all } = request.query as { all?: string };
    const showAll = all === 'true' && canManageResource(request, 'faq');
    const items = await prisma.faqCategorie.findMany({
      where: showAll ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { items: true } } },
    });
    return { items };
  });

  app.get('/faq/items', { preHandler: [optionalAuth] }, async (request) => {
    const { all, category, status } = request.query as { all?: string; category?: string; status?: string };
    const showAll = all === 'true' && canManageResource(request, 'faq');
    const items = await prisma.faqItem.findMany({
      where: {
        ...(showAll
          ? status
            ? { status: status as PublishStatus }
            : {}
          : { status: PublishStatus.PUBLISHED, isActive: true, category: { isActive: true } }),
        ...(category ? { category: { code: category } } : {}),
      },
      include: { category: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return { items: sortItems(items) };
  });

  app.get('/faq', { preHandler: [optionalAuth] }, async (request) => {
    const { all, category } = request.query as { all?: string; category?: string };
    const showAll = all === 'true' && canManageResource(request, 'faq');
    const categories = await prisma.faqCategorie.findMany({
      where: showAll ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    const items = await prisma.faqItem.findMany({
      where: {
        ...(showAll
          ? {}
          : { status: PublishStatus.PUBLISHED, isActive: true, category: { isActive: true } }),
        ...(category ? { category: { code: category } } : {}),
      },
      include: { category: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    const sorted = sortItems(items);
    return {
      categories: categories.map((cat) => ({
        ...cat,
        itemCount: sorted.filter((item) => item.categoryId === cat.id).length,
      })),
      items: sorted,
      total: sorted.length,
    };
  });

  app.get('/faq/:slug', { preHandler: [optionalAuth] }, async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const item = await prisma.faqItem.findUnique({
      where: { slug },
      include: { category: true },
    });
    if (!item) return reply.status(404).send({ error: 'Question FAQ introuvable' });
    if (
      !canManageResource(request, 'faq') &&
      (!item.isActive || item.status !== PublishStatus.PUBLISHED || !item.category.isActive)
    ) {
      return reply.status(404).send({ error: 'Question FAQ introuvable' });
    }
    return { item };
  });

  // ------------------------------------------------------------
  // ADMIN — CATÉGORIES FAQ
  // ------------------------------------------------------------

  app.post(
    '/faq/categories',
    { preHandler: [requirePermission('faq', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        code: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9_-]+$/, 'Code alphanumérique requis'),
        nameJson: LocalizedTextSchema,
        descriptionJson: nullableLocalized,
        icon: z.string().trim().max(60).nullable().optional(),
        sortOrder: z.number().int().default(0),
        isActive: z.boolean().default(true),
        translationStatus: z.nativeEnum(TranslationStatus).default(TranslationStatus.TO_VALIDATE),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      try {
        const created = await prisma.faqCategorie.create({
          data: {
            ...parsed.data,
            code: parsed.data.code.toUpperCase(),
            descriptionJson: parsed.data.descriptionJson ?? undefined,
            icon: parsed.data.icon ?? undefined,
            source: parsed.data.source ?? undefined,
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'CREATE_FAQ_CATEGORIE',
          entityType: 'FaqCategorie',
          entityId: created.id,
          afterJson: { code: created.code, nameJson: created.nameJson },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['faq']);
        return reply.status(201).send({ item: created });
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Catégorie FAQ');
      }
    }
  );

  app.patch(
    '/faq/categories/:id',
    { preHandler: [requirePermission('faq', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        code: z.string().trim().min(2).max(80).regex(/^[A-Za-z0-9_-]+$/).optional(),
        nameJson: optionalLocalized,
        descriptionJson: nullableLocalized,
        icon: z.string().trim().max(60).nullable().optional(),
        sortOrder: z.number().int().optional(),
        isActive: z.boolean().optional(),
        translationStatus: z.nativeEnum(TranslationStatus).optional(),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      try {
        const updated = await prisma.faqCategorie.update({
          where: { id },
          data: {
            ...(parsed.data.code ? { code: parsed.data.code.toUpperCase() } : {}),
            ...(parsed.data.nameJson ? { nameJson: parsed.data.nameJson } : {}),
            ...(parsed.data.descriptionJson !== undefined
              ? {
                  descriptionJson:
                    parsed.data.descriptionJson === null ? Prisma.DbNull : parsed.data.descriptionJson,
                }
              : {}),
            ...(parsed.data.icon !== undefined ? { icon: parsed.data.icon } : {}),
            ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
            ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
            ...(parsed.data.translationStatus ? { translationStatus: parsed.data.translationStatus } : {}),
            ...(parsed.data.source !== undefined ? { source: parsed.data.source } : {}),
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'UPDATE_FAQ_CATEGORIE',
          entityType: 'FaqCategorie',
          entityId: updated.id,
          afterJson: { code: updated.code, isActive: updated.isActive },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['faq']);
        return { item: updated };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Catégorie FAQ');
      }
    }
  );

  app.delete(
    '/faq/categories/:id',
    { preHandler: [requirePermission('faq', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      try {
        const deleted = await prisma.faqCategorie.delete({ where: { id } });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'DELETE_FAQ_CATEGORIE',
          entityType: 'FaqCategorie',
          entityId: deleted.id,
          beforeJson: { code: deleted.code },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['faq']);
        return { ok: true };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Catégorie FAQ');
      }
    }
  );

  // ------------------------------------------------------------
  // ADMIN — QUESTIONS / RÉPONSES FAQ
  // ------------------------------------------------------------

  app.post(
    '/faq/items',
    { preHandler: [requirePermission('faq', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/, 'Slug en minuscules, chiffres et tirets requis'),
        categoryId: z.string().min(1),
        questionJson: LocalizedTextSchema,
        answerJson: LocalizedTextSchema,
        keywordsJson: nullableLocalized,
        validationStatus: z.nativeEnum(FaqValidationStatus).default(FaqValidationStatus.TO_VALIDATE),
        isFeatured: z.boolean().default(false),
        isActive: z.boolean().default(true),
        sortOrder: z.number().int().default(0),
        status: z.nativeEnum(PublishStatus).default(PublishStatus.DRAFT),
        translationStatus: z.nativeEnum(TranslationStatus).default(TranslationStatus.TO_VALIDATE),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      if (parsed.data.status === PublishStatus.PUBLISHED) {
        if (!requirePublishResponse(request, reply, 'faq')) return;
        if (
          !validatePublishLocalized(reply, [
            { label: 'question', value: parsed.data.questionJson },
            { label: 'réponse', value: parsed.data.answerJson },
          ])
        ) {
          return;
        }
      }

      try {
        const created = await prisma.faqItem.create({
          data: {
            ...parsed.data,
            answerJson: sanitizeLocalizedRichText(parsed.data.answerJson),
            keywordsJson: parsed.data.keywordsJson ?? undefined,
            source: parsed.data.source ?? undefined,
          },
          include: { category: true },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'CREATE_FAQ_ITEM',
          entityType: 'FaqItem',
          entityId: created.id,
          afterJson: { slug: created.slug, status: created.status, validationStatus: created.validationStatus },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['faq']);
        return reply.status(201).send({ item: created });
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Question FAQ');
      }
    }
  );

  app.patch(
    '/faq/items/:id',
    { preHandler: [requirePermission('faq', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/).optional(),
        categoryId: z.string().min(1).optional(),
        questionJson: optionalLocalized,
        answerJson: optionalLocalized,
        keywordsJson: nullableLocalized,
        validationStatus: z.nativeEnum(FaqValidationStatus).optional(),
        isFeatured: z.boolean().optional(),
        isActive: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
        status: z.nativeEnum(PublishStatus).optional(),
        translationStatus: z.nativeEnum(TranslationStatus).optional(),
        source: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const existing = await prisma.faqItem.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Question FAQ introuvable' });

      if (parsed.data.status === PublishStatus.PUBLISHED) {
        if (!requirePublishResponse(request, reply, 'faq')) return;
        if (
          !validatePublishLocalized(reply, [
            { label: 'question', value: parsed.data.questionJson ?? existing.questionJson },
            { label: 'réponse', value: parsed.data.answerJson ?? existing.answerJson },
          ])
        ) {
          return;
        }
      }

      try {
        const updateData: Prisma.FaqItemUncheckedUpdateInput = {
          ...(parsed.data.slug ? { slug: parsed.data.slug } : {}),
          ...(parsed.data.categoryId ? { categoryId: parsed.data.categoryId } : {}),
          ...(parsed.data.questionJson ? { questionJson: parsed.data.questionJson } : {}),
          ...(parsed.data.answerJson
            ? { answerJson: sanitizeLocalizedRichText(parsed.data.answerJson) }
            : {}),
          ...(parsed.data.keywordsJson !== undefined
            ? {
                keywordsJson:
                  parsed.data.keywordsJson === null ? Prisma.DbNull : parsed.data.keywordsJson,
              }
            : {}),
          ...(parsed.data.validationStatus ? { validationStatus: parsed.data.validationStatus } : {}),
          ...(parsed.data.isFeatured !== undefined ? { isFeatured: parsed.data.isFeatured } : {}),
          ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
          ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
          ...(parsed.data.status ? { status: parsed.data.status } : {}),
          ...(parsed.data.translationStatus ? { translationStatus: parsed.data.translationStatus } : {}),
          ...(parsed.data.source !== undefined ? { source: parsed.data.source } : {}),
        };
        const updated = await prisma.faqItem.update({
          where: { id },
          data: updateData,
          include: { category: true },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'UPDATE_FAQ_ITEM',
          entityType: 'FaqItem',
          entityId: updated.id,
          afterJson: { slug: updated.slug, status: updated.status, validationStatus: updated.validationStatus },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['faq']);
        return { item: updated };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Question FAQ');
      }
    }
  );

  app.delete(
    '/faq/items/:id',
    { preHandler: [requirePermission('faq', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      try {
        const deleted = await prisma.faqItem.delete({ where: { id } });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'DELETE_FAQ_ITEM',
          entityType: 'FaqItem',
          entityId: deleted.id,
          beforeJson: { slug: deleted.slug },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['faq']);
        return { ok: true };
      } catch (error) {
        return handlePrismaMutationError(reply, error, 'Question FAQ');
      }
    }
  );
}
