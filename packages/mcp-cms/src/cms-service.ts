import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma, PublishStatus, RequestType, PriorityLevel } from '@tataouine/db';
import { logMcpAudit, redactCitizenPii } from './auth-guard.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');

export async function getPublicSettingsResource() {
  const settings = await prisma.siteSetting.findMany();
  return settings.reduce<Record<string, unknown>>((acc, s) => {
    acc[s.key] = s.valueJson;
    return acc;
  }, {});
}

export async function getDocumentCategoriesResource() {
  return prisma.documentCategory.findMany({ orderBy: { sortOrder: 'asc' } });
}

export async function listPagesTool(params: { status?: PublishStatus; templateKey?: string }) {
  return prisma.page.findMany({
    where: {
      ...(params.status ? { status: params.status } : {}),
      ...(params.templateKey ? { templateKey: params.templateKey } : {}),
    },
    select: {
      id: true,
      slug: true,
      templateKey: true,
      titleJson: true,
      status: true,
      updatedAt: true,
    },
    orderBy: { slug: 'asc' },
  });
}

export async function getPageTool(slug: string) {
  return prisma.page.findUnique({
    where: { slug },
    include: { blocks: { orderBy: { sortOrder: 'asc' } } },
  });
}

export async function upsertPageDraftTool(params: {
  slug: string;
  templateKey: string;
  titleJson: { ar: string; fr: string; en: string };
  blocks?: Array<{
    type: any;
    sectionKey: string;
    contentJson: any;
    sortOrder?: number;
  }>;
}) {
  const admin = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  if (!admin) throw new Error('Aucun utilisateur SUPER_ADMIN trouvé pour rattacher le brouillon.');

  const existing = await prisma.page.findUnique({ where: { slug: params.slug } });
  const page = await prisma.page.upsert({
    where: { slug: params.slug },
    update: {
      titleJson: params.titleJson,
      templateKey: params.templateKey,
      status: PublishStatus.DRAFT, // Garde-fou MCP : jamais de publication automatique
    },
    create: {
      slug: params.slug,
      templateKey: params.templateKey,
      titleJson: params.titleJson,
      status: PublishStatus.DRAFT,
      authorId: admin.id,
    },
  });

  if (params.blocks && params.blocks.length > 0) {
    await prisma.pageBlock.deleteMany({ where: { pageId: page.id } });
    for (let i = 0; i < params.blocks.length; i++) {
      const b = params.blocks[i];
      await prisma.pageBlock.create({
        data: {
          pageId: page.id,
          type: b.type,
          sectionKey: b.sectionKey,
          contentJson: b.contentJson,
          sortOrder: b.sortOrder ?? i + 1,
        },
      });
    }
  }

  await logMcpAudit({
    action: existing ? 'MCP_UPDATE_PAGE_DRAFT' : 'MCP_CREATE_PAGE_DRAFT',
    entityType: 'Page',
    entityId: page.id,
    beforeJson: existing,
    afterJson: page,
  });

  return getPageTool(page.slug);
}

export async function createArticleDraftTool(params: {
  slug: string;
  category: string;
  titleJson: { ar: string; fr: string; en: string };
  excerptJson: { ar: string; fr: string; en: string };
  bodyJson: { ar: string; fr: string; en: string };
}) {
  const editor =
    (await prisma.user.findFirst({ where: { role: 'MUNICIPAL_EDITOR' } })) ||
    (await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } }));
  if (!editor) throw new Error('Aucun auteur disponible.');

  const article = await prisma.newsArticle.upsert({
    where: { slug: params.slug },
    update: {
      category: params.category,
      titleJson: params.titleJson,
      excerptJson: params.excerptJson,
      bodyJson: params.bodyJson,
      status: PublishStatus.DRAFT,
      aiGenerated: true,
    },
    create: {
      slug: params.slug,
      category: params.category,
      titleJson: params.titleJson,
      excerptJson: params.excerptJson,
      bodyJson: params.bodyJson,
      status: PublishStatus.DRAFT,
      aiGenerated: true,
      authorId: editor.id,
    },
  });

  await logMcpAudit({
    action: 'MCP_UPSERT_ARTICLE_DRAFT',
    entityType: 'NewsArticle',
    entityId: article.id,
    afterJson: { slug: article.slug, status: article.status },
  });

  return article;
}

