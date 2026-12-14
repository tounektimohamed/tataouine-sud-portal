import type { FastifyInstance } from 'fastify';
import { prisma, PublishStatus } from '@tataouine/db';
import { LocalizedTextSchema, hasPermission } from '@tataouine/shared';
import { z } from 'zod';
import { optionalAuth, requirePermission } from '../../plugins/auth.js';

export async function institutionalRoutes(app: FastifyInstance) {
  // Membres du Conseil municipal
  app.get('/council/members', async () => {
    const members = await prisma.councilMember.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { photo: true },
    });
    return { members };
  });

  app.post(
    '/council/members',
    { preHandler: [requirePermission('council', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        fullNameJson: LocalizedTextSchema,
        roleJson: LocalizedTextSchema,
        commissionJson: LocalizedTextSchema.optional(),
        mandatePeriod: z.string().min(1),
        sortOrder: z.number().int().default(0),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
      const member = await prisma.councilMember.create({ data: parsed.data });
      return reply.status(201).send({ member });
    }
  );

  // Album photos des séances
  app.get('/council/photos', async () => {
    const photos = await prisma.sessionPhoto.findMany({
      orderBy: [{ sessionDate: 'desc' }, { sortOrder: 'asc' }],
      include: { media: true },
    });
    return { photos };
  });

  // Concours externes
  app.get('/competitions', { preHandler: [optionalAuth] }, async (request) => {
    const canSeeDrafts = hasPermission(request.user?.role, 'council', 'update');
    const items = await prisma.externalCompetition.findMany({
      where: canSeeDrafts ? {} : { status: PublishStatus.PUBLISHED },
      orderBy: { openDate: 'desc' },
    });
    return { items };
  });

  app.post(
    '/competitions',
    { preHandler: [requirePermission('council', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        refCode: z.string().min(2),
        titleJson: LocalizedTextSchema,
        descJson: LocalizedTextSchema,
        openDate: z.string().datetime(),
        closeDate: z.string().datetime(),
        attachmentUrl: z.string().optional(),
        status: z.nativeEnum(PublishStatus).default(PublishStatus.DRAFT),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
      const item = await prisma.externalCompetition.create({
        data: {
          ...parsed.data,
          openDate: new Date(parsed.data.openDate),
          closeDate: new Date(parsed.data.closeDate),
        },
      });
      return reply.status(201).send({ item });
    }
  );
}
