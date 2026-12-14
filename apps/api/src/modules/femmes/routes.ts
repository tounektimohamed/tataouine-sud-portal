import crypto from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  prisma,
  ConsentementScope,
  FemmeMediaKind,
  FemmePortfolioStatus,
  Prisma,
  Role,
  SignalementStatus,
} from '@tataouine/db';
import {
  FemmeAdminReportUpdateSchema,
  FemmeBlocksPayloadSchema,
  FemmeCategoryCreateSchema,
  FemmeCategoryUpdateSchema,
  FemmeContactsVisibilitySchema,
  FemmeMediaKindEnum,
  FemmeModerateSchema,
  FemmePortfolioCreateSchema,
  FemmePortfolioUpdateSchema,
  FemmeProductCreateSchema,
  FemmeProductUpdateSchema,
  FemmeReportSchema,
  hasPermission,
  type LocaleCode,
} from '@tataouine/shared';
import { optionalAuth, requireAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { storeCompressedImage } from '../../utils/image.js';
import { sanitizeHttpUrl, sanitizeLocalizedPlainText, sanitizePlainText } from '../../utils/sanitize.js';
import { triggerFrontendRevalidation } from '../../utils/revalidate.js';
import { normalizeSearchText, scoreSearchMatch } from '../search/normalize.js';

const RESOURCE = 'femmes_portfolios';

const TEXT_KEYS = [
  'femmesSpace.intro',
  'femmesSpace.terms',
  'femmesSpace.charter',
  'femmesSpace.consentText',
] as const;

const DEFAULT_TEXTS: Record<(typeof TEXT_KEYS)[number], Record<LocaleCode, string>> = {
  'femmesSpace.intro': {
    ar: 'فضاء مخصص للنساء المنتجات ببلدية تطاوين الجنوبية: المنتجات الفلاحية، الصناعات التقليدية، الخياطة والنسيج، الطبخ ومنتجات الأرض. تُنشر الصفحات بعد موافقة الفريق البلدي.',
    fr: "Espace dédié aux femmes entrepreneures de la Commune de Tataouine Sud : produits agricoles, artisanat traditionnel, couture et tissage, cuisine et produits du terroir. Les pages sont publiées après validation par l'équipe municipale.",
    en: 'Space dedicated to women entrepreneurs of Tataouine South Municipality: farm produce, traditional crafts, sewing and weaving, cooking and local terroir products. Pages are published after validation by the municipal team.',
  },
  'femmesSpace.terms': {
    ar: 'شروط استخدام الفضاء: تقديم معلومات صحيحة، احترام حقوق الآخرين، الموافقة الصريحة على نشر البيانات، وعدم نشر محتوى مخالف للقانون.',
    fr: "Conditions d'utilisation : fournir des informations exactes, respecter les droits d'autrui, consentir explicitement à la publication des données et ne pas publier de contenu contraire à la loi.",
    en: 'Terms of use: provide accurate information, respect the rights of others, give explicit consent to publish data and do not publish unlawful content.',
  },
  'femmesSpace.charter': {
    ar: 'ميثاق الفضاء: الأصالة والاحترام، عدم نشر صور أو أرقام دون موافقة، إمكانية إخفاء الاتصال أو حذف الصفحة في أي وقت، ومراجعة بلدية قبل النشر.',
    fr: "Charte de l'espace : authenticité et respect, aucune photo ou coordonnée publiée sans accord, possibilité de masquer ses contacts ou de supprimer sa page à tout moment, et validation municipale avant publication.",
    en: 'Space charter: authenticity and respect, no photo or contact published without consent, ability to hide contacts or delete the page at any time, and municipal validation before publication.',
  },
  'femmesSpace.consentText': {
    ar: `أوافق صراحة على نشر اسمي أو اسم نشاطي، نبذتي، صوري ومنتجاتي ومعلومات الاتصال التي أختار إظهارها على بوابة بلدية تطاوين الجنوبية. يمكنني إخفاء اتصالاتي أو تعديل صفحتي أو حذفها في أي وقت.`,
    fr: `J'accepte expressément la publication de mon nom ou nom d'activité, de ma biographie, de mes photos, de mes produits et des coordonnées que je choisis d'afficher sur le portail de la Commune de Tataouine Sud. Je peux masquer mes contacts, modifier ou supprimer ma page à tout moment.`,
    en: `I expressly consent to the publication of my name or business name, biography, photos, products and the contact details I choose to display on the Tataouine South Municipality portal. I can hide my contacts, edit or delete my page at any time.`,
  },
};

function resolveLocale(raw: unknown): LocaleCode {
  return raw === 'ar' || raw === 'en' || raw === 'fr' ? raw : 'fr';
}

function cleanLocalized(value: unknown, maxLength = 5000) {
  const cleaned = sanitizeLocalizedPlainText(value, maxLength);
  return cleaned.ar || cleaned.fr || cleaned.en ? cleaned : null;
}

function cleanOptionalLocalized(value: unknown, maxLength = 5000) {
  if (!value) return null;
  return cleanLocalized(value, maxLength);
}

function cleanText(value: unknown, maxLength = 5000): string | null {
  const cleaned = sanitizePlainText(value, maxLength);
  return cleaned || null;
}

function cleanPhone(value: unknown): string | null {
  const cleaned = sanitizePlainText(value, 30);
  return /^[0-9+().\-\s]{6,30}$/.test(cleaned) ? cleaned : null;
}

function cleanEmail(value: unknown): string | null {
  const cleaned = sanitizePlainText(value, 160).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned) ? cleaned : null;
}

function cleanUrl(value: unknown): string | null {
  return sanitizeHttpUrl(value);
}

function buildSlugBase(values: Array<string | null | undefined>): string {
  for (const value of values) {
    if (!value) continue;
    const cleaned = value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    if (cleaned.length >= 2) return cleaned;
  }
  return `porteuse-${crypto.randomBytes(3).toString('hex')}`;
}

async function ensureUniquePortfolioSlug(base: string): Promise<string> {
  let candidate = base;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const existing = await prisma.portfolioFemme.findUnique({ where: { slug: candidate } });
    if (!existing) return candidate;
    candidate = `${base.slice(0, 54)}-${crypto.randomBytes(2).toString('hex')}`;
  }
  return `${base.slice(0, 48)}-${crypto.randomBytes(4).toString('hex')}`;
}

function isManager(request: FastifyRequest): boolean {
  return hasPermission(request.user?.role, RESOURCE, 'moderate');
}

function canReadAll(request: FastifyRequest): boolean {
  return hasPermission(request.user?.role, RESOURCE, 'read') && isManager(request);
}

async function getFemmeTexts() {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: [...TEXT_KEYS] } } });
  const map = new Map(rows.map((row) => [row.key, row.valueJson]));
  const texts = {} as Record<(typeof TEXT_KEYS)[number], Record<LocaleCode, string>>;
  for (const key of TEXT_KEYS) {
    const value = map.get(key) as Record<string, unknown> | undefined;
    texts[key] = {
      ar: typeof value?.ar === 'string' && value.ar.trim() ? value.ar : DEFAULT_TEXTS[key].ar,
      fr: typeof value?.fr === 'string' && value.fr.trim() ? value.fr : DEFAULT_TEXTS[key].fr,
      en: typeof value?.en === 'string' && value.en.trim() ? value.en : DEFAULT_TEXTS[key].en,
    };
  }
  return texts;
}

function latestConsent(portfolio: any) {
  const list = Array.isArray(portfolio.consentements) ? portfolio.consentements : [];
  return list
    .filter((item: any) => item.scope === 'PUBLICATION' && item.granted && !item.revokedAt)
    .sort((a: any, b: any) => new Date(b.acceptedAt).getTime() - new Date(a.acceptedAt).getTime())[0] ?? null;
}

