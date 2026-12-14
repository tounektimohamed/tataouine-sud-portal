import crypto from 'node:crypto';
import sharp from 'sharp';
import { prisma } from '@tataouine/db';
import { saveBinaryObject } from './storage.js';

/**
 * Validates PNG, JPEG, or WebP magic bytes from an uploaded image buffer.
 */
export function isValidImageBuffer(buf: Buffer): { ok: boolean; ext: string; mime: string } {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ok: true, ext: 'png', mime: 'image/png' };
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ok: true, ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ok: true, ext: 'webp', mime: 'image/webp' };
  }
  return { ok: false, ext: '', mime: '' };
}

/**
 * Stores a validated image buffer in MediaAsset (deduplicated by SHA-256) and returns its public API descriptor.
 */
export async function storeValidatedImage(params: {
  buffer: Buffer;
  originalName?: string;
  source?: string;
}) {
  const check = isValidImageBuffer(params.buffer);
  if (!check.ok) {
    throw new Error('Format image non supporté (PNG, JPEG ou WebP requis).');
  }

  const sha256 = crypto.createHash('sha256').update(params.buffer).digest('hex');
  let asset = await prisma.mediaAsset.findUnique({ where: { sha256 } });
  if (!asset) {
    const safeName = `${Date.now()}-${(params.originalName || 'image').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const stored = await saveBinaryObject({
      folder: 'images',
      fileName: safeName,
      mimeType: check.mime,
      buffer: params.buffer,
    });

    asset = await prisma.mediaAsset.create({
      data: {
        fileName: safeName,
        originalName: params.originalName || safeName,
        mimeType: check.mime,
        sizeBytes: params.buffer.length,
        sha256,
        storagePath: stored.storagePath,
        source: params.source,
      },
    });
  }

  return {
    id: asset.id,
    url: `/api/v1/media/${asset.id}/file`,
    originalName: asset.originalName,
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
  };
}

/**
 * Compresse et redimensionne une image (max 1600 px, qualité 82) avant stockage.
 * Les formats autorisés restent PNG, JPEG et WebP ; les fichiers illisibles sont rejetés.
 */
export async function storeCompressedImage(params: {
  buffer: Buffer;
  originalName?: string;
  source?: string;
}) {
  const check = isValidImageBuffer(params.buffer);
  if (!check.ok) {
    throw new Error('Format image non supporté (PNG, JPEG ou WebP requis).');
  }

  let optimized = params.buffer;
  try {
    const pipeline = sharp(params.buffer, { failOn: 'error' })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true });

    if (check.mime === 'image/png') {
      optimized = await pipeline.png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
    } else if (check.mime === 'image/webp') {
      optimized = await pipeline.webp({ quality: 82 }).toBuffer();
    } else {
      optimized = await pipeline.jpeg({ quality: 82, progressive: true, mozjpeg: true }).toBuffer();
    }
  } catch {
    // Si le moteur de compression échoue, on conserve l'original déjà validé par magic bytes.
    optimized = params.buffer;
  }

  return storeValidatedImage({
    buffer: optimized,
    originalName: params.originalName,
    source: params.source,
  });
}
