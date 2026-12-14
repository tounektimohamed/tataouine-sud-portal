import type { FastifyInstance } from 'fastify';
import { prisma, PublishStatus, PortfolioStatus } from '@tataouine/db';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { SERVICE_CATALOG } from './catalog.js';
import { buildExcerpt, normalizeSearchText, scoreSearchMatch, tokenize } from './normalize.js';

const EMPTY_RESULTS = {
  services: [] as any[],
  pages: [] as any[],
  news: [] as any[],
  documents: [] as any[],
  faq: [] as any[],
  agenda: [] as any[],
  portfolios: [] as any[],
  femmes: [] as any[],
};

function resolveLocale(raw: unknown): LocaleCode {
  return raw === 'ar' || raw === 'en' || raw === 'fr' ? raw : 'fr';
}

function localizedSearchFields(value: unknown, weights: Partial<Record<LocaleCode, number>> = {}) {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return (['fr', 'ar', 'en'] as LocaleCode[])
    .map((locale) => ({
      text: typeof obj[locale] === 'string' ? (obj[locale] as string) : '',
      weight: weights[locale] ?? 1,
    }))
    .filter((field) => field.text.trim().length > 0);
}

function jsonText(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

function flattenLocalized(value: unknown): string {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return ['fr', 'ar', 'en']
    .map((locale) => (typeof obj[locale] === 'string' ? (obj[locale] as string) : ''))
    .filter(Boolean)
    .join(' ');
}

async function performSearch(rawQuery: string, locale: LocaleCode) {
  const query = rawQuery.trim();
  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery.length < 2) {
    return {
      query,
      normalizedQuery,
      total: 0,
      results: { ...EMPTY_RESULTS },
      suggestions: [],
    };
  }

  const [pages, news, documents, agenda, portfolios, femmes, faqItems] = await Promise.all([
    prisma.page.findMany({
      where: { status: PublishStatus.PUBLISHED },
      include: { blocks: true },
    }),
    prisma.newsArticle.findMany({
      where: { status: PublishStatus.PUBLISHED, isActive: true },
    }),
    prisma.document.findMany({
      where: { status: PublishStatus.PUBLISHED, isActive: true },
      include: { category: true },
    }),
    prisma.agendaEvent.findMany({
      where: { status: PublishStatus.PUBLISHED, isActive: true },
    }),
    prisma.artisanPortfolio.findMany({
      where: { status: PortfolioStatus.PUBLISHED },
      include: { products: true },
    }),
    prisma.portfolioFemme.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        category: true,
        quartier: true,
        produits: { where: { isActive: true }, take: 8 },
      },
    }),
    prisma.faqItem.findMany({
      where: { status: PublishStatus.PUBLISHED, isActive: true },
      include: { category: true },
    }),
  ]);

  const scored = <T,>(items: T[], getScore: (item: T) => number): Array<{ item: T; score: number }> =>
    items
      .map((item) => ({ item, score: getScore(item) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);

  const services = scored(SERVICE_CATALOG, (service) => {
    const languageBoost: Partial<Record<LocaleCode, number>> = {
      [locale]: 1.4,
    };
    return (
      scoreSearchMatch(query, [
        ...localizedSearchFields(service.title, languageBoost).map((field) => ({
          text: field.text,
          weight: 5 * field.weight,
        })),
        ...localizedSearchFields(service.description, languageBoost).map((field) => ({
          text: field.text,
          weight: 2 * field.weight,
        })),
        ...localizedSearchFields(service.keywords).map((field) => ({
          text: field.text,
          weight: 3,
        })),
        { text: service.href.replace(/[-/]/g, ' '), weight: 1.2 },
      ]) + (normalizeSearchText(service.title[locale]).includes(normalizedQuery) ? 12 : 0)
    );
  })
    .slice(0, 8)
    .map(({ item: service }) => ({
      id: service.id,
      type: 'service',
      title: service.title[locale],
      subtitle: service.description[locale],
      href: service.href,
      icon: service.icon,
    }));

  const matchedPages = scored(pages, (page) =>
    scoreSearchMatch(query, [
      ...localizedSearchFields(page.titleJson, { [locale]: 1.5 }).map((field) => ({
        text: field.text,
        weight: 5 * field.weight,
      })),
      { text: page.slug.replace(/[-/]/g, ' '), weight: 3 },
      { text: jsonText(page.blocks.map((block) => block.contentJson)), weight: 1 },
    ])
  )
    .slice(0, 10)
    .map(({ item: page }) => ({
      id: page.id,
      type: 'page',
      slug: page.slug,
      title: pickLocalized(page.titleJson, locale),
      titleJson: page.titleJson,
      href: page.slug === 'home' ? '/' : `/${page.slug}`,
    }));

  const matchedNews = scored(news, (article) =>
    scoreSearchMatch(query, [
      ...localizedSearchFields(article.titleJson, { [locale]: 1.5 }).map((field) => ({
        text: field.text,
        weight: 5 * field.weight,
      })),
      ...localizedSearchFields(article.excerptJson).map((field) => ({
        text: field.text,
        weight: 2,
      })),
      ...localizedSearchFields(article.bodyJson).map((field) => ({
        text: field.text,
        weight: 1,
      })),
      { text: article.category.replace(/_/g, ' '), weight: 1.5 },
    ])
  )
    .slice(0, 10)
    .map(({ item: article }) => ({
      id: article.id,
      type: 'news',
      slug: article.slug,
      title: pickLocalized(article.titleJson, locale),
      excerpt: buildExcerpt(pickLocalized(article.excerptJson, locale)),
      publishedAt: article.publishedAt,
      href: `/news/${article.slug}`,
    }));

  const matchedDocuments = scored(documents, (document) =>
    scoreSearchMatch(query, [
      ...localizedSearchFields(document.titleJson, { [locale]: 1.5 }).map((field) => ({
        text: field.text,
        weight: 5 * field.weight,
      })),
      ...localizedSearchFields(document.summaryJson).map((field) => ({
        text: field.text,
        weight: 2,
      })),
      ...localizedSearchFields(document.keywordsJson).map((field) => ({
        text: field.text,
        weight: 3,
      })),
      { text: `${document.referenceCode ?? ''} ${document.fiscalYear}`, weight: 4 },
      ...localizedSearchFields(document.category.nameJson).map((field) => ({
        text: field.text,
        weight: 2,
      })),
    ])
  )
    .slice(0, 10)
    .map(({ item: document }) => ({
      id: document.id,
      type: 'document',
      referenceCode: document.referenceCode,
      fiscalYear: document.fiscalYear,
      title: pickLocalized(document.titleJson, locale),
      category: pickLocalized(document.category.nameJson, locale),
      summary: buildExcerpt(pickLocalized(document.summaryJson, locale)),
      href: `/api/v1/documents/${document.id}/download`,
      downloadUrl: `/api/v1/documents/${document.id}/download`,
      mimeType: 'application/pdf',
    }));

  const matchedFaq = scored(faqItems, (item) =>
    scoreSearchMatch(query, [
      ...localizedSearchFields(item.questionJson, { [locale]: 1.5 }).map((field) => ({
        text: field.text,
        weight: 6 * field.weight,
      })),
      ...localizedSearchFields(item.answerJson).map((field) => ({
        text: field.text,
        weight: 1.5,
      })),
      ...localizedSearchFields(item.keywordsJson).map((field) => ({
        text: field.text,
        weight: 3,
      })),
      ...localizedSearchFields(item.category.nameJson).map((field) => ({
        text: field.text,
        weight: 2,
      })),
    ])
  )
    .slice(0, 8)
    .map(({ item }) => ({
      id: item.id,
      type: 'faq',
      slug: item.slug,
      question: pickLocalized(item.questionJson, locale),
      title: pickLocalized(item.questionJson, locale),
      answer: buildExcerpt(pickLocalized(item.answerJson, locale), 210),
      category: pickLocalized(item.category.nameJson, locale),
      validationStatus: item.validationStatus,
      href: `/faq#faq-${item.slug}`,
    }));

  const matchedAgenda = scored(agenda, (event) =>
    scoreSearchMatch(query, [
      ...localizedSearchFields(event.titleJson, { [locale]: 1.5 }).map((field) => ({
        text: field.text,
        weight: 4,
      })),
      ...localizedSearchFields(event.descJson).map((field) => ({
        text: field.text,
        weight: 1,
      })),
      ...localizedSearchFields(event.locationJson).map((field) => ({
        text: field.text,
        weight: 2,
      })),
    ])
  )
    .slice(0, 5)
    .map(({ item: event }) => ({
      id: event.id,
      type: 'agenda',
      slug: event.slug,
      title: pickLocalized(event.titleJson, locale),
      startDate: event.startDate,
      href: '/agenda',
    }));

  const matchedPortfolios = scored(portfolios, (portfolio) =>
    scoreSearchMatch(query, [
      ...localizedSearchFields(portfolio.brandNameJson, { [locale]: 1.5 }).map((field) => ({
        text: field.text,
        weight: 4,
      })),
      ...localizedSearchFields(portfolio.bioJson).map((field) => ({
        text: field.text,
        weight: 1,
      })),
      { text: portfolio.ownerName, weight: 3 },
      { text: portfolio.craftCategory.replace(/_/g, ' '), weight: 2 },
      { text: jsonText(portfolio.products.map((product) => product.titleJson)), weight: 1 },
    ])
  )
    .slice(0, 8)
    .map(({ item: portfolio }) => ({
      id: portfolio.id,
      type: 'portfolio',
      slug: portfolio.slug,
      title: pickLocalized(portfolio.brandNameJson, locale),
      ownerName: portfolio.ownerName,
      craftCategory: portfolio.craftCategory,
      href: `/artisanat/${portfolio.slug}`,
    }));

  const matchedFemmes = scored(femmes, (portfolio) =>
    scoreSearchMatch(query, [
      { text: portfolio.publicName, weight: 5 },
      ...localizedSearchFields(portfolio.activityNameJson, { [locale]: 1.5 }).map((field) => ({
        text: field.text,
        weight: 4 * field.weight,
      })),
      ...localizedSearchFields(portfolio.bioJson).map((field) => ({
        text: field.text,
        weight: 1.5,
      })),
      ...localizedSearchFields(portfolio.savoirFaireJson).map((field) => ({
        text: field.text,
        weight: 1.5,
      })),
      ...localizedSearchFields(portfolio.category?.nameJson).map((field) => ({
        text: field.text,
        weight: 2.5,
      })),
      { text: portfolio.category?.code.replace(/_/g, ' ') ?? '', weight: 2 },
      ...localizedSearchFields(portfolio.quartier?.nameJson).map((field) => ({
        text: field.text,
        weight: 1.5,
      })),
      { text: portfolio.zoneLabel ?? '', weight: 1 },
      { text: jsonText(portfolio.produits.map((product) => product.nameJson)), weight: 1.5 },
    ])
  )
    .slice(0, 8)
    .map(({ item: portfolio }) => ({
      id: portfolio.id,
      type: 'femme',
      slug: portfolio.slug,
      title: portfolio.publicName,
      activityName: pickLocalized(portfolio.activityNameJson, locale),
      category: pickLocalized(portfolio.category?.nameJson, locale),
      quartier: pickLocalized(portfolio.quartier?.nameJson, locale),
      isDemo: portfolio.isDemo,
      href: `/femmes/${portfolio.slug}`,
    }));

  const results = {
    services,
    pages: matchedPages,
    news: matchedNews,
    documents: matchedDocuments,
    faq: matchedFaq,
    agenda: matchedAgenda,
    portfolios: matchedPortfolios,
    femmes: matchedFemmes,
  };

  const suggestions = [
    ...services.map((item) => ({ ...item, group: 'services' })),
    ...matchedFaq.slice(0, 3).map((item) => ({ ...item, group: 'faq' })),
    ...matchedNews.slice(0, 3).map((item) => ({ ...item, group: 'news' })),
    ...matchedDocuments.slice(0, 2).map((item) => ({ ...item, group: 'documents' })),
    ...matchedFemmes.slice(0, 2).map((item) => ({ ...item, group: 'femmes' })),
  ]
    .sort((a, b) => {
      const order = { services: 0, femmes: 1, faq: 2, news: 3, documents: 4 } as Record<string, number>;
      return (order[a.group] ?? 9) - (order[b.group] ?? 9);
    })
    .slice(0, 8)
    .map((item: any) => ({
      id: item.id,
      type: item.type,
      group: item.group,
      title: item.title,
      subtitle:
        item.group === 'documents'
          ? `${item.category} · ${item.fiscalYear}`
          : item.group === 'femmes'
            ? [item.category, item.quartier].filter(Boolean).join(' · ')
            : item.group === 'faq'
              ? item.category
              : item.subtitle || item.excerpt || '',
      href: item.href,
    }));

  return {
    query,
    normalizedQuery,
    total:
      results.services.length +
      results.pages.length +
      results.news.length +
      results.documents.length +
      results.faq.length +
      results.agenda.length +
      results.portfolios.length +
      results.femmes.length,
    tokens: tokenize(query),
    results,
    suggestions,
  };
}

export async function searchRoutes(app: FastifyInstance) {
  app.get('/search', async (request) => {
    const { q = '', locale = 'fr' } = request.query as { q?: string; locale?: string };
    return performSearch(q, resolveLocale(locale));
  });

  app.get('/search/suggest', async (request) => {
    const { q = '', locale = 'fr' } = request.query as { q?: string; locale?: string };
    const payload = await performSearch(q, resolveLocale(locale));
    return {
      query: payload.query,
      normalizedQuery: payload.normalizedQuery,
      suggestions: payload.suggestions,
    };
  });
}