export async function listDocumentsTool(params: {
  categoryCode?: string;
  fiscalYear?: number;
  aiExtracted?: boolean;
}) {
  return prisma.document.findMany({
    where: {
      ...(params.categoryCode ? { category: { code: params.categoryCode } } : {}),
      ...(params.fiscalYear ? { fiscalYear: params.fiscalYear } : {}),
      ...(typeof params.aiExtracted === 'boolean' ? { aiExtracted: params.aiExtracted } : {}),
    },
    include: { category: true, media: true },
    orderBy: { publishedDate: 'desc' },
  });
}

export async function getDocumentTextTool(documentId: string, maxChars = 12000) {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    include: { media: true, category: true },
  });
  if (!doc) throw new Error('Document introuvable');

  const storageBase = process.env.STORAGE_LOCAL_DIR || path.join(repoRoot, 'storage');
  const fullPath = path.resolve(storageBase, doc.media.storagePath);
  if (!fs.existsSync(fullPath)) {
    return { documentId: doc.id, titleJson: doc.titleJson, text: '', ocrRequired: true };
  }

  const buffer = fs.readFileSync(fullPath);
  let extractedText = '';
  try {
    const pdfParseModule = await import('pdf-parse');
    const pdfParse = (pdfParseModule as any).default || pdfParseModule;
    const parsed = await pdfParse(buffer);
    extractedText = (parsed?.text || '').trim();
  } catch {
    extractedText = buffer.toString('utf-8').replace(/[^\x20-\x7E\n]/g, ' ').trim();
  }

  return {
    documentId: doc.id,
    referenceCode: doc.referenceCode,
    categoryCode: doc.category.code,
    fiscalYear: doc.fiscalYear,
    titleJson: doc.titleJson,
    text: extractedText.slice(0, maxChars),
    ocrRequired: extractedText.length < 20,
  };
}

export async function saveDocumentMetadataTool(params: {
  documentId: string;
  summaryJson: { ar: string; fr: string; en: string };
  keywordsJson: { ar: string[]; fr: string[]; en: string[] };
}) {
  const updated = await prisma.document.update({
    where: { id: params.documentId },
    data: {
      summaryJson: params.summaryJson,
      keywordsJson: params.keywordsJson,
      aiExtracted: true,
    },
  });

  await logMcpAudit({
    action: 'MCP_SAVE_DOCUMENT_METADATA',
    entityType: 'Document',
    entityId: updated.id,
    afterJson: { aiExtracted: true, summaryJson: params.summaryJson },
  });

  return updated;
}

export async function listPendingComplaintsTool(limit = 20) {
  const rows = await prisma.citizenRequest.findMany({
    where: {
      type: RequestType.COMPLAINT,
      status: { in: ['SUBMITTED', 'UNDER_REVIEW'] },
    },
    take: limit,
    orderBy: { createdAt: 'desc' },
  });
  return rows.map((r) => redactCitizenPii(r));
}

export async function saveComplaintTriageTool(params: {
  requestId: string;
  aiCategory: string;
  aiPriority: PriorityLevel;
  aiSummary: string;
  aiDraftReplyJson: { ar: string; fr: string; en: string };
}) {
  const updated = await prisma.citizenRequest.update({
    where: { id: params.requestId },
    data: {
      aiCategory: params.aiCategory,
      aiPriority: params.aiPriority,
      aiSummary: params.aiSummary,
      aiDraftReplyJson: params.aiDraftReplyJson,
    },
  });

  await logMcpAudit({
    action: 'MCP_SAVE_COMPLAINT_TRIAGE',
    entityType: 'CitizenRequest',
    entityId: updated.id,
    afterJson: {
      aiCategory: params.aiCategory,
      aiPriority: params.aiPriority,
      aiSummary: params.aiSummary,
    },
  });

  return redactCitizenPii(updated);
}

export async function searchPortalTool(query: string, limit = 10) {
  const q = query.trim().toLowerCase();
  const [pages, articles, documents] = await Promise.all([
    prisma.page.findMany({ where: { status: PublishStatus.PUBLISHED }, take: 50 }),
    prisma.newsArticle.findMany({ where: { status: PublishStatus.PUBLISHED }, take: 50 }),
    prisma.document.findMany({ where: { status: PublishStatus.PUBLISHED }, include: { category: true }, take: 50 }),
  ]);

  const matchJson = (obj: unknown) => JSON.stringify(obj || {}).toLowerCase().includes(q);
  return {
    pages: pages.filter((p) => matchJson(p.titleJson) || p.slug.toLowerCase().includes(q)).slice(0, limit),
    articles: articles.filter((a) => matchJson(a.titleJson) || matchJson(a.excerptJson)).slice(0, limit),
    documents: documents.filter((d) => matchJson(d.titleJson) || matchJson(d.summaryJson)).slice(0, limit),
  };
}
