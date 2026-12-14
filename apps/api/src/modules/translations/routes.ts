import type { FastifyInstance } from 'fastify';
import { prisma } from '@tataouine/db';
import { LocalizedTextSchema } from '@tataouine/shared';
import { z } from 'zod';
import { requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';

export async function translationsRoutes(app: FastifyInstance) {
  app.get('/translations', async (request) => {
    const { group } = request.query as { group?: string };
    const items = await prisma.uiTranslation.findMany({
      where: group ? { group } : {},
      orderBy: [{ group: 'asc' }, { key: 'asc' }],
    });
    const map = items.reduce<Record<string, unknown>>((acc, row) => {
      acc[row.key] = row.valueJson;
      return acc;
    }, {});
    return { translations: map, items };
  });

  app.put(
    '/translations/:key',
    { preHandler: [requirePermission('settings', 'update')] },
    async (request, reply) => {
      const { key } = request.params as { key: string };
      const schema = z.object({
        group: z.string().min(1).default('common'),
        valueJson: LocalizedTextSchema,
        source: z.string().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const prev = await prisma.uiTranslation.findUnique({ where: { key } });
      const updated = await prisma.uiTranslation.upsert({
        where: { key },
        update: {
          group: parsed.data.group,
          valueJson: parsed.data.valueJson,
          source: parsed.data.source,
        },
        create: {
          key,
          group: parsed.data.group,
          valueJson: parsed.data.valueJson,
          source: parsed.data.source,
        },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPSERT_UI_TRANSLATION',
        entityType: 'UiTranslation',
        entityId: updated.id,
        beforeJson: prev,
        afterJson: updated,
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['translations']);
      return { item: updated };
    }
  );
}
