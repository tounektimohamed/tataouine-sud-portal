import type { FastifyInstance } from 'fastify';
import { prisma } from '@tataouine/db';
import { LocalizedTextSchema, hasPermission } from '@tataouine/shared';
import { z } from 'zod';
import { optionalAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';
import { normalizeUrbanGeoJson } from '../../utils/geojson.js';
import { readBinaryObject, saveBinaryObject } from '../../utils/storage.js';

async function persistGeoJsonPayload(code: string, geoJson: Record<string, any>): Promise<Record<string, any>> {
  const serialized = JSON.stringify(geoJson);
  if (Buffer.byteLength(serialized, 'utf8') <= 24000) {
    return geoJson;
  }
  const stored = await saveBinaryObject({
    folder: 'archives',
    fileName: `gis-${code.toLowerCase()}-${Date.now()}.geojson`,
    mimeType: 'application/geo+json',
    buffer: Buffer.from(serialized, 'utf8'),
  });
  return {
    __storagePath: stored.storagePath,
    type: 'FeatureCollection',
    featureCount: Array.isArray(geoJson.features) ? geoJson.features.length : 1,
  };
}

async function hydrateGeoJsonPayload(raw: any): Promise<any> {
  if (raw && typeof raw === 'object' && typeof raw.__storagePath === 'string') {
    const buf = await readBinaryObject(raw.__storagePath);
    if (buf) {
      try {
        return JSON.parse(buf.toString('utf8'));
      } catch {
        return raw;
      }
    }
  }
  return raw;
}

const CategoryCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[A-Z0-9_-]+$/i, 'Code alphanumérique requis'),
  nameJson: LocalizedTextSchema,
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Couleur hexadécimale #RRGGBB requise'),
  badgeLabel: z.string().trim().min(1).max(8),
  isVisible: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

const CategoryUpdateSchema = CategoryCreateSchema.partial();

const PlaceCreateSchema = z.object({
  categoryId: z.string().min(1),
  nameJson: LocalizedTextSchema,
  descriptionJson: LocalizedTextSchema,
  addressJson: LocalizedTextSchema.optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  googleMapsUrl: z
    .string()
    .trim()
    .url('Lien Google Maps invalide')
    .optional()
    .or(z.literal('')),
  isVisible: z.boolean().default(true),
});

const PlaceUpdateSchema = PlaceCreateSchema.partial();