function serializePortfolio(portfolio: any, full: boolean) {
  const medias = Array.isArray(portfolio.medias) ? portfolio.medias : [];
  const products = Array.isArray(portfolio.produits) ? portfolio.produits : [];
  const blocks = Array.isArray(portfolio.blocs) ? portfolio.blocs : [];

  return {
    id: portfolio.id,
    slug: portfolio.slug,
    publicName: portfolio.publicName,
    activityNameJson: portfolio.activityNameJson,
    bioJson: portfolio.bioJson,
    savoirFaireJson: portfolio.savoirFaireJson,
    category: portfolio.category
      ? {
          id: portfolio.category.id,
          code: portfolio.category.code,
          nameJson: portfolio.category.nameJson,
          icon: portfolio.category.icon,
        }
      : null,
    quartier: portfolio.quartier
      ? {
          id: portfolio.quartier.id,
          code: portfolio.quartier.code,
          nameJson: portfolio.quartier.nameJson,
        }
      : null,
    zoneLabel: portfolio.zoneLabel,
    status: portfolio.status,
    isFeatured: portfolio.isFeatured,
    isDemo: portfolio.isDemo,
    viewsCount: portfolio.viewsCount,
    publishedAt: portfolio.publishedAt,
    submittedAt: portfolio.submittedAt,
    createdAt: portfolio.createdAt,
    updatedAt: portfolio.updatedAt,
    coverUrl:
      medias.find((media: any) => media.kind === 'COVER')?.url ??
      medias.find((media: any) => media.kind === 'GALLERY')?.url ??
      null,
    logoUrl: medias.find((media: any) => media.kind === 'LOGO')?.url ?? null,
    medias: medias.map((media: any) => ({
      id: media.id,
      kind: media.kind,
      url: media.url,
      altJson: media.altJson,
      sortOrder: media.sortOrder,
    })),
    produits: products
      .filter((product: any) => full || product.isActive)
      .map((product: any) => ({
        id: product.id,
        nameJson: product.nameJson,
        descriptionJson: product.descriptionJson,
        priceLabel: product.priceLabel,
        imageUrl: product.imageUrl,
        sortOrder: product.sortOrder,
        isActive: product.isActive,
      })),
    blocs: blocks
      .filter((block: any) => full || block.isVisible)
      .map((block: any) => ({
        id: block.id,
        type: block.type,
        contentJson: block.contentJson,
        sortOrder: block.sortOrder,
        isVisible: block.isVisible,
      })),
    contactPhone: full || portfolio.showPhone ? portfolio.contactPhone : null,
    contactWhatsapp: full || portfolio.showWhatsapp ? portfolio.contactWhatsapp : null,
    contactEmail: full || portfolio.showEmail ? portfolio.contactEmail : null,
    contactFacebook: full || portfolio.showSocial ? portfolio.contactFacebook : null,
    contactInstagram: full || portfolio.showSocial ? portfolio.contactInstagram : null,
    contactWebsite: full || portfolio.showSocial ? portfolio.contactWebsite : null,
    showPhone: portfolio.showPhone,
    showWhatsapp: portfolio.showWhatsapp,
    showEmail: portfolio.showEmail,
    showSocial: portfolio.showSocial,
    ...(full
      ? {
          ownerUserId: portfolio.ownerUserId,
          moderationNote: portfolio.moderationNote,
          reviewedAt: portfolio.reviewedAt,
          owner: portfolio.owner
            ? {
                id: portfolio.owner.id,
                username: portfolio.owner.username,
                fullName: portfolio.owner.fullName,
                email: portfolio.owner.email,
              }
            : undefined,
          consentActive: Boolean(latestConsent(portfolio)),
          consentements: portfolio.consentements,
          signalements: portfolio.signalements,
        }
      : {}),
  };
}

async function requireOwnedPortfolio(request: FastifyRequest, reply: FastifyReply, id: string) {
  const portfolio = await prisma.portfolioFemme.findUnique({ where: { id } });
  if (!portfolio) {
    reply.status(404).send({ error: 'Portfolio introuvable.' });
    return null;
  }
  if (portfolio.ownerUserId !== request.user.sub) {
    reply.status(403).send({ error: 'Vous ne pouvez modifier que votre propre page.' });
    return null;
  }
  return portfolio;
}

/**
 * Toute modification sensible (photos, produits, textes) d'une page déjà validée
 * la renvoie en validation municipale avant republication.
 */
function sensitiveEditData(status: FemmePortfolioStatus): Prisma.PortfolioFemmeUncheckedUpdateInput {
  if (status !== FemmePortfolioStatus.PUBLISHED && status !== FemmePortfolioStatus.VALIDATED) {
    return {};
  }
  return {
    status: FemmePortfolioStatus.SUBMITTED,
    submittedAt: new Date(),
    moderationNote: 'Modification après publication : revalidation municipale requise.',
  };
}

function ensureContactVisibilityIsConsistent(data: {
  showPhone: boolean;
  showWhatsapp: boolean;
  showEmail: boolean;
  showSocial: boolean;
  contactPhone: string | null;
  contactWhatsapp: string | null;
  contactEmail: string | null;
  contactFacebook: string | null;
  contactInstagram: string | null;
  contactWebsite: string | null;
}): string | null {
  if (data.showPhone && !data.contactPhone) return 'Un numéro de téléphone est requis pour afficher le bouton Appeler.';
  if (data.showWhatsapp && !data.contactWhatsapp) return 'Un numéro WhatsApp est requis pour afficher le bouton WhatsApp.';
  if (data.showEmail && !data.contactEmail) return 'Une adresse e-mail est requise pour afficher le bouton E-mail.';
  if (data.showSocial && !data.contactFacebook && !data.contactInstagram && !data.contactWebsite) {
    return 'Un lien social ou un site web est requis pour afficher les liens.';
  }
  return null;
}

function cleanBlockContent(type: string, raw: unknown): Record<string, unknown> | null {
  const content = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (type === 'TEXT') {
    const title = cleanOptionalLocalized(content.title, 300);
    const body = cleanLocalized(content.body, 8000);
    if (!body) return null;
    return { title, body };
  }
  if (type === 'IMAGE') {
    const url = cleanUrl(content.url);
    if (!url) return null;
    return {
      url,
      alt: cleanOptionalLocalized(content.alt, 300),
      caption: cleanOptionalLocalized(content.caption, 500),
    };
  }
  if (type === 'GALLERY') {
    const urls = Array.isArray(content.urls)
      ? content.urls.map((item) => cleanUrl(item)).filter((item): item is string => Boolean(item)).slice(0, 12)
      : [];
    if (urls.length === 0) return null;
    return { urls, caption: cleanOptionalLocalized(content.caption, 500) };
  }
  if (type === 'CONTACT') {
    return { title: cleanOptionalLocalized(content.title, 300) };
  }
  return null;
}

