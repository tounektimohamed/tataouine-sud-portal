import { buildApp } from './app.js';

async function start() {
  const app = await buildApp();
  const port = Number(process.env.API_PORT || 4000);
  const host = process.env.API_HOST || '0.0.0.0';

  try {
    await app.listen({ port, host });
    console.log(`[api] Serveur CMS Tataouine Sud prêt sur http://localhost:${port} (Swagger: /docs)`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