export async function gisRoutes(app: FastifyInstance) {
  // 1. Couches GeoJSON / Plans d'Aménagement Urbain (CRUD complet)
  app.get('/gis/layers', { preHandler: [optionalAuth] }, async (request) => {
    const { includeHidden } = request.query as { includeHidden?: string };
    const canManage = hasPermission(request.user?.role, 'gis', 'update');

    const rows = await prisma.gisLayer.findMany({
      where: canManage && includeHidden === 'true' ? {} : { isVisibleByDefault: true },
      orderBy: { sortOrder: 'asc' },
    });
    const layers = await Promise.all(
      rows.map(async (row) => ({
        ...row,
        geoJsonData: await hydrateGeoJsonPayload(row.geoJsonData),
      }))
    );
    return { layers };
  });

  app.post(
    '/gis/layers',
    {
      preHandler: [requirePermission('gis', 'create')],
      bodyLimit: 15 * 1024 * 1024,
    },
    async (request, reply) => {
      const schema = z.object({
        code: z
          .string()
          .trim()
          .min(2)
          .max(60)
          .regex(/^[A-Z0-9_-]+$/i, 'Code alphanumérique requis'),
        nameJson: LocalizedTextSchema,
        colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Couleur #RRGGBB requise').default('#02346D'),
        geoJsonData: z.record(z.any()),
        isVisibleByDefault: z.boolean().default(true),
        sortOrder: z.number().int().min(0).default(0),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const code = parsed.data.code.toUpperCase();
      const existing = await prisma.gisLayer.findUnique({ where: { code } });
      if (existing) {
        return reply.status(409).send({ error: `Une couche GeoJSON '${code}' existe déjà.` });
      }

      let normalized;
      try {
        normalized = normalizeUrbanGeoJson(parsed.data.geoJsonData);
      } catch (err) {
        return reply.status(400).send({ error: err instanceof Error ? err.message : 'GeoJSON invalide' });
      }

      const storedGeoJson = await persistGeoJsonPayload(code, normalized.geoJson);
      const layer = await prisma.gisLayer.create({
        data: {
          code,
          nameJson: parsed.data.nameJson,
          colorHex: parsed.data.colorHex,
          geoJsonData: storedGeoJson,
          isVisibleByDefault: parsed.data.isVisibleByDefault,
          sortOrder: parsed.data.sortOrder,
        },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CREATE_GIS_LAYER',
        entityType: 'GisLayer',
        entityId: layer.id,
        afterJson: {
          code: layer.code,
          featureCount: normalized.featureCount,
          reprojectedFromUtm32N: normalized.reprojectedFromUtm32N,
        },
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['gis']);
      return reply.status(201).send({
        layer: { ...layer, geoJsonData: normalized.geoJson },
        meta: {
          featureCount: normalized.featureCount,
          reprojectedFromUtm32N: normalized.reprojectedFromUtm32N,
        },
      });
    }
  );

  app.put(
    '/gis/layers/:code',
    {
      preHandler: [requirePermission('gis', 'update')],
      bodyLimit: 15 * 1024 * 1024,
    },
    async (request, reply) => {
      const { code } = request.params as { code: string };
      const schema = z.object({
        nameJson: LocalizedTextSchema,
        colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
        geoJsonData: z.record(z.any()),
        isVisibleByDefault: z.boolean().default(true),
        sortOrder: z.number().int().min(0).optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      let normalized;
      try {
        normalized = normalizeUrbanGeoJson(parsed.data.geoJsonData);
      } catch (err) {
        return reply.status(400).send({ error: err instanceof Error ? err.message : 'GeoJSON invalide' });
      }

      const upperCode = code.toUpperCase();
      const storedGeoJson = await persistGeoJsonPayload(upperCode, normalized.geoJson);
      const layer = await prisma.gisLayer.upsert({
        where: { code: upperCode },
        update: {
          nameJson: parsed.data.nameJson,
          colorHex: parsed.data.colorHex,
          geoJsonData: storedGeoJson,
          isVisibleByDefault: parsed.data.isVisibleByDefault,
          ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
        },
        create: {
          code: upperCode,
          nameJson: parsed.data.nameJson,
          colorHex: parsed.data.colorHex,
          geoJsonData: storedGeoJson,
          isVisibleByDefault: parsed.data.isVisibleByDefault,
          sortOrder: parsed.data.sortOrder ?? 0,
        },
      });

      await triggerFrontendRevalidation(['gis']);
      return {
        layer: { ...layer, geoJsonData: normalized.geoJson },
        meta: {
          featureCount: normalized.featureCount,
          reprojectedFromUtm32N: normalized.reprojectedFromUtm32N,
        },
      };
    }
  );

  app.patch(
    '/gis/layers/:id',
    {
      preHandler: [requirePermission('gis', 'update')],
      bodyLimit: 15 * 1024 * 1024,
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const schema = z.object({
        code: z
          .string()
          .trim()
          .min(2)
          .max(60)
          .regex(/^[A-Z0-9_-]+$/i)
          .optional(),
        nameJson: LocalizedTextSchema.optional(),
        colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
        geoJsonData: z.record(z.any()).optional(),
        isVisibleByDefault: z.boolean().optional(),
        sortOrder: z.number().int().min(0).optional(),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const existing = await prisma.gisLayer.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Couche GeoJSON introuvable.' });

      let nextGeoJson = undefined;
      let hydratedGeoJson: any = undefined;
      let normalizedMeta = null;
      if (parsed.data.geoJsonData) {
        try {
          const normalized = normalizeUrbanGeoJson(parsed.data.geoJsonData);
          hydratedGeoJson = normalized.geoJson;
          nextGeoJson = await persistGeoJsonPayload(
            parsed.data.code?.toUpperCase() || existing.code,
            normalized.geoJson
          );
          normalizedMeta = {
            featureCount: normalized.featureCount,
            reprojectedFromUtm32N: normalized.reprojectedFromUtm32N,
          };
        } catch (err) {
          return reply.status(400).send({ error: err instanceof Error ? err.message : 'GeoJSON invalide' });
        }
      }

      const layer = await prisma.gisLayer.update({
        where: { id },
        data: {
          ...(parsed.data.code ? { code: parsed.data.code.toUpperCase() } : {}),
          ...(parsed.data.nameJson ? { nameJson: parsed.data.nameJson } : {}),
          ...(parsed.data.colorHex ? { colorHex: parsed.data.colorHex } : {}),
          ...(nextGeoJson ? { geoJsonData: nextGeoJson } : {}),
          ...(parsed.data.isVisibleByDefault !== undefined
            ? { isVisibleByDefault: parsed.data.isVisibleByDefault }
            : {}),
          ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
        },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_GIS_LAYER',
        entityType: 'GisLayer',
        entityId: id,
        afterJson: { code: layer.code, isVisibleByDefault: layer.isVisibleByDefault },
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['gis']);
      return {
        layer: {
          ...layer,
          geoJsonData: hydratedGeoJson ?? (await hydrateGeoJsonPayload(layer.geoJsonData)),
        },
        ...(normalizedMeta ? { meta: normalizedMeta } : {}),
      };
    }
  );

  app.delete(
    '/gis/layers/:id',
    { preHandler: [requirePermission('gis', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const existing = await prisma.gisLayer.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Couche GeoJSON introuvable.' });

      await prisma.gisLayer.delete({ where: { id } });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'DELETE_GIS_LAYER',
        entityType: 'GisLayer',
        entityId: id,
        beforeJson: { code: existing.code },
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['gis']);
      return { ok: true };
    }
  );

  // 2. Catégories SIG (avec couleur et petit sigle)
  app.get('/gis/categories', { preHandler: [optionalAuth] }, async (request) => {
    const { includeHidden } = request.query as { includeHidden?: string };
    const canManage = hasPermission(request.user?.role, 'gis', 'update');

    const categories = await prisma.gisCategory.findMany({
      where: canManage && includeHidden === 'true' ? {} : { isVisible: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: { select: { places: true } },
      },
    });
    return { categories };
  });

  app.post(
    '/gis/categories',
    { preHandler: [requirePermission('gis', 'create')] },
    async (request, reply) => {
      const parsed = CategoryCreateSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const code = parsed.data.code.toUpperCase();
      const existing = await prisma.gisCategory.findUnique({ where: { code } });
      if (existing) {
        return reply.status(409).send({ error: `Une catégorie avec le code '${code}' existe déjà.` });
      }

      const category = await prisma.gisCategory.create({
        data: { ...parsed.data, code },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CREATE_GIS_CATEGORY',
        entityType: 'GisCategory',
        entityId: category.id,
        afterJson: category,
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['gis']);
      return reply.status(201).send({ category });
    }
  );

  app.patch(
    '/gis/categories/:id',
    { preHandler: [requirePermission('gis', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = CategoryUpdateSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const existing = await prisma.gisCategory.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Catégorie SIG introuvable.' });

      const data = {
        ...parsed.data,
        ...(parsed.data.code ? { code: parsed.data.code.toUpperCase() } : {}),
      };

      const category = await prisma.gisCategory.update({ where: { id }, data });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_GIS_CATEGORY',
        entityType: 'GisCategory',
        entityId: id,
        beforeJson: existing,
        afterJson: category,
        ipAddress: request.ip,
      });

      return { category };
    }
  );

  app.delete(
    '/gis/categories/:id',
    { preHandler: [requirePermission('gis', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const existing = await prisma.gisCategory.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Catégorie SIG introuvable.' });

      await prisma.gisCategory.delete({ where: { id } });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'DELETE_GIS_CATEGORY',
        entityType: 'GisCategory',
        entityId: id,
        beforeJson: existing,
        ipAddress: request.ip,
      });

      return { ok: true };
    }
  );

  // 3. Endroits catégorisés sur la carte (descriptif + Google Maps + coordonnées)
  app.get('/gis/places', { preHandler: [optionalAuth] }, async (request) => {
    const { categoryId, search, includeHidden } = request.query as {
      categoryId?: string;
      search?: string;
      includeHidden?: string;
    };
    const canManage = hasPermission(request.user?.role, 'gis', 'update');
    const showHidden = canManage && includeHidden === 'true';

    const places = await prisma.gisPlace.findMany({
      where: {
        ...(showHidden ? {} : { isVisible: true, category: { isVisible: true } }),
        ...(categoryId ? { categoryId } : {}),
      },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    });

    const filtered = search?.trim()
      ? places.filter((p) => {
          const q = search.trim().toLowerCase();
          return (
            JSON.stringify(p.nameJson).toLowerCase().includes(q) ||
            JSON.stringify(p.descriptionJson).toLowerCase().includes(q) ||
            JSON.stringify(p.addressJson || {}).toLowerCase().includes(q)
          );
        })
      : places;

    return { places: filtered };
  });

  app.post(
    '/gis/places',
    { preHandler: [requirePermission('gis', 'create')] },
    async (request, reply) => {
      const parsed = PlaceCreateSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const cat = await prisma.gisCategory.findUnique({ where: { id: parsed.data.categoryId } });
      if (!cat) return reply.status(404).send({ error: 'Catégorie SIG introuvable.' });

      const googleMapsUrl =
        parsed.data.googleMapsUrl && parsed.data.googleMapsUrl.length > 0
          ? parsed.data.googleMapsUrl
          : `https://www.google.com/maps?q=${parsed.data.latitude},${parsed.data.longitude}`;

      const place = await prisma.gisPlace.create({
        data: {
          ...parsed.data,
          googleMapsUrl,
        },
        include: { category: true },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CREATE_GIS_PLACE',
        entityType: 'GisPlace',
        entityId: place.id,
        afterJson: { id: place.id, categoryId: place.categoryId, latitude: place.latitude, longitude: place.longitude },
        ipAddress: request.ip,
      });

      await triggerFrontendRevalidation(['gis']);
      return reply.status(201).send({ place });
    }
  );

  app.patch(
    '/gis/places/:id',
    { preHandler: [requirePermission('gis', 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = PlaceUpdateSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const existing = await prisma.gisPlace.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Endroit SIG introuvable.' });

      const nextLat = parsed.data.latitude ?? existing.latitude;
      const nextLng = parsed.data.longitude ?? existing.longitude;
      const nextGmaps =
        parsed.data.googleMapsUrl === ''
          ? `https://www.google.com/maps?q=${nextLat},${nextLng}`
          : parsed.data.googleMapsUrl;

      const place = await prisma.gisPlace.update({
        where: { id },
        data: {
          ...parsed.data,
          ...(nextGmaps !== undefined ? { googleMapsUrl: nextGmaps } : {}),
        },
        include: { category: true },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_GIS_PLACE',
        entityType: 'GisPlace',
        entityId: id,
        beforeJson: existing,
        afterJson: place,
        ipAddress: request.ip,
      });

      return { place };
    }
  );

  app.delete(
    '/gis/places/:id',
    { preHandler: [requirePermission('gis', 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const existing = await prisma.gisPlace.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Endroit SIG introuvable.' });

      await prisma.gisPlace.delete({ where: { id } });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'DELETE_GIS_PLACE',
        entityType: 'GisPlace',
        entityId: id,
        beforeJson: existing,
        ipAddress: request.ip,
      });

      return { ok: true };
    }
  );
}
