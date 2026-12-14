import type { FastifyInstance } from 'fastify';
import { prisma, PublishStatus } from '@tataouine/db';
import {
  LocalizedTextSchema,
  StrictPublishedLocalizedTextSchema,
  hasPermission,
} from '@tataouine/shared';
import { z } from 'zod';
import { optionalAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { sanitizeLocalizedRichText } from '../../utils/sanitize.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';

export async function newsRoutes(app: FastifyInstance) {
  // ACTUALITÉS
  app.get('/news', { preHandler: [optionalAuth] }, async (request) => {
    const { category, status, limit = '20', offset = '0' } = request.query as Record<string, string>;
    const canSeeDrafts = hasPermission(request.user?.role, 'news', 'update');
    const where = {
      ...(canSeeDrafts ? (status ? { status: status as PublishStatus } : {}) : { status: PublishStatus.PUBLISHED, isActive: true }),
      ...(category ? { category } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.newsArticle.findMany({
        where,
        take: Math.min(Number(limit) || 20, 100),
        skip: Number(offset) || 0,
        orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
        include: { coverMedia: true },
      }),
      prisma.newsArticle.count({ where }),
    ]);
    return { items, total };
  });

  app.get('/news/:slug', { preHandler: [optionalAuth] }, async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const canSeeDrafts = hasPermission(request.user?.role, 'news', 'update');
    const article = await prisma.newsArticle.findUnique({
      where: { slug },
      include: { coverMedia: true, author: { select: { fullName: true } } },
    });
    if (!article || (!canSeeDrafts && article.status !== PublishStatus.PUBLISHED)) {
      return reply.status(404).send({ error: 'Article introuvable' });
    }
    return { article };
  });

  app.post(
    '/news',
    { preHandler: [requirePermission('news', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        slug: z.string().trim().min(2).max(160),
        category: z.string().default('COMMUNE'),
        titleJson: LocalizedTextSchema,
        excerptJson: LocalizedTextSchema,
        bodyJson: LocalizedTextSchema,
        isFeatured: z.boolean().default(false),
        status: z.nativeEnum(PublishStatus).default(PublishStatus.DRAFT),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      if (parsed.data.status === PublishStatus.PUBLISHED) {
        const check = StrictPublishedLocalizedTextSchema.safeParse(parsed.data.titleJson);
        if (!check.success) {
          return reply.status(400).send({ error: 'Les 3 langues sont requises pour publier.' });
        }
      }

      const article = await prisma.newsArticle.create({
        data: {
          ...parsed.data,
          bodyJson: sanitizeLocalizedRichText(parsed.data.bodyJson),
          publishedAt: parsed.data.status === PublishStatus.PUBLISHED ? new Date() : null,
          authorId: request.user.sub,
        },
      });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CREATE_NEWS',
        entityType: 'NewsArticle',
        entityId: article.id,
        afterJson: { slug: article.slug, status: article.status },
        ipAddress: request.ip,
      });
      if (article.status === PublishStatus.PUBLISHED) {
        await triggerFrontendRevalidation(['news']);
      }
      return reply.status(201).send({ article });
    }
  );

  app.patch(
    '/news/:id',
    { preHandler: [requirePermission('news', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        category: z.string().optional(),
        titleJson: LocalizedTextSchema.optional(),
        excerptJson: LocalizedTextSchema.optional(),
        bodyJson: LocalizedTextSchema.optional(),
        isFeatured: z.boolean().optional(),
        status: z.nativeEnum(PublishStatus).optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const existing = await prisma.newsArticle.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Article introuvable' });

      if (parsed.data.status === PublishStatus.PUBLISHED && !hasPermission(request.user.role, 'news', 'publish')) {
        return reply.status(403).send({ error: 'Permission de publication manquante' });
      }

      const updated = await prisma.newsArticle.update({
        where: { id },
        data: {
          ...parsed.data,
          ...(parsed.data.bodyJson ? { bodyJson: sanitizeLocalizedRichText(parsed.data.bodyJson) } : {}),
          publishedAt:
            parsed.data.status === PublishStatus.PUBLISHED && !existing.publishedAt
              ? new Date()
              : existing.publishedAt,
        },
      });
      await triggerFrontendRevalidation(['news']);
      return { article: updated };
    }
  );

  app.delete(
    '/news/:id',
    { preHandler: [requirePermission('news', 'delete')] },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.newsArticle.delete({ where: { id } });
      return { ok: true };
    }
  );

  // AGENDA COMMUNAL
  app.get('/agenda', { preHandler: [optionalAuth] }, async (request) => {
    const canSeeDrafts = hasPermission(request.user?.role, 'news', 'update');
    const events = await prisma.agendaEvent.findMany({
      where: canSeeDrafts ? {} : { status: PublishStatus.PUBLISHED },
      orderBy: { startDate: 'asc' },
      include: { coverMedia: true },
    });
    return { items: events };
  });

  app.post(
    '/agenda',
    { preHandler: [requirePermission('news', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        slug: z.string().min(2),
        titleJson: LocalizedTextSchema,
        descJson: LocalizedTextSchema,
        locationJson: LocalizedTextSchema,
        startDate: z.string().datetime(),
        endDate: z.string().datetime().optional(),
        priceLabel: z.string().optional(),
        category: z.string().default('COMMUNE'),
        status: z.nativeEnum(PublishStatus).default(PublishStatus.DRAFT),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const event = await prisma.agendaEvent.create({
        data: {
          ...parsed.data,
          startDate: new Date(parsed.data.startDate),
          endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
        },
      });
      return reply.status(201).send({ event });
    }
  );

  app.patch(
    '/agenda/:id',
    { preHandler: [requirePermission('news', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        titleJson: LocalizedTextSchema.optional(),
        descJson: LocalizedTextSchema.optional(),
        locationJson: LocalizedTextSchema.optional(),
        priceLabel: z.string().nullable().optional(),
        status: z.nativeEnum(PublishStatus).optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const updated = await prisma.agendaEvent.update({ where: { id }, data: parsed.data });
      return { event: updated };
    }
  );

  app.delete(
    '/agenda/:id',
    { preHandler: [requirePermission('news', 'delete')] },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.agendaEvent.delete({ where: { id } });
      return { ok: true };
    }
  );
}
