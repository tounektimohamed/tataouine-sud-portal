import type { FastifyInstance } from 'fastify';
import { prisma, MenuLocation } from '@tataouine/db';
import { LocalizedTextSchema } from '@tataouine/shared';
import { z } from 'zod';
import { requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';

export async function settingsRoutes(app: FastifyInstance) {
  app.get('/settings', async () => {
    const rows = await prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
    const map = rows.reduce<Record<string, unknown>>((acc, row) => {
      acc[row.key] = row.valueJson;
      return acc;
    }, {});
    return { settings: map, items: rows };
  });

  app.put(
    '/settings/:key',
    { preHandler: [requirePermission('settings', 'update')] },
    async (request, reply) => {
      const { key } = request.params as { key: string };
      const bodySchema = z.object({
        valueJson: z.record(z.any()),
        description: z.string().optional(),
      });
      const parsed = bodySchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const prev = await prisma.siteSetting.findUnique({ where: { key } });
      const updated = await prisma.siteSetting.upsert({
        where: { key },
        update: { valueJson: parsed.data.valueJson, description: parsed.data.description },
        create: { key, valueJson: parsed.data.valueJson, description: parsed.data.description },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_SETTING',
        entityType: 'SiteSetting',
        entityId: updated.id,
        beforeJson: prev,
        afterJson: updated,
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['settings']);
      return { setting: updated };
    }
  );

  app.get('/menus', async (request) => {
    const { location, includeHidden } = request.query as {
      location?: MenuLocation;
      includeHidden?: string;
    };
    const items = await prisma.menuItem.findMany({
      where: {
        ...(location ? { location } : {}),
        ...(includeHidden === 'true' ? {} : { isVisible: true }),
      },
      orderBy: [{ location: 'asc' }, { sortOrder: 'asc' }],
    });

    // Construire l'arborescence parent/enfants
    const byId = new Map<string, any>();
    const roots: any[] = [];
    for (const item of items) {
      byId.set(item.id, { ...item, children: [] });
    }
    for (const item of items) {
      const node = byId.get(item.id);
      if (item.parentId && byId.has(item.parentId)) {
        byId.get(item.parentId).children.push(node);
      } else {
        roots.push(node);
      }
    }
    return { items: roots, flat: items };
  });

  app.post(
    '/menus',
    { preHandler: [requirePermission('menus', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        location: z.nativeEnum(MenuLocation),
        parentId: z.string().nullable().optional(),
        labelJson: LocalizedTextSchema,
        href: z.string().min(1),
        icon: z.string().optional(),
        isExternal: z.boolean().default(false),
        sortOrder: z.number().int().default(0),
        isVisible: z.boolean().default(true),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const created = await prisma.menuItem.create({ data: parsed.data });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CREATE_MENU_ITEM',
        entityType: 'MenuItem',
        entityId: created.id,
        afterJson: created,
        ipAddress: request.ip,
      });
      await triggerFrontendRevalidation(['menus']);
      return reply.status(201).send({ item: created });
    }
  );

  app.patch(
    '/menus/:id',
    { preHandler: [requirePermission('menus', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        labelJson: LocalizedTextSchema.optional(),
        href: z.string().min(1).optional(),
        icon: z.string().nullable().optional(),
        sortOrder: z.number().int().optional(),
        isVisible: z.boolean().optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const updated = await prisma.menuItem.update({ where: { id }, data: parsed.data });
      return { item: updated };
    }
  );

  app.delete(
    '/menus/:id',
    { preHandler: [requirePermission('menus', 'delete')] },
    async (request) => {
      const { id } = request.params as { id: string };
      await prisma.menuItem.delete({ where: { id } });
      return { ok: true };
    }
  );
}
