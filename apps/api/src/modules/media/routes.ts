import type { FastifyInstance } from 'fastify';
import { prisma } from '@tataouine/db';
import { requirePermission } from '../../plugins/auth.js';
import { readBinaryObject } from '../../utils/storage.js';
import { storeValidatedImage } from '../../utils/image.js';

export async function mediaRoutes(app: FastifyInstance) {
  app.get('/media', async () => {
    const assets = await prisma.mediaAsset.findMany({
      where: { mimeType: { startsWith: 'image/' } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const builtIn = [
      { id: 'builtin-hero', url: '/images/hero-tataouine.jpg', originalName: 'hero-tataouine.jpg', mimeType: 'image/jpeg' },
      { id: 'builtin-crest', url: '/images/coat-of-arms-tataouine.png', originalName: 'coat-of-arms-tataouine.png', mimeType: 'image/png' },
    ];

    const uploaded = assets.map((a) => ({
      id: a.id,
      url: `/api/v1/media/${a.id}/file`,
      originalName: a.originalName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
    }));

    return { items: [...builtIn, ...uploaded] };
  });

  app.post(
    '/media',
    { preHandler: [requirePermission('pages', 'update')] },
    async (request, reply) => {
      const filePart = await request.file();
      if (!filePart) {
        return reply.status(400).send({ error: 'Fichier image requis.' });
      }
      const buf = await filePart.toBuffer();
      if (buf.length > 8 * 1024 * 1024) {
        return reply.status(413).send({ error: 'Taille maximale image : 8 Mo.' });
      }
      try {
        const item = await storeValidatedImage({
          buffer: buf,
          originalName: filePart.filename,
        });
        return reply.status(201).send({ item });
      } catch (err) {
        return reply.status(400).send({
          error: err instanceof Error ? err.message : 'Format image invalide.',
        });
      }
    }
  );

  app.get('/media/:id/file', async (request, reply) => {
    const { id } = request.params as { id: string };
    const asset = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) return reply.status(404).send({ error: 'Média introuvable' });

    const buf = await readBinaryObject(asset.storagePath);
    if (!buf) {
      return reply.status(404).send({ error: 'Fichier introuvable' });
    }
    reply.header('Content-Type', asset.mimeType).send(buf);
  });
}
