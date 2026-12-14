import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');

export type StorageDriverName = 'local' | 'vercel_blob' | 's3';

function getDriver(): StorageDriverName {
  const raw = (process.env.STORAGE_DRIVER || 'local').toLowerCase();
  if (raw === 'vercel_blob') return 'vercel_blob';
  if (raw === 's3') return 's3';
  return 'local';
}

function getLocalBaseDir(): string {
  return process.env.STORAGE_LOCAL_DIR || path.join(repoRoot, 'storage');
}

export interface StoredObjectResult {
  storagePath: string; // Chemin relatif local OU URL HTTPS distante (Vercel Blob / S3 public/CDN)
  driver: StorageDriverName;
}

/**
 * Abstraction unifiée de stockage compatible serveur local (on-premise) ET Vercel (Blob / S3-R2).
 * Sur Vercel, le filesystem est éphémère : définir STORAGE_DRIVER="vercel_blob" + BLOB_READ_WRITE_TOKEN.
 */
export async function saveBinaryObject(params: {
  folder: 'pdfs' | 'images' | 'archives';
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<StoredObjectResult> {
  const driver = getDriver();
  const relPath = `${params.folder}/${params.fileName}`;

  if (driver === 'vercel_blob') {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) {
      throw new Error('BLOB_READ_WRITE_TOKEN manquant pour STORAGE_DRIVER=vercel_blob');
    }
    const resp = await fetch(`https://blob.vercel-storage.com/${relPath}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': params.mimeType,
        'x-api-version': '7',
      },
      body: new Uint8Array(params.buffer),
    });
    if (!resp.ok) {
      throw new Error(`Échec upload Vercel Blob (${resp.status})`);
    }
    const data = (await resp.json()) as { url: string };
    return { storagePath: data.url, driver };
  }

  if (driver === 's3') {
    const endpoint = process.env.S3_ENDPOINT;
    const bucket = process.env.S3_BUCKET;
    const token = process.env.S3_BEARER_TOKEN;
    if (!endpoint || !bucket) {
      throw new Error('S3_ENDPOINT / S3_BUCKET requis pour STORAGE_DRIVER=s3');
    }
    const url = `${endpoint.replace(/\/$/, '')}/${bucket}/${relPath}`;
    const resp = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': params.mimeType,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: new Uint8Array(params.buffer),
    });
    if (!resp.ok) {
      throw new Error(`Échec upload S3/R2 (${resp.status})`);
    }
    return { storagePath: url, driver };
  }

  const base = getLocalBaseDir();
  const targetDir = path.join(base, params.folder);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(base, relPath), params.buffer);
  return { storagePath: relPath, driver: 'local' };
}

export async function readBinaryObject(storagePath: string): Promise<Buffer | null> {
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
    const resp = await fetch(storagePath);
    if (!resp.ok) return null;
    const arr = await resp.arrayBuffer();
    return Buffer.from(arr);
  }
  const fullPath = path.resolve(getLocalBaseDir(), storagePath);
  if (!fs.existsSync(fullPath)) return null;
  return fs.readFileSync(fullPath);
}