export async function femmesRoutes(app: FastifyInstance) {
  // ------------------------------------------------------------
  // Référentiels publics
  // ------------------------------------------------------------
  app.get('/femmes/infos', async () => {
    const texts = await getFemmeTexts();
    return { texts };
  });

  app.get('/femmes/categories', async () => {
    const items = await prisma.categorieActivite.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: {
          select: { portfolios: { where: { status: FemmePortfolioStatus.PUBLISHED } } },
        },
      },
    });
    return {
      items: items.map((item) => ({
        ...item,
        publishedCount: item._count.portfolios,
      })),
    };
  });

  app.get('/femmes/quartiers', async () => {
    const items = await prisma.quartier.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, code: true, nameJson: true },
    });
    return { items };
  });

  // ------------------------------------------------------------
  // Annuaire public
  // ------------------------------------------------------------
  app.get('/femmes', { preHandler: [optionalAuth] }, async (request) => {
    const {
      category,
      quartier,
      q,
      featured,
      status,
      limit = '24',
      offset = '0',
      demo,
    } = request.query as Record<string, string>;

    const manager = canReadAll(request);
    const query = q?.trim() || '';
    const where: Prisma.PortfolioFemmeWhereInput = {
      ...(manager && status && status !== 'all'
        ? { status: status as FemmePortfolioStatus }
        : { status: FemmePortfolioStatus.PUBLISHED }),
      ...(category ? { category: { code: category } } : {}),
      ...(quartier ? { quartier: { code: quartier } } : {}),
      ...(featured === 'true' ? { isFeatured: true } : {}),
      ...(demo === 'true' ? { isDemo: true } : {}),
    };

    const rows = await prisma.portfolioFemme.findMany({
      where,
      orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }, { updatedAt: 'desc' }],
      include: {
        category: true,
        quartier: true,
        medias: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        produits: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          take: 4,
        },
        _count: { select: { produits: true, medias: true } },
      },
      take: 300,
    });

    const filtered = query
      ? rows
          .map((row) => ({
            row,
            score: scoreSearchMatch(query, [
              { text: row.publicName, weight: 4 },
              { text: JSON.stringify(row.activityNameJson), weight: 4 },
              { text: JSON.stringify(row.bioJson), weight: 2 },
              { text: JSON.stringify(row.savoirFaireJson ?? {}), weight: 1.5 },
              { text: row.category?.code.replace(/_/g, ' ') ?? '', weight: 2 },
              { text: JSON.stringify(row.category?.nameJson ?? {}), weight: 2 },
              { text: JSON.stringify(row.quartier?.nameJson ?? {}), weight: 1.5 },
              { text: row.zoneLabel ?? '', weight: 1 },
              { text: JSON.stringify(row.produits.map((product) => product.nameJson)), weight: 1.5 },
            ]),
          }))
          .filter((entry) => entry.score > 0)
          .sort((a, b) => b.score - a.score)
      : rows.map((row) => ({ row, score: 0 }));

    const start = Math.max(0, Number(offset) || 0);
    const take = Math.min(Math.max(1, Number(limit) || 24), 60);
    const pageItems = filtered.slice(start, start + take).map(({ row }) => ({
      ...serializePortfolio(row, false),
      productCount: row._count.produits,
      mediaCount: row._count.medias,
    }));

    return {
      items: pageItems,
      total: filtered.length,
      normalizedQuery: query ? normalizeSearchText(query) : '',
      stats: {
        published: rows.length,
        featured: rows.filter((row) => row.isFeatured).length,
      },
    };
  });

  app.get('/femmes/:slug', { preHandler: [optionalAuth] }, async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const portfolio = await prisma.portfolioFemme.findUnique({
      where: { slug },
      include: {
        category: true,
        quartier: true,
        owner: { select: { id: true, username: true, fullName: true, email: true } },
        medias: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        produits: { orderBy: [{ isActive: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }] },
        blocs: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        consentements: {
          where: { scope: ConsentementScope.PUBLICATION, granted: true, revokedAt: null },
          orderBy: { acceptedAt: 'desc' },
          take: 1,
        },
        signalements: { where: { status: SignalementStatus.NEW }, take: 5 },
      },
    });
    if (!portfolio) return reply.status(404).send({ error: 'Portfolio introuvable.' });

    const owner = request.user?.sub === portfolio.ownerUserId;
    const manager = isManager(request);
    const full = owner || manager;
    if (portfolio.status !== FemmePortfolioStatus.PUBLISHED && !full) {
      return reply.status(404).send({ error: 'Portfolio introuvable.' });
    }

    if (portfolio.status === FemmePortfolioStatus.PUBLISHED && !full) {
      await prisma.portfolioFemme
        .update({ where: { id: portfolio.id }, data: { viewsCount: { increment: 1 } } })
        .catch(() => {});
    }

    return {
      portfolio: serializePortfolio(portfolio, full),
      canEdit: owner,
      canModerate: manager,
      moderationNote: full ? portfolio.moderationNote : undefined,
    };
  });

  // Signalement citoyen (limitation de débit + honeypot anti-spam)
  app.post(
    '/femmes/:slug/signaler',
    {
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const { slug } = request.params as { slug: string };
      const parsed = FemmeReportSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Signalement invalide.', details: parsed.error.flatten() });
      }
      if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
        return reply.status(202).send({ ok: true });
      }

      const portfolio = await prisma.portfolioFemme.findUnique({ where: { slug } });
      if (!portfolio || portfolio.status !== FemmePortfolioStatus.PUBLISHED) {
        return reply.status(404).send({ error: 'Portfolio introuvable.' });
      }

      const report = await prisma.signalementPortfolio.create({
        data: {
          portfolioId: portfolio.id,
          reason: parsed.data.reason,
          details: cleanText(parsed.data.details, 2000),
          reporterName: cleanText(parsed.data.reporterName, 120),
          reporterEmail: cleanEmail(parsed.data.reporterEmail),
        },
      });

      await writeAuditLog({
        action: 'REPORT_FEMME_PORTFOLIO',
        entityType: 'SignalementPortfolio',
        entityId: report.id,
        afterJson: { portfolioId: portfolio.id, reason: report.reason },
        ipAddress: request.ip,
      });

      return reply.status(201).send({ ok: true, reportId: report.id });
    }
  );

  // ------------------------------------------------------------
  // Espace de la porteuse de portfolio
  // ------------------------------------------------------------
  app.get('/femmes/me/portfolios', { preHandler: [requireAuth] }, async (request) => {
    const items = await prisma.portfolioFemme.findMany({
      where: { ownerUserId: request.user.sub },
      orderBy: { updatedAt: 'desc' },
      include: {
        category: true,
        quartier: true,
        medias: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        produits: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        blocs: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        consentements: {
          where: { scope: ConsentementScope.PUBLICATION, granted: true, revokedAt: null },
          orderBy: { acceptedAt: 'desc' },
          take: 1,
        },
        _count: { select: { signalements: { where: { status: SignalementStatus.NEW } } } },
      },
    });
    return {
      items: items.map((item) => ({
        ...serializePortfolio(item, true),
        pendingReports: item._count.signalements,
      })),
    };
  });

  app.post(
    '/femmes/me/portfolios',
    {
      preHandler: [requirePermission(RESOURCE, 'create')],
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const parsed = FemmePortfolioCreateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides.', details: parsed.error.flatten() });
      }
      const data = parsed.data;

      const category = await prisma.categorieActivite.findUnique({ where: { id: data.categoryId } });
      if (!category || !category.isActive) {
        return reply.status(400).send({ error: 'Catégorie d’activité introuvable ou inactive.' });
      }
      if (data.quartierId) {
        const quartier = await prisma.quartier.findUnique({ where: { id: data.quartierId } });
        if (!quartier || !quartier.isActive) {
          return reply.status(400).send({ error: 'Quartier introuvable ou inactif.' });
        }
      }

      const activityNameJson = cleanLocalized(data.activityNameJson, 300);
      const bioJson = cleanLocalized(data.bioJson, 8000);
      const publicName = cleanText(data.publicName, 120);
      if (!activityNameJson || !bioJson || !publicName) {
        return reply.status(400).send({ error: 'Nom public, nom d’activité et biographie sont obligatoires.' });
      }

      const contacts = {
        showPhone: data.showPhone,
        showWhatsapp: data.showWhatsapp,
        showEmail: data.showEmail,
        showSocial: data.showSocial,
        contactPhone: cleanPhone(data.contactPhone),
        contactWhatsapp: cleanPhone(data.contactWhatsapp),
        contactEmail: cleanEmail(data.contactEmail),
        contactFacebook: cleanUrl(data.contactFacebook),
        contactInstagram: cleanUrl(data.contactInstagram),
        contactWebsite: cleanUrl(data.contactWebsite),
      };
      const contactError = ensureContactVisibilityIsConsistent(contacts);
      if (contactError) return reply.status(400).send({ error: contactError });

      const texts = await getFemmeTexts();
      const slug = await ensureUniquePortfolioSlug(
        buildSlugBase([
          cleanText((data.activityNameJson as any)?.fr, 120),
          cleanText((data.activityNameJson as any)?.en, 120),
          publicName,
        ])
      );

      const portfolio = await prisma.$transaction(async (tx) => {
        const created = await tx.portfolioFemme.create({
          data: {
            slug,
            ownerUserId: request.user.sub,
            publicName,
            activityNameJson,
            bioJson,
            savoirFaireJson: cleanOptionalLocalized(data.savoirFaireJson, 4000) ?? Prisma.JsonNull,
            categoryId: category.id,
            quartierId: data.quartierId || null,
            zoneLabel: cleanText(data.zoneLabel, 120),
            ...contacts,
            status: FemmePortfolioStatus.DRAFT,
            source: 'SAISIE_PORTEUSE',
          },
        });

        const snapshot = {
          version: data.consentTextVersion || 'v1',
          text: texts['femmesSpace.consentText'],
          capturedAt: new Date().toISOString(),
        };
        for (const scope of [
          ConsentementScope.PUBLICATION,
          ConsentementScope.CONTACTS,
          ConsentementScope.IMAGE_RIGHTS,
        ]) {
          await tx.consentementPortfolio.create({
            data: {
              portfolioId: created.id,
              userId: request.user.sub,
              scope,
              textVersion: data.consentTextVersion || 'v1',
              textSnapshotJson: snapshot as any,
              granted: true,
              ipAddress: request.ip,
              userAgent: request.headers['user-agent']?.slice(0, 500),
            },
          });
        }
        return created;
      });

      if (request.user.role === Role.CITIZEN) {
        await prisma.user
          .update({ where: { id: request.user.sub }, data: { role: Role.PORTFOLIO_OWNER } })
          .catch(() => {});
      }

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CREATE_FEMME_PORTFOLIO',
        entityType: 'PortfolioFemme',
        entityId: portfolio.id,
        afterJson: { slug: portfolio.slug, categoryId: category.code },
        ipAddress: request.ip,
      });

      return reply.status(201).send({ portfolio });
    }
  );

  app.patch('/femmes/me/portfolios/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await requireOwnedPortfolio(request, reply, id);
    if (!existing) return;

    const parsed = FemmePortfolioUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Données invalides.', details: parsed.error.flatten() });
    }
    const data = parsed.data;

    if (data.categoryId) {
      const category = await prisma.categorieActivite.findUnique({ where: { id: data.categoryId } });
      if (!category || !category.isActive) {
        return reply.status(400).send({ error: 'Catégorie d’activité introuvable ou inactive.' });
      }
    }
    if (data.quartierId) {
      const quartier = await prisma.quartier.findUnique({ where: { id: data.quartierId } });
      if (!quartier || !quartier.isActive) {
        return reply.status(400).send({ error: 'Quartier introuvable ou inactif.' });
      }
    }

    const nextContacts = {
      showPhone: data.showPhone ?? existing.showPhone,
      showWhatsapp: data.showWhatsapp ?? existing.showWhatsapp,
      showEmail: data.showEmail ?? existing.showEmail,
      showSocial: data.showSocial ?? existing.showSocial,
      contactPhone: data.contactPhone !== undefined ? cleanPhone(data.contactPhone) : existing.contactPhone,
      contactWhatsapp:
        data.contactWhatsapp !== undefined ? cleanPhone(data.contactWhatsapp) : existing.contactWhatsapp,
      contactEmail: data.contactEmail !== undefined ? cleanEmail(data.contactEmail) : existing.contactEmail,
      contactFacebook:
        data.contactFacebook !== undefined ? cleanUrl(data.contactFacebook) : existing.contactFacebook,
      contactInstagram:
        data.contactInstagram !== undefined ? cleanUrl(data.contactInstagram) : existing.contactInstagram,
      contactWebsite:
        data.contactWebsite !== undefined ? cleanUrl(data.contactWebsite) : existing.contactWebsite,
    };
    const contactError = ensureContactVisibilityIsConsistent(nextContacts);
    if (contactError) return reply.status(400).send({ error: contactError });

    const requiresRevalidation =
      existing.status === FemmePortfolioStatus.PUBLISHED || existing.status === FemmePortfolioStatus.VALIDATED;

    const updated = await prisma.portfolioFemme.update({
      where: { id },
      data: {
        ...(data.publicName !== undefined ? { publicName: cleanText(data.publicName, 120) || existing.publicName } : {}),
        ...(data.activityNameJson
          ? { activityNameJson: cleanLocalized(data.activityNameJson, 300) ?? existing.activityNameJson }
          : {}),
        ...(data.bioJson ? { bioJson: cleanLocalized(data.bioJson, 8000) ?? existing.bioJson } : {}),
        ...(data.savoirFaireJson !== undefined
          ? { savoirFaireJson: cleanOptionalLocalized(data.savoirFaireJson, 4000) ?? Prisma.JsonNull }
          : {}),
        ...(data.categoryId ? { categoryId: data.categoryId } : {}),
        ...(data.quartierId !== undefined ? { quartierId: data.quartierId || null } : {}),
        ...(data.zoneLabel !== undefined ? { zoneLabel: cleanText(data.zoneLabel, 120) } : {}),
        ...nextContacts,
        ...(requiresRevalidation
          ? {
              status: FemmePortfolioStatus.SUBMITTED,
              submittedAt: new Date(),
              moderationNote: 'Modification après publication : revalidation municipale requise.',
            }
          : {}),
      } as Prisma.PortfolioFemmeUncheckedUpdateInput,
    });

    await writeAuditLog({
      actorId: request.user.sub,
      actorRole: request.user.role,
      action: 'UPDATE_FEMME_PORTFOLIO',
      entityType: 'PortfolioFemme',
      entityId: updated.id,
      beforeJson: { status: existing.status },
      afterJson: { status: updated.status, fields: Object.keys(data) },
      ipAddress: request.ip,
    });

    if (requiresRevalidation) {
      await triggerFrontendRevalidation(['femmes']);
    }

    return { portfolio: updated };
  });

  app.patch(
    '/femmes/me/portfolios/:id/contacts-visibility',
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const existing = await requireOwnedPortfolio(request, reply, id);
      if (!existing) return;

      const parsed = FemmeContactsVisibilitySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides.', details: parsed.error.flatten() });
      }
      const data = parsed.data;
      const next = {
        showPhone: data.showPhone ?? existing.showPhone,
        showWhatsapp: data.showWhatsapp ?? existing.showWhatsapp,
        showEmail: data.showEmail ?? existing.showEmail,
        showSocial: data.showSocial ?? existing.showSocial,
      };
      const contactError = ensureContactVisibilityIsConsistent({
        ...next,
        contactPhone: existing.contactPhone,
        contactWhatsapp: existing.contactWhatsapp,
        contactEmail: existing.contactEmail,
        contactFacebook: existing.contactFacebook,
        contactInstagram: existing.contactInstagram,
        contactWebsite: existing.contactWebsite,
      });
      if (contactError) return reply.status(400).send({ error: contactError });

      const updated = await prisma.portfolioFemme.update({ where: { id }, data: next });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_FEMME_CONTACTS_VISIBILITY',
        entityType: 'PortfolioFemme',
        entityId: updated.id,
        afterJson: next,
        ipAddress: request.ip,
      });
      return { portfolio: serializePortfolio(updated, true) };
    }
  );

  app.post('/femmes/me/portfolios/:id/consent', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await requireOwnedPortfolio(request, reply, id);
    if (!existing) return;
    const body = request.body as { accepted?: boolean; textVersion?: string };
    if (body?.accepted !== true) {
      return reply.status(400).send({ error: 'Le consentement explicite doit être accepté.' });
    }
    const texts = await getFemmeTexts();
    const version = cleanText(body.textVersion, 40) || 'v1';
    const snapshot = { version, text: texts['femmesSpace.consentText'], capturedAt: new Date().toISOString() };

    const created = await prisma.$transaction(async (tx) => {
      await tx.consentementPortfolio.updateMany({
        where: { portfolioId: id, granted: true, revokedAt: null },
        data: { granted: false, revokedAt: new Date() },
      });
      const rows = [];
      for (const scope of [
        ConsentementScope.PUBLICATION,
        ConsentementScope.CONTACTS,
        ConsentementScope.IMAGE_RIGHTS,
      ]) {
        rows.push(
          await tx.consentementPortfolio.create({
            data: {
              portfolioId: id,
              userId: request.user.sub,
              scope,
              textVersion: version,
              textSnapshotJson: snapshot as any,
              granted: true,
              ipAddress: request.ip,
              userAgent: request.headers['user-agent']?.slice(0, 500),
            },
          })
        );
      }
      return rows;
    });

    await writeAuditLog({
      actorId: request.user.sub,
      actorRole: request.user.role,
      action: 'RENEW_FEMME_CONSENT',
      entityType: 'PortfolioFemme',
      entityId: id,
      afterJson: { version, scopes: created.map((row) => row.scope) },
      ipAddress: request.ip,
    });
    return { ok: true, consents: created };
  });

  app.post('/femmes/me/portfolios/:id/submit', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await requireOwnedPortfolio(request, reply, id);
    if (!existing) return;

    if (
      existing.status !== FemmePortfolioStatus.DRAFT &&
      existing.status !== FemmePortfolioStatus.REJECTED &&
      existing.status !== FemmePortfolioStatus.VALIDATED
    ) {
      return reply.status(400).send({ error: 'Cette page ne peut pas être soumise dans son état actuel.' });
    }

    const consent = await prisma.consentementPortfolio.findFirst({
      where: {
        portfolioId: id,
        scope: ConsentementScope.PUBLICATION,
        granted: true,
        revokedAt: null,
      },
      orderBy: { acceptedAt: 'desc' },
    });
    if (!consent) {
      return reply.status(400).send({ error: 'Un consentement explicite actif est requis avant la soumission.' });
    }

    const updated = await prisma.portfolioFemme.update({
      where: { id },
      data: {
        status: FemmePortfolioStatus.SUBMITTED,
        submittedAt: new Date(),
        moderationNote: null,
      },
    });
    await writeAuditLog({
      actorId: request.user.sub,
      actorRole: request.user.role,
      action: 'SUBMIT_FEMME_PORTFOLIO',
      entityType: 'PortfolioFemme',
      entityId: id,
      beforeJson: { status: existing.status },
      afterJson: { status: updated.status },
      ipAddress: request.ip,
    });
    return { portfolio: updated };
  });

  // Upload d'images (logo, couverture, galerie ou produit)
  app.post(
    '/femmes/me/portfolios/:id/medias',
    {
      preHandler: [requireAuth],
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const existing = await requireOwnedPortfolio(request, reply, id);
      if (!existing) return;

      const count = await prisma.mediaPortfolio.count({ where: { portfolioId: id } });
      if (count >= 20) {
        return reply.status(400).send({ error: 'Limite de 20 images atteinte pour cette page.' });
      }

      const filePart = await request.file();
      if (!filePart) return reply.status(400).send({ error: 'Fichier image requis.' });
      const buffer = await filePart.toBuffer();
      if (buffer.length > 6 * 1024 * 1024) {
        return reply.status(413).send({ error: 'Taille maximale image : 6 Mo.' });
      }

      const kindRaw = String((request.query as Record<string, string>)?.kind || 'GALLERY').toUpperCase();
      const kindParsed = FemmeMediaKindEnum.safeParse(kindRaw);
      if (!kindParsed.success) {
        return reply.status(400).send({ error: 'Type de média invalide.' });
      }

      try {
        const stored = await storeCompressedImage({
          buffer,
          originalName: filePart.filename,
          source: `femme-portfolio:${request.user.sub}`,
        });
        const media = await prisma.mediaPortfolio.create({
          data: {
            portfolioId: id,
            kind: kindParsed.data as FemmeMediaKind,
            url: stored.url,
            mimeType: stored.mimeType,
            sizeBytes: stored.sizeBytes,
            sortOrder: count,
          },
        });
        const revalidation = sensitiveEditData(existing.status);
        if (Object.keys(revalidation).length > 0) {
          await prisma.portfolioFemme.update({ where: { id }, data: revalidation });
          await triggerFrontendRevalidation(['femmes']);
        }
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'UPLOAD_FEMME_MEDIA',
          entityType: 'MediaPortfolio',
          entityId: media.id,
          afterJson: { portfolioId: id, kind: media.kind, sizeBytes: media.sizeBytes },
          ipAddress: request.ip,
        });
        return reply.status(201).send({ item: media });
      } catch (error) {
        return reply.status(400).send({
          error: error instanceof Error ? error.message : 'Image invalide.',
        });
      }
    }
  );

  app.delete(
    '/femmes/me/portfolios/:id/medias/:mediaId',
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const { id, mediaId } = request.params as { id: string; mediaId: string };
      const existing = await requireOwnedPortfolio(request, reply, id);
      if (!existing) return;
      const deleted = await prisma.mediaPortfolio.deleteMany({ where: { id: mediaId, portfolioId: id } });
      if (deleted.count === 0) return reply.status(404).send({ error: 'Média introuvable.' });
      const revalidation = sensitiveEditData(existing.status);
      if (Object.keys(revalidation).length > 0) {
        await prisma.portfolioFemme.update({ where: { id }, data: revalidation });
        await triggerFrontendRevalidation(['femmes']);
      }
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'DELETE_FEMME_MEDIA',
        entityType: 'MediaPortfolio',
        entityId: mediaId,
        ipAddress: request.ip,
      });
      return { ok: true };
    }
  );

  // Produits
  app.post('/femmes/me/portfolios/:id/produits', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await requireOwnedPortfolio(request, reply, id);
    if (!existing) return;

    const count = await prisma.produitPortfolio.count({ where: { portfolioId: id } });
    if (count >= 30) return reply.status(400).send({ error: 'Limite de 30 produits atteinte.' });

    const parsed = FemmeProductCreateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Données produit invalides.', details: parsed.error.flatten() });
    }
    const data = parsed.data;
    const nameJson = cleanLocalized(data.nameJson, 200);
    if (!nameJson) return reply.status(400).send({ error: 'Le nom du produit est obligatoire.' });

    const product = await prisma.produitPortfolio.create({
      data: {
        portfolioId: id,
        nameJson,
        descriptionJson: cleanOptionalLocalized(data.descriptionJson, 2000) ?? Prisma.JsonNull,
        priceLabel: cleanText(data.priceLabel, 60),
        imageUrl: cleanUrl(data.imageUrl),
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
    });
    const revalidation = sensitiveEditData(existing.status);
    if (Object.keys(revalidation).length > 0) {
      await prisma.portfolioFemme.update({ where: { id }, data: revalidation });
      await triggerFrontendRevalidation(['femmes']);
    }
    await writeAuditLog({
      actorId: request.user.sub,
      actorRole: request.user.role,
      action: 'CREATE_FEMME_PRODUCT',
      entityType: 'ProduitPortfolio',
      entityId: product.id,
      afterJson: { portfolioId: id },
      ipAddress: request.ip,
    });
    return reply.status(201).send({ product });
  });

  app.patch(
    '/femmes/me/portfolios/:id/produits/:productId',
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const { id, productId } = request.params as { id: string; productId: string };
      const existing = await requireOwnedPortfolio(request, reply, id);
      if (!existing) return;
      const current = await prisma.produitPortfolio.findFirst({ where: { id: productId, portfolioId: id } });
      if (!current) return reply.status(404).send({ error: 'Produit introuvable.' });

      const parsed = FemmeProductUpdateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides.', details: parsed.error.flatten() });
      }
      const data = parsed.data;
      const updated = await prisma.produitPortfolio.update({
        where: { id: productId },
        data: {
          ...(data.nameJson
            ? {
                nameJson:
                  cleanLocalized(data.nameJson, 200) ??
                  (current.nameJson as Prisma.InputJsonValue),
              }
            : {}),
          ...(data.descriptionJson !== undefined
            ? { descriptionJson: cleanOptionalLocalized(data.descriptionJson, 2000) ?? Prisma.JsonNull }
            : {}),
          ...(data.priceLabel !== undefined ? { priceLabel: cleanText(data.priceLabel, 60) } : {}),
          ...(data.imageUrl !== undefined ? { imageUrl: cleanUrl(data.imageUrl) } : {}),
          ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
      });
      const revalidation = sensitiveEditData(existing.status);
      if (Object.keys(revalidation).length > 0) {
        await prisma.portfolioFemme.update({ where: { id }, data: revalidation });
        await triggerFrontendRevalidation(['femmes']);
      }
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_FEMME_PRODUCT',
        entityType: 'ProduitPortfolio',
        entityId: productId,
        afterJson: { portfolioId: id },
        ipAddress: request.ip,
      });
      return { product: updated };
    }
  );

  app.delete(
    '/femmes/me/portfolios/:id/produits/:productId',
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const { id, productId } = request.params as { id: string; productId: string };
      const existing = await requireOwnedPortfolio(request, reply, id);
      if (!existing) return;
      const deleted = await prisma.produitPortfolio.deleteMany({ where: { id: productId, portfolioId: id } });
      if (deleted.count === 0) return reply.status(404).send({ error: 'Produit introuvable.' });
      const revalidation = sensitiveEditData(existing.status);
      if (Object.keys(revalidation).length > 0) {
        await prisma.portfolioFemme.update({ where: { id }, data: revalidation });
        await triggerFrontendRevalidation(['femmes']);
      }
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'DELETE_FEMME_PRODUCT',
        entityType: 'ProduitPortfolio',
        entityId: productId,
        ipAddress: request.ip,
      });
      return { ok: true };
    }
  );

  // Éditeur simplifié : blocs autorisés TEXT / IMAGE / GALLERY / CONTACT
  app.put('/femmes/me/portfolios/:id/blocs', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await requireOwnedPortfolio(request, reply, id);
    if (!existing) return;

    const parsed = FemmeBlocksPayloadSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Blocs invalides.', details: parsed.error.flatten() });
    }

    const blocks = parsed.data.blocks
      .map((block, index) => {
        const content = cleanBlockContent(block.type, block.contentJson);
        return content
          ? {
              type: block.type,
              contentJson: content as Prisma.InputJsonValue,
              sortOrder: block.sortOrder ?? index,
              isVisible: block.isVisible,
            }
          : null;
      })
      .filter((block): block is NonNullable<typeof block> => Boolean(block));

    if (blocks.length !== parsed.data.blocks.length) {
      return reply.status(400).send({ error: 'Un ou plusieurs blocs sont incomplets ou contiennent une URL invalide.' });
    }

    const requiresRevalidation =
      existing.status === FemmePortfolioStatus.PUBLISHED || existing.status === FemmePortfolioStatus.VALIDATED;

    const saved = await prisma.$transaction(async (tx) => {
      await tx.portfolioFemmeBloc.deleteMany({ where: { portfolioId: id } });
      for (let index = 0; index < blocks.length; index += 1) {
        await tx.portfolioFemmeBloc.create({
          data: {
            portfolioId: id,
            type: blocks[index].type,
            contentJson: blocks[index].contentJson,
            sortOrder: index,
            isVisible: blocks[index].isVisible,
          },
        });
      }
      if (requiresRevalidation) {
        await tx.portfolioFemme.update({
          where: { id },
          data: {
            status: FemmePortfolioStatus.SUBMITTED,
            submittedAt: new Date(),
            moderationNote: 'Modification après publication : revalidation municipale requise.',
          },
        });
      }
      return tx.portfolioFemmeBloc.findMany({
        where: { portfolioId: id },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
    });

    await writeAuditLog({
      actorId: request.user.sub,
      actorRole: request.user.role,
      action: 'UPDATE_FEMME_BLOCKS',
      entityType: 'PortfolioFemme',
      entityId: id,
      afterJson: { blockCount: saved.length, revalidationRequired: requiresRevalidation },
      ipAddress: request.ip,
    });
    if (requiresRevalidation) await triggerFrontendRevalidation(['femmes']);
    return { blocks: saved };
  });

  app.delete('/femmes/me/portfolios/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await requireOwnedPortfolio(request, reply, id);
    if (!existing) return;
    await prisma.portfolioFemme.delete({ where: { id } });
    await writeAuditLog({
      actorId: request.user.sub,
      actorRole: request.user.role,
      action: 'DELETE_FEMME_PORTFOLIO',
      entityType: 'PortfolioFemme',
      entityId: id,
      beforeJson: { slug: existing.slug, status: existing.status },
      ipAddress: request.ip,
    });
    await triggerFrontendRevalidation(['femmes']);
    return { ok: true };
  });

  // ------------------------------------------------------------
  // Administration & modération
  // ------------------------------------------------------------
  app.get(
    '/femmes/admin/stats',
    { preHandler: [requirePermission(RESOURCE, 'read')] },
    async () => {
      const [byStatus, total, views, newReports, demos, categories] = await Promise.all([
        prisma.portfolioFemme.groupBy({ by: ['status'], _count: { _all: true } }),
        prisma.portfolioFemme.count(),
        prisma.portfolioFemme.aggregate({ _sum: { viewsCount: true } }),
        prisma.signalementPortfolio.count({ where: { status: SignalementStatus.NEW } }),
        prisma.portfolioFemme.count({ where: { isDemo: true } }),
        prisma.categorieActivite.findMany({
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }],
          include: {
            _count: {
              select: {
                portfolios: { where: { status: FemmePortfolioStatus.PUBLISHED } },
              },
            },
          },
        }),
      ]);

      const statusMap = Object.fromEntries(byStatus.map((row) => [row.status, row._count._all]));
      return {
        total,
        byStatus: statusMap,
        views: views._sum.viewsCount ?? 0,
        newReports,
        demos,
        categories: categories.map((category) => ({
          id: category.id,
          code: category.code,
          nameJson: category.nameJson,
          publishedCount: category._count.portfolios,
        })),
      };
    }
  );

  app.get(
    '/femmes/admin/portfolios',
    { preHandler: [requirePermission(RESOURCE, 'read')] },
    async (request) => {
      const { status, q, category } = request.query as Record<string, string>;
      const query = q?.trim() || '';
      const rows = await prisma.portfolioFemme.findMany({
        where: {
          ...(status && status !== 'all' ? { status: status as FemmePortfolioStatus } : {}),
          ...(category ? { category: { code: category } } : {}),
        },
        orderBy: [{ status: 'asc' }, { submittedAt: 'desc' }, { updatedAt: 'desc' }],
        include: {
          owner: { select: { id: true, username: true, fullName: true, email: true } },
          category: true,
          quartier: true,
          _count: { select: { produits: true, medias: true, signalements: true } },
          consentements: {
            where: { scope: ConsentementScope.PUBLICATION, granted: true, revokedAt: null },
            orderBy: { acceptedAt: 'desc' },
            take: 1,
          },
        },
        take: 400,
      });

      const filtered = query
        ? rows.filter((row) =>
            normalizeSearchText(
              [
                row.publicName,
                JSON.stringify(row.activityNameJson),
                row.owner?.fullName,
                row.owner?.email,
                row.slug,
              ].join(' ')
            ).includes(normalizeSearchText(query))
          )
        : rows;

      return {
        items: filtered.map((row) => ({
          id: row.id,
          slug: row.slug,
          publicName: row.publicName,
          activityNameJson: row.activityNameJson,
          status: row.status,
          isFeatured: row.isFeatured,
          isDemo: row.isDemo,
          category: row.category ? { code: row.category.code, nameJson: row.category.nameJson } : null,
          quartier: row.quartier ? { code: row.quartier.code, nameJson: row.quartier.nameJson } : null,
          owner: row.owner,
          submittedAt: row.submittedAt,
          publishedAt: row.publishedAt,
          updatedAt: row.updatedAt,
          moderationNote: row.moderationNote,
          viewsCount: row.viewsCount,
          counts: row._count,
          consentActive: row.consentements.length > 0,
        })),
        total: filtered.length,
      };
    }
  );

  app.get(
    '/femmes/admin/portfolios/:id',
    { preHandler: [requirePermission(RESOURCE, 'read')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const portfolio = await prisma.portfolioFemme.findUnique({
        where: { id },
        include: {
          owner: { select: { id: true, username: true, fullName: true, email: true, phone: true } },
          category: true,
          quartier: true,
          medias: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
          produits: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
          blocs: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
          consentements: { orderBy: { acceptedAt: 'desc' } },
          signalements: { orderBy: { createdAt: 'desc' }, include: { handledBy: { select: { fullName: true } } } },
        },
      });
      if (!portfolio) return reply.status(404).send({ error: 'Portfolio introuvable.' });
      return { portfolio: serializePortfolio(portfolio, true) };
    }
  );

  app.patch(
    '/femmes/admin/portfolios/:id/moderate',
    { preHandler: [requirePermission(RESOURCE, 'moderate')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = FemmeModerateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Action de modération invalide.', details: parsed.error.flatten() });
      }
      const existing = await prisma.portfolioFemme.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Portfolio introuvable.' });

      const { action, reason, isFeatured } = parsed.data;
      const cleanReason = cleanText(reason, 1000);
      let nextStatus = existing.status;
      let publishedAt = existing.publishedAt;

      if (action === 'VALIDATE') {
        if (existing.status !== FemmePortfolioStatus.SUBMITTED) {
          return reply.status(400).send({ error: 'Seule une page soumise peut être validée.' });
        }
        nextStatus = FemmePortfolioStatus.VALIDATED;
      } else if (action === 'PUBLISH') {
        if (existing.status !== FemmePortfolioStatus.VALIDATED) {
          return reply.status(400).send({ error: 'La page doit être validée avant publication.' });
        }
        const consent = await prisma.consentementPortfolio.findFirst({
          where: {
            portfolioId: id,
            scope: ConsentementScope.PUBLICATION,
            granted: true,
            revokedAt: null,
          },
        });
        if (!consent) {
          return reply.status(400).send({ error: 'Consentement explicite actif requis avant publication.' });
        }
        nextStatus = FemmePortfolioStatus.PUBLISHED;
        publishedAt = new Date();
      } else if (action === 'REJECT') {
        if (
          existing.status !== FemmePortfolioStatus.SUBMITTED &&
          existing.status !== FemmePortfolioStatus.VALIDATED
        ) {
          return reply.status(400).send({ error: 'Cette page ne peut pas être refusée dans son état actuel.' });
        }
        if (!cleanReason) return reply.status(400).send({ error: 'Un motif de refus est obligatoire.' });
        nextStatus = FemmePortfolioStatus.REJECTED;
      } else if (action === 'SUSPEND') {
        if (existing.status !== FemmePortfolioStatus.PUBLISHED) {
          return reply.status(400).send({ error: 'Seule une page publiée peut être suspendue.' });
        }
        if (!cleanReason) return reply.status(400).send({ error: 'Un motif de suspension est obligatoire.' });
        nextStatus = FemmePortfolioStatus.SUSPENDED;
      } else if (action === 'REPUBLISH') {
        if (
          existing.status !== FemmePortfolioStatus.SUSPENDED &&
          existing.status !== FemmePortfolioStatus.REJECTED
        ) {
          return reply.status(400).send({ error: 'Cette page ne peut pas être republiée dans son état actuel.' });
        }
        const consent = await prisma.consentementPortfolio.findFirst({
          where: {
            portfolioId: id,
            scope: ConsentementScope.PUBLICATION,
            granted: true,
            revokedAt: null,
          },
        });
        if (!consent) {
          return reply.status(400).send({ error: 'Consentement explicite actif requis avant republication.' });
        }
        nextStatus = FemmePortfolioStatus.PUBLISHED;
        publishedAt = new Date();
      } else if (action === 'FEATURE') {
        if (isFeatured === undefined) {
          return reply.status(400).send({ error: 'Le statut de mise en avant (isFeatured) est requis.' });
        }
      }

      const updated = await prisma.portfolioFemme.update({
        where: { id },
        data: {
          status: nextStatus,
          publishedAt,
          ...(isFeatured !== undefined ? { isFeatured } : {}),
          ...(action === 'VALIDATE' || action === 'PUBLISH' || action === 'REJECT'
            ? { reviewedAt: new Date(), reviewedById: request.user.sub }
            : {}),
          moderationNote:
            action === 'REJECT' || action === 'SUSPEND'
              ? cleanReason
              : action === 'PUBLISH' || action === 'REPUBLISH' || action === 'VALIDATE'
                ? null
                : existing.moderationNote,
        },
      });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: `MODERATE_FEMME_PORTFOLIO_${action}`,
        entityType: 'PortfolioFemme',
        entityId: id,
        beforeJson: { status: existing.status, isFeatured: existing.isFeatured },
        afterJson: { status: updated.status, isFeatured: updated.isFeatured, reason: cleanReason },
        ipAddress: request.ip,
      });

      if (
        nextStatus === FemmePortfolioStatus.PUBLISHED ||
        nextStatus === FemmePortfolioStatus.SUSPENDED ||
        nextStatus === FemmePortfolioStatus.REJECTED ||
        isFeatured !== undefined
      ) {
        await triggerFrontendRevalidation(['femmes']);
      }

      return { portfolio: serializePortfolio(updated, true) };
    }
  );

  app.delete(
    '/femmes/admin/portfolios/:id',
    { preHandler: [requirePermission(RESOURCE, 'delete')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const existing = await prisma.portfolioFemme.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Portfolio introuvable.' });
      await prisma.portfolioFemme.delete({ where: { id } });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'ADMIN_DELETE_FEMME_PORTFOLIO',
        entityType: 'PortfolioFemme',
        entityId: id,
        beforeJson: { slug: existing.slug, status: existing.status },
        ipAddress: request.ip,
      });
      await triggerFrontendRevalidation(['femmes']);
      return { ok: true };
    }
  );

  app.post(
    '/femmes/admin/demo/cleanup',
    { preHandler: [requirePermission(RESOURCE, 'delete')] },
    async (request) => {
      const deleted = await prisma.portfolioFemme.deleteMany({ where: { isDemo: true } });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'CLEANUP_FEMME_DEMO_PORTFOLIOS',
        entityType: 'PortfolioFemme',
        entityId: 'DEMO_CLEANUP',
        afterJson: { deleted: deleted.count },
        ipAddress: request.ip,
      });
      await triggerFrontendRevalidation(['femmes']);
      return { ok: true, deleted: deleted.count };
    }
  );

  app.get(
    '/femmes/admin/signalements',
    { preHandler: [requirePermission(RESOURCE, 'read')] },
    async (request) => {
      const { status } = request.query as { status?: string };
      const items = await prisma.signalementPortfolio.findMany({
        where: status && status !== 'all' ? { status: status as SignalementStatus } : {},
        orderBy: { createdAt: 'desc' },
        include: {
          portfolio: { select: { id: true, slug: true, publicName: true, activityNameJson: true, status: true } },
          handledBy: { select: { fullName: true } },
        },
        take: 200,
      });
      return { items };
    }
  );

  app.patch(
    '/femmes/admin/signalements/:id',
    { preHandler: [requirePermission(RESOURCE, 'moderate')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = FemmeAdminReportUpdateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides.', details: parsed.error.flatten() });
      }
      const existing = await prisma.signalementPortfolio.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Signalement introuvable.' });
      const updated = await prisma.signalementPortfolio.update({
        where: { id },
        data: {
          status: parsed.data.status as SignalementStatus,
          resolutionNote: cleanText(parsed.data.resolutionNote, 1000),
          handledById: request.user.sub,
          handledAt: new Date(),
        },
      });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'HANDLE_FEMME_REPORT',
        entityType: 'SignalementPortfolio',
        entityId: id,
        beforeJson: { status: existing.status },
        afterJson: { status: updated.status },
        ipAddress: request.ip,
      });
      return { item: updated };
    }
  );

  // Catégories d'activité administrables
  app.get(
    '/femmes/admin/categories',
    { preHandler: [requirePermission(RESOURCE, 'read')] },
    async () => {
      const items = await prisma.categorieActivite.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        include: { _count: { select: { portfolios: true } } },
      });
      return {
        items: items.map((item) => ({ ...item, portfolioCount: item._count.portfolios })),
      };
    }
  );

  app.post(
    '/femmes/admin/categories',
    { preHandler: [requirePermission(RESOURCE, 'create')] },
    async (request, reply) => {
      const parsed = FemmeCategoryCreateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides.', details: parsed.error.flatten() });
      }
      const data = parsed.data;
      const nameJson = cleanLocalized(data.nameJson, 200);
      if (!nameJson) return reply.status(400).send({ error: 'Le nom de la catégorie est obligatoire.' });
      try {
        const created = await prisma.categorieActivite.create({
          data: {
            code: data.code,
            nameJson,
            descriptionJson: cleanOptionalLocalized(data.descriptionJson, 1000) ?? Prisma.JsonNull,
            icon: cleanText(data.icon, 60),
            isActive: data.isActive,
            sortOrder: data.sortOrder,
            source: 'ADMIN_CMS',
          },
        });
        await writeAuditLog({
          actorId: request.user.sub,
          actorRole: request.user.role,
          action: 'CREATE_FEMME_CATEGORY',
          entityType: 'CategorieActivite',
          entityId: created.id,
          afterJson: { code: created.code },
          ipAddress: request.ip,
        });
        await triggerFrontendRevalidation(['femmes']);
        return reply.status(201).send({ item: created });
      } catch (error: any) {
        if (error?.code === 'P2002') return reply.status(409).send({ error: 'Ce code de catégorie existe déjà.' });
        throw error;
      }
    }
  );

  app.patch(
    '/femmes/admin/categories/:id',
    { preHandler: [requirePermission(RESOURCE, 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const existing = await prisma.categorieActivite.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Catégorie introuvable.' });
      const parsed = FemmeCategoryUpdateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Données invalides.', details: parsed.error.flatten() });
      }
      const data = parsed.data;
      const updated = await prisma.categorieActivite.update({
        where: { id },
        data: {
          ...(data.code !== undefined ? { code: data.code } : {}),
          ...(data.nameJson
            ? {
                nameJson:
                  cleanLocalized(data.nameJson, 200) ??
                  (existing.nameJson as Prisma.InputJsonValue),
              }
            : {}),
          ...(data.descriptionJson !== undefined
            ? { descriptionJson: cleanOptionalLocalized(data.descriptionJson, 1000) ?? Prisma.JsonNull }
            : {}),
          ...(data.icon !== undefined ? { icon: cleanText(data.icon, 60) } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        },
      });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_FEMME_CATEGORY',
        entityType: 'CategorieActivite',
        entityId: id,
        beforeJson: { code: existing.code },
        afterJson: { code: updated.code },
        ipAddress: request.ip,
      });
      await triggerFrontendRevalidation(['femmes']);
      return { item: updated };
    }
  );

  app.delete(
    '/femmes/admin/categories/:id',
    { preHandler: [requirePermission(RESOURCE, 'update')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const existing = await prisma.categorieActivite.findUnique({
        where: { id },
        include: { _count: { select: { portfolios: true } } },
      });
      if (!existing) return reply.status(404).send({ error: 'Catégorie introuvable.' });
      if (existing._count.portfolios > 0) {
        return reply.status(409).send({
          error: 'Cette catégorie est utilisée par des portfolios. Désactivez-la au lieu de la supprimer.',
        });
      }
      await prisma.categorieActivite.delete({ where: { id } });
      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'DELETE_FEMME_CATEGORY',
        entityType: 'CategorieActivite',
        entityId: id,
        beforeJson: { code: existing.code },
        ipAddress: request.ip,
      });
      await triggerFrontendRevalidation(['femmes']);
      return { ok: true };
    }
  );

  app.get(
    '/femmes/admin/export',
    { preHandler: [requirePermission(RESOURCE, 'read')] },
    async (request, reply) => {
      const rows = await prisma.portfolioFemme.findMany({
        orderBy: { createdAt: 'desc' },
        include: { category: true, quartier: true, owner: { select: { fullName: true, email: true } } },
      });
      const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
      const header = [
        'id',
        'slug',
        'nom_public',
        'activite_fr',
        'statut',
        'categorie',
        'quartier',
        'zone',
        'telephone',
        'whatsapp',
        'email',
        'facebook',
        'instagram',
        'site_web',
        'vues',
        'demo',
        'cree_le',
        'publie_le',
      ];
      const lines = rows.map((row) =>
        [
          row.id,
          row.slug,
          row.publicName,
          (row.activityNameJson as any)?.fr || (row.activityNameJson as any)?.ar || '',
          row.status,
          row.category?.code ?? '',
          row.quartier?.code ?? '',
          row.zoneLabel ?? '',
          row.contactPhone ?? '',
          row.contactWhatsapp ?? '',
          row.contactEmail ?? '',
          row.contactFacebook ?? '',
          row.contactInstagram ?? '',
          row.contactWebsite ?? '',
          row.viewsCount,
          row.isDemo ? 'OUI' : 'NON',
          row.createdAt.toISOString(),
          row.publishedAt?.toISOString() ?? '',
        ]
          .map(escape)
          .join(',')
      );

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'EXPORT_FEMME_PORTFOLIOS',
        entityType: 'PortfolioFemme',
        entityId: 'EXPORT',
        afterJson: { count: rows.length },
        ipAddress: request.ip,
      });

      const csv = `\uFEFF${header.join(',')}\n${lines.join('\n')}`;
      reply
        .header('Content-Type', 'text/csv; charset=utf-8')
        .header(
          'Content-Disposition',
          `attachment; filename="portfolios-femmes-${new Date().toISOString().slice(0, 10)}.csv"`
        )
        .send(csv);
    }
  );
}
