import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { prisma, PortfolioStatus, Prisma } from '@tataouine/db';
import {
  ArtisanPortfolioCreateSchema,
  ArtisanPortfolioModerateSchema,
  ArtisanPortfolioUpdateSchema,
  ArtisanProductCreateSchema,
  ArtisanProductUpdateSchema,
  PortfolioInquiryCreateSchema,
  hasPermission,
} from '@tataouine/shared';
import { optionalAuth, requireAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { storeValidatedImage } from '../../utils/image.js';

function emptyToNull(val: string | undefined | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildSlugBase(brandNameJson: Record<string, string>, ownerName: string): string {
  const source = brandNameJson.fr || brandNameJson.en || ownerName || '';
  const cleaned = source
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = crypto.randomBytes(3).toString('hex');
  return cleaned ? `${cleaned}-${suffix}` : `artisan-${suffix}`;
}

async function ensureUniqueSlug(requestedSlug: string | undefined, brandNameJson: Record<string, string>, ownerName: string) {
  const base = requestedSlug?.trim() || buildSlugBase(brandNameJson, ownerName);
  const existing = await prisma.artisanPortfolio.findUnique({ where: { slug: base } });
  if (!existing) return base;
  return `${base}-${crypto.randomBytes(2).toString('hex')}`;
}

export async function artisanRoutes(app: FastifyInstance) {
  // Public directory + optional admin filtering
  app.get('/artisan-portfolios', { preHandler: [optionalAuth] }, async (request) => {
    const {
      category,
      seekingInvestment,
      locality,
      q,
      status,
      limit = '30',
      offset = '0',
    } = request.query as Record<string, string>;

    const canModerate = hasPermission(request.user?.role, 'artisan_portfolios', 'moderate');

    const where: Record<string, any> = {
      ...(canModerate
        ? status
          ? { status: status as PortfolioStatus }
          : {}
        : { status: PortfolioStatus.PUBLISHED }),
      ...(category ? { craftCategory: category } : {}),
      ...(seekingInvestment === 'true' ? { seekingInvestment: true } : {}),
      ...(locality ? { locality: { contains: locality, mode: 'insensitive' } } : {}),
    };

    const [allMatching, totalPublished, totalProducts, seekingInvestmentCount, verifiedCount] =
      await Promise.all([
        prisma.artisanPortfolio.findMany({
          where,
          orderBy: [{ isFeatured: 'desc' }, { isVerifiedByMunicipality: 'desc' }, { createdAt: 'desc' }],
          include: {
            products: {
              where: { isAvailable: true },
              orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
              take: 4,
            },
            _count: { select: { products: true, inquiries: true } },
          },
        }),
        prisma.artisanPortfolio.count({ where: { status: PortfolioStatus.PUBLISHED } }),
        prisma.artisanProduct.count({
          where: { portfolio: { status: PortfolioStatus.PUBLISHED } },
        }),
        prisma.artisanPortfolio.count({
          where: { status: PortfolioStatus.PUBLISHED, seekingInvestment: true },
        }),
        prisma.artisanPortfolio.count({
          where: { status: PortfolioStatus.PUBLISHED, isVerifiedByMunicipality: true },
        }),
      ]);

    const query = q?.trim().toLowerCase() || '';
    const filtered = query
      ? allMatching.filter((p) => {
          const haystack = JSON.stringify({
            brand: p.brandNameJson,
            bio: p.bioJson,
            pitch: p.investmentPitchJson,
            owner: p.ownerName,
            locality: p.locality,
            products: p.products.map((pr) => pr.titleJson),
          }).toLowerCase();
          return haystack.includes(query);
        })
      : allMatching;

    const start = Math.max(0, Number(offset) || 0);
    const take = Math.min(Math.max(1, Number(limit) || 30), 100);

    return {
      items: filtered.slice(start, start + take),
      total: filtered.length,
      stats: {
        totalPublished,
        totalProducts,
        seekingInvestmentCount,
        verifiedCount,
      },
    };
  });

  // Authenticated woman artisan: list her own portfolios + products + inquiries
  app.get('/artisan-portfolios/mine', { preHandler: [requireAuth] }, async (request) => {
    const items = await prisma.artisanPortfolio.findMany({
      where: { ownerUserId: request.user.sub },
      orderBy: { updatedAt: 'desc' },
      include: {
        products: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] },
        inquiries: { orderBy: { createdAt: 'desc' } },
      },
    });
    return { items };
  });

  // Upload craft / product photo for any authenticated user
  app.post('/artisan-portfolios/media', { preHandler: [requireAuth] }, async (request, reply) => {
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
        source: `artisan-portfolio:${request.user.sub}`,
      });
      return reply.status(201).send({ item });
    } catch (err) {
      return reply.status(400).send({
        error: err instanceof Error ? err.message : 'Format image invalide.',
      });
    }
  });

  // Public detail view by slug (drafts visible only to owner or moderator)
  app.get('/artisan-portfolios/:slug', { preHandler: [optionalAuth] }, async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const portfolio = await prisma.artisanPortfolio.findUnique({
      where: { slug },
      include: {
        products: { orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }] },
        _count: { select: { products: true, inquiries: true } },
      },
    });
    if (!portfolio) {
      return reply.status(404).send({ error: 'Portfolio introuvable.' });
    }

    const isOwner = request.user?.sub === portfolio.ownerUserId;
    const canModerate = hasPermission(request.user?.role, 'artisan_portfolios', 'moderate');
    if (portfolio.status !== PortfolioStatus.PUBLISHED && !isOwner && !canModerate) {
      return reply.status(404).send({ error: 'Portfolio introuvable.' });
    }

    if (portfolio.status === PortfolioStatus.PUBLISHED && !isOwner) {
      await prisma.artisanPortfolio
        .update({
          where: { id: portfolio.id },
          data: { viewsCount: { increment: 1 } },
        })
        .catch(() => {});
    }

    return { portfolio };
  });

  // Create a new portfolio
  app.post(
    '/artisan-portfolios',
    { preHandler: [requirePermission('artisan_portfolios', 'create')] },
    async (request, reply) => {
      const parsed = ArtisanPortfolioCreateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides', details: parsed.error.flatten() });
      }
      const data = parsed.data;
      const slug = await ensureUniqueSlug(data.slug, data.brandNameJson, data.ownerName);

      const portfolio = await prisma.artisanPortfolio.create({
        data: {
          slug,
          ownerUserId: request.user.sub,
          brandNameJson: data.brandNameJson,
          ownerName: data.ownerName,
          craftCategory: data.craftCategory,
          bioJson: data.bioJson,
          locality: emptyToNull(data.locality),
          phone: emptyToNull(data.phone),
          whatsapp: emptyToNull(data.whatsapp),
          email: emptyToNull(data.email),
          websiteOrSocial: emptyToNull(data.websiteOrSocial),
          coverImageUrl: emptyToNull(data.coverImageUrl),
          seekingInvestment: data.seekingInvestment,
          investmentGoalTnd: data.investmentGoalTnd ?? null,
          investmentPitchJson: data.investmentPitchJson ?? Prisma.JsonNull,
          yearsExperience: data.yearsExperience ?? null,
          status: data.status as PortfolioStatus,
        },
        include: {
          products: true,
          inquiries: true,
        },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CREATE_ARTISAN_PORTFOLIO',
        entityType: 'ArtisanPortfolio',
        entityId: portfolio.id,
        afterJson: { slug: portfolio.slug, craftCategory: portfolio.craftCategory, seekingInvestment: portfolio.seekingInvestment },
        ipAddress: request.ip,
      });

      return reply.status(201).send({ portfolio });
    }
  );

  // Update portfolio (owner or moderator)
  app.patch('/artisan-portfolios/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await prisma.artisanPortfolio.findUnique({ where: { id } });
    if (!existing) {
      return reply.status(404).send({ error: 'Portfolio introuvable.' });
    }

    const isOwner = existing.ownerUserId === request.user.sub;
    const canModerate = hasPermission(request.user.role, 'artisan_portfolios', 'moderate');
    if (!isOwner && !canModerate) {
      return reply.status(403).send({ error: 'Accès refusé à ce portfolio.' });
    }

    const parsed = ArtisanPortfolioUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Données invalides', details: parsed.error.flatten() });
    }
    const data = parsed.data;

    const updated = await prisma.artisanPortfolio.update({
      where: { id },
      data: {
        ...(data.brandNameJson ? { brandNameJson: data.brandNameJson } : {}),
        ...(data.ownerName !== undefined ? { ownerName: data.ownerName } : {}),
        ...(data.craftCategory !== undefined ? { craftCategory: data.craftCategory } : {}),
        ...(data.bioJson ? { bioJson: data.bioJson } : {}),
        ...(data.locality !== undefined ? { locality: emptyToNull(data.locality) } : {}),
        ...(data.phone !== undefined ? { phone: emptyToNull(data.phone) } : {}),
        ...(data.whatsapp !== undefined ? { whatsapp: emptyToNull(data.whatsapp) } : {}),
        ...(data.email !== undefined ? { email: emptyToNull(data.email) } : {}),
        ...(data.websiteOrSocial !== undefined ? { websiteOrSocial: emptyToNull(data.websiteOrSocial) } : {}),
        ...(data.coverImageUrl !== undefined ? { coverImageUrl: emptyToNull(data.coverImageUrl) } : {}),
        ...(data.seekingInvestment !== undefined ? { seekingInvestment: data.seekingInvestment } : {}),
        ...(data.investmentGoalTnd !== undefined ? { investmentGoalTnd: data.investmentGoalTnd } : {}),
        ...(data.investmentPitchJson !== undefined
          ? { investmentPitchJson: data.investmentPitchJson ?? Prisma.JsonNull }
          : {}),
        ...(data.yearsExperience !== undefined ? { yearsExperience: data.yearsExperience } : {}),
        ...(data.status !== undefined ? { status: data.status as PortfolioStatus } : {}),
      },
      include: {
        products: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] },
        inquiries: { orderBy: { createdAt: 'desc' } },
      },
    });

    await writeAuditLog({
      actorId: request.user.sub,
      actorRole: request.user.role,
      action: 'UPDATE_ARTISAN_PORTFOLIO',
      entityType: 'ArtisanPortfolio',
      entityId: updated.id,
      ipAddress: request.ip,
    });

    return { portfolio: updated };
  });

  // Delete portfolio (owner or moderator)
  app.delete('/artisan-portfolios/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await prisma.artisanPortfolio.findUnique({ where: { id } });
    if (!existing) {
      return reply.status(404).send({ error: 'Portfolio introuvable.' });
    }
    const isOwner = existing.ownerUserId === request.user.sub;
    const canModerate = hasPermission(request.user.role, 'artisan_portfolios', 'moderate');
    if (!isOwner && !canModerate) {
      return reply.status(403).send({ error: 'Accès refusé.' });
    }

    await prisma.artisanPortfolio.delete({ where: { id } });
    await writeAuditLog({
      actorId: request.user.sub,
      actorRole: request.user.role,
      action: 'DELETE_ARTISAN_PORTFOLIO',
      entityType: 'ArtisanPortfolio',
      entityId: id,
      ipAddress: request.ip,
    });
    return { ok: true };
  });

  // Municipal moderation (verify badge, feature, approve/suspend)
  app.patch(
    '/artisan-portfolios/:id/moderate',
    { preHandler: [requirePermission('artisan_portfolios', 'moderate')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = ArtisanPortfolioModerateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides', details: parsed.error.flatten() });
      }
      const existing = await prisma.artisanPortfolio.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Portfolio introuvable.' });

      const updated = await prisma.artisanPortfolio.update({
        where: { id },
        data: {
          ...(parsed.data.status !== undefined ? { status: parsed.data.status as PortfolioStatus } : {}),
          ...(parsed.data.isVerifiedByMunicipality !== undefined
            ? { isVerifiedByMunicipality: parsed.data.isVerifiedByMunicipality }
            : {}),
          ...(parsed.data.isFeatured !== undefined ? { isFeatured: parsed.data.isFeatured } : {}),
        },
        include: { _count: { select: { products: true, inquiries: true } } },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'MODERATE_ARTISAN_PORTFOLIO',
        entityType: 'ArtisanPortfolio',
        entityId: id,
        afterJson: parsed.data,
        ipAddress: request.ip,
      });

      return { portfolio: updated };
    }
  );

  // Products CRUD inside a portfolio
  app.post('/artisan-portfolios/:id/products', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const portfolio = await prisma.artisanPortfolio.findUnique({ where: { id } });
    if (!portfolio) return reply.status(404).send({ error: 'Portfolio introuvable.' });

    const isOwner = portfolio.ownerUserId === request.user.sub;
    const canModerate = hasPermission(request.user.role, 'artisan_portfolios', 'moderate');
    if (!isOwner && !canModerate) {
      return reply.status(403).send({ error: 'Accès refusé.' });
    }

    const parsed = ArtisanProductCreateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Données produit invalides', details: parsed.error.flatten() });
    }
    const d = parsed.data;

    const product = await prisma.artisanProduct.create({
      data: {
        portfolioId: id,
        titleJson: d.titleJson,
        descriptionJson: d.descriptionJson,
        category: d.category,
        priceTnd: d.priceTnd ?? null,
        minOrderQty: d.minOrderQty ?? null,
        unitLabel: emptyToNull(d.unitLabel),
        imageUrl: emptyToNull(d.imageUrl),
        galleryJson: d.galleryJson ?? Prisma.JsonNull,
        materialsJson: d.materialsJson ?? Prisma.JsonNull,
        isAvailable: d.isAvailable,
        isFeatured: d.isFeatured,
        sortOrder: d.sortOrder,
      },
    });

    return reply.status(201).send({ product });
  });

  app.patch(
    '/artisan-portfolios/:id/products/:productId',
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const { id, productId } = request.params as { id: string; productId: string };
      const portfolio = await prisma.artisanPortfolio.findUnique({ where: { id } });
      if (!portfolio) return reply.status(404).send({ error: 'Portfolio introuvable.' });

      const isOwner = portfolio.ownerUserId === request.user.sub;
      const canModerate = hasPermission(request.user.role, 'artisan_portfolios', 'moderate');
      if (!isOwner && !canModerate) {
        return reply.status(403).send({ error: 'Accès refusé.' });
      }

      const existingProduct = await prisma.artisanProduct.findFirst({
        where: { id: productId, portfolioId: id },
      });
      if (!existingProduct) return reply.status(404).send({ error: 'Produit introuvable.' });

      const parsed = ArtisanProductUpdateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides', details: parsed.error.flatten() });
      }
      const d = parsed.data;

      const product = await prisma.artisanProduct.update({
        where: { id: productId },
        data: {
          ...(d.titleJson ? { titleJson: d.titleJson } : {}),
          ...(d.descriptionJson ? { descriptionJson: d.descriptionJson } : {}),
          ...(d.category !== undefined ? { category: d.category } : {}),
          ...(d.priceTnd !== undefined ? { priceTnd: d.priceTnd } : {}),
          ...(d.minOrderQty !== undefined ? { minOrderQty: d.minOrderQty } : {}),
          ...(d.unitLabel !== undefined ? { unitLabel: emptyToNull(d.unitLabel) } : {}),
          ...(d.imageUrl !== undefined ? { imageUrl: emptyToNull(d.imageUrl) } : {}),
          ...(d.galleryJson !== undefined ? { galleryJson: d.galleryJson } : {}),
          ...(d.materialsJson !== undefined ? { materialsJson: d.materialsJson ?? Prisma.JsonNull } : {}),
          ...(d.isAvailable !== undefined ? { isAvailable: d.isAvailable } : {}),
          ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
          ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
        },
      });

      return { product };
    }
  );

  app.delete(
    '/artisan-portfolios/:id/products/:productId',
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const { id, productId } = request.params as { id: string; productId: string };
      const portfolio = await prisma.artisanPortfolio.findUnique({ where: { id } });
      if (!portfolio) return reply.status(404).send({ error: 'Portfolio introuvable.' });

      const isOwner = portfolio.ownerUserId === request.user.sub;
      const canModerate = hasPermission(request.user.role, 'artisan_portfolios', 'moderate');
      if (!isOwner && !canModerate) {
        return reply.status(403).send({ error: 'Accès refusé.' });
      }

      const deleted = await prisma.artisanProduct.deleteMany({
        where: { id: productId, portfolioId: id },
      });
      if (deleted.count === 0) return reply.status(404).send({ error: 'Produit introuvable.' });

      return { ok: true };
    }
  );

  // Public Investment / Partnership / Wholesale Inquiry submission
  app.post('/artisan-portfolios/:id/inquiries', async (request, reply) => {
    const { id } = request.params as { id: string };
    const portfolio = await prisma.artisanPortfolio.findUnique({ where: { id } });
    if (!portfolio || portfolio.status !== PortfolioStatus.PUBLISHED) {
      return reply.status(404).send({ error: 'Portfolio introuvable ou non publié.' });
    }

    const parsed = PortfolioInquiryCreateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Données invalides', details: parsed.error.flatten() });
    }
    const d = parsed.data;

    const inquiry = await prisma.portfolioInvestmentInquiry.create({
      data: {
        portfolioId: id,
        senderName: d.senderName,
        senderEmail: emptyToNull(d.senderEmail),
        senderPhone: emptyToNull(d.senderPhone),
        organization: emptyToNull(d.organization),
        inquiryType: d.inquiryType,
        proposedAmountTnd: d.proposedAmountTnd ?? null,
        message: d.message,
      },
    });

    await writeAuditLog({
      action: 'SUBMIT_INVESTMENT_INQUIRY',
      entityType: 'PortfolioInvestmentInquiry',
      entityId: inquiry.id,
      afterJson: { portfolioId: id, inquiryType: inquiry.inquiryType },
      ipAddress: request.ip,
    });

    return reply.status(201).send({
      inquiry: {
        id: inquiry.id,
        inquiryType: inquiry.inquiryType,
        createdAt: inquiry.createdAt,
      },
    });
  });

  // Owner updates inquiry status (READ / REPLIED)
  app.patch(
    '/artisan-portfolios/:id/inquiries/:inquiryId',
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const { id, inquiryId } = request.params as { id: string; inquiryId: string };
      const portfolio = await prisma.artisanPortfolio.findUnique({ where: { id } });
      if (!portfolio) return reply.status(404).send({ error: 'Portfolio introuvable.' });
      if (portfolio.ownerUserId !== request.user.sub && !hasPermission(request.user.role, 'artisan_portfolios', 'moderate')) {
        return reply.status(403).send({ error: 'Accès refusé.' });
      }

      const statusVal = (request.body as { status?: string })?.status;
      if (!statusVal || !['NEW', 'READ', 'REPLIED'].includes(statusVal)) {
        return reply.status(400).send({ error: 'Statut invalide.' });
      }

      const updated = await prisma.portfolioInvestmentInquiry.updateMany({
        where: { id: inquiryId, portfolioId: id },
        data: { status: statusVal },
      });
      if (updated.count === 0) return reply.status(404).send({ error: 'Demande introuvable.' });
      return { ok: true, status: statusVal };
    }
  );
}
