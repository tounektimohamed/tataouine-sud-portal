import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');

async function main() {
  const dataDir = process.env.PGLITE_DATA_DIR || path.join(repoRoot, 'data', 'pgdata');
  fs.mkdirSync(dataDir, { recursive: true });

  const db = await PGlite.create({ dataDir });
  await db.exec(`
    DO $$ BEGIN
      IF NOT EXISTS (SELECT FROM pg_database WHERE datname = 'tataouine_cms') THEN
        -- PGlite single-db mode uses default postgres db; create schema aliases cleanly
        NULL;
      END IF;
    END $$;
  `);

  const port = Number(process.env.PG_PORT || 5432);
  const server = new PGLiteSocketServer({
    db,
    port,
    host: '127.0.0.1',
  });

  process.on('uncaughtException', (err: any) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE') return;
    console.error('[local-pg] Uncaught:', err);
  });

  await server.start();
  console.log(`[local-pg] PostgreSQL local (PGlite) démarré sur 127.0.0.1:${port} (data: ${dataDir})`);

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[local-pg] Erreur fatale:', err);
  process.exit(1);
});
