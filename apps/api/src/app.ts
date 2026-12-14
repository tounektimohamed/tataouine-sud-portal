import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

import { authRoutes } from './modules/auth/routes.js';
import { settingsRoutes } from './modules/settings/routes.js';
import { pagesRoutes } from './modules/pages/routes.js';
import { newsRoutes } from './modules/news/routes.js';
import { documentsRoutes } from './modules/documents/routes.js';
import { institutionalRoutes } from './modules/institutional/routes.js';
import { requestsRoutes } from './modules/requests/routes.js';
import { searchRoutes } from './modules/search/routes.js';
import { aiRoutes } from './modules/ai/routes.js';
import { mediaRoutes } from './modules/media/routes.js';
import { gisRoutes } from './modules/gis/routes.js';
import { translationsRoutes } from './modules/translations/routes.js';
import { artisanRoutes } from './modules/artisan/routes.js';
import { collecteRoutes } from './modules/ter/collecte.routes.js';
import { urgencesRoutes } from './modules/ter/urgences.routes.js';
import { faqRoutes } from './modules/ter/faq.routes.js';
import { femmesRoutes } from './modules/femmes/routes.js';

export async function buildApp() {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
    credentials: true,
  });
  await app.register(cookie);
  await app.register(jwt, {
    secret: process.env.JWT_SECRET || 'tataouine-dev-jwt-secret-change-in-production-32chars',
    cookie: {
      cookieName: 'tat_token',
      signed: false,
    },
  });
  await app.register(multipart, {
    limits: { fileSize: 25 * 1024 * 1024 },
  });
  await app.register(rateLimit, {
    max: 300,
    timeWindow: '1 minute',
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'API CMS Commune de Tataouine Sud',
        description: 'API Headless CMS trilingue (AR/FR/EN), Téléservices Citoyens et Agents IA/MCP',
        version: '1.0.0',
      },
    },
  });
  await app.register(swaggerUi, { routePrefix: '/docs' });

  app.get('/health', async () => ({
    status: 'ok',
    service: 'tataouine-cms-api',
    timestamp: new Date().toISOString(),
  }));

  await app.register(
    async (v1) => {
      await v1.register(authRoutes, { prefix: '/auth' });
      await v1.register(settingsRoutes);
      await v1.register(pagesRoutes);
      await v1.register(newsRoutes);
      await v1.register(documentsRoutes);
      await v1.register(institutionalRoutes);
      await v1.register(requestsRoutes);
      await v1.register(searchRoutes);
      await v1.register(aiRoutes);
      await v1.register(mediaRoutes);
      await v1.register(gisRoutes);
      await v1.register(translationsRoutes);
      await v1.register(artisanRoutes);
      await v1.register(collecteRoutes);
      await v1.register(urgencesRoutes);
      await v1.register(faqRoutes);
      await v1.register(femmesRoutes);
    },
    { prefix: '/api/v1' }
  );

  return app;
}
