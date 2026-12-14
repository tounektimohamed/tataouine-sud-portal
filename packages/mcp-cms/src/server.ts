import http from 'node:http';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import {
  createArticleDraftTool,
  getDocumentCategoriesResource,
  getDocumentTextTool,
  getPageTool,
  getPublicSettingsResource,
  listDocumentsTool,
  listPagesTool,
  listPendingComplaintsTool,
  saveComplaintTriageTool,
  saveDocumentMetadataTool,
  searchPortalTool,
  upsertPageDraftTool,
} from './cms-service.js';
import { verifyMcpToken } from './auth-guard.js';

const LocalizedSchema = z.object({
  ar: z.string(),
  fr: z.string(),
  en: z.string(),
});

export function createCmsMcpServer(): McpServer {
  const server = new McpServer({
    name: 'tataouine-cms-mcp',
    version: '1.0.0',
  });

  // Resources
  server.resource('settings-public', 'cms://settings/public', async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: 'application/json',
        text: JSON.stringify(await getPublicSettingsResource(), null, 2),
      },
    ],
  }));

  server.resource('document-categories', 'cms://documents/categories', async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: 'application/json',
        text: JSON.stringify(await getDocumentCategoriesResource(), null, 2),
      },
    ],
  }));

  // Tools
  server.tool(
    'cms_list_pages',
    'Lister les pages du CMS (sans données personnelles)',
    {
      status: z.enum(['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED']).optional(),
      templateKey: z.string().optional(),
    },
    async (args) => ({
      content: [{ type: 'text', text: JSON.stringify(await listPagesTool(args), null, 2) }],
    })
  );

  server.tool(
    'cms_get_page',
    'Récupérer une page CMS et ses blocs ordonnés par slug',
    { slug: z.string() },
    async ({ slug }) => ({
      content: [{ type: 'text', text: JSON.stringify(await getPageTool(slug), null, 2) }],
    })
  );

  server.tool(
    'cms_upsert_page_draft',
    'Créer ou mettre à jour une page CMS en brouillon (DRAFT uniquement)',
    {
      slug: z.string(),
      templateKey: z.string(),
      titleJson: LocalizedSchema,
      blocks: z
        .array(
          z.object({
            type: z.string(),
            sectionKey: z.string(),
            contentJson: z.record(z.any()),
            sortOrder: z.number().int().optional(),
          })
        )
        .optional(),
    },
    async (args) => ({
      content: [{ type: 'text', text: JSON.stringify(await upsertPageDraftTool(args), null, 2) }],
    })
  );

  server.tool(
    'cms_create_article_draft',
    'Créer ou mettre à jour une actualité municipale en brouillon (DRAFT)',
    {
      slug: z.string(),
      category: z.string(),
      titleJson: LocalizedSchema,
      excerptJson: LocalizedSchema,
      bodyJson: LocalizedSchema,
    },
    async (args) => ({
      content: [{ type: 'text', text: JSON.stringify(await createArticleDraftTool(args), null, 2) }],
    })
  );

  server.tool(
    'cms_list_documents',
    'Lister les documents PDF du CMS',
    {
      categoryCode: z.string().optional(),
      fiscalYear: z.number().int().optional(),
      aiExtracted: z.boolean().optional(),
    },
    async (args) => ({
      content: [{ type: 'text', text: JSON.stringify(await listDocumentsTool(args), null, 2) }],
    })
  );

  server.tool(
    'cms_get_document_text',
    "Extraire le texte brut d'un document PDF officiel pour analyse IA",
    {
      documentId: z.string(),
      maxChars: z.number().int().max(30000).optional(),
    },
    async ({ documentId, maxChars }) => ({
      content: [{ type: 'text', text: JSON.stringify(await getDocumentTextTool(documentId, maxChars), null, 2) }],
    })
  );

  server.tool(
    'cms_save_document_metadata',
    'Enregistrer le résumé trilingue et les mots-clés extraits par IA sur un document PDF',
    {
      documentId: z.string(),
      summaryJson: LocalizedSchema,
      keywordsJson: z.object({
        ar: z.array(z.string()),
        fr: z.array(z.string()),
        en: z.array(z.string()),
      }),
    },
    async (args) => ({
      content: [{ type: 'text', text: JSON.stringify(await saveDocumentMetadataTool(args), null, 2) }],
    })
  );

  server.tool(
    'cms_list_pending_complaints',
    'Lister les plaintes citoyennes en attente de triage (PII masquées)',
    { limit: z.number().int().max(50).optional() },
    async ({ limit }) => ({
      content: [{ type: 'text', text: JSON.stringify(await listPendingComplaintsTool(limit), null, 2) }],
    })
  );

  server.tool(
    'cms_save_complaint_triage',
    'Enregistrer la classification, priorité, résumé et brouillon de réponse IA sur une plainte',
    {
      requestId: z.string(),
      aiCategory: z.string(),
      aiPriority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
      aiSummary: z.string(),
      aiDraftReplyJson: LocalizedSchema,
    },
    async (args) => ({
      content: [{ type: 'text', text: JSON.stringify(await saveComplaintTriageTool(args), null, 2) }],
    })
  );

  server.tool(
    'cms_search_portal',
    'Rechercher dans les pages, actualités et documents publiés du portail',
    { query: z.string(), limit: z.number().int().max(30).optional() },
    async ({ query, limit }) => ({
      content: [{ type: 'text', text: JSON.stringify(await searchPortalTool(query, limit), null, 2) }],
    })
  );

  return server;
}

async function run() {
  const modeArg = process.argv.find((a) => a.startsWith('--transport=')) || '--transport=stdio';
  const mode = modeArg.split('=')[1];

  if (mode === 'http') {
    const port = Number(process.env.MCP_HTTP_PORT || 4100);
    const httpServer = http.createServer(async (req, res) => {
      if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', service: 'tataouine-cms-mcp' }));
        return;
      }
      if (req.url !== '/mcp') {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      if (!verifyMcpToken(req.headers['x-mcp-token'])) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Unauthorized MCP Token' }));
        return;
      }
      const server = createCmsMcpServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      await server.connect(transport);
      await transport.handleRequest(req, res);
    });
    httpServer.listen(port, () => {
      console.log(`[mcp-cms] Serveur MCP HTTP en écoute sur http://0.0.0.0:${port}/mcp`);
    });
  } else {
    const server = createCmsMcpServer();
    const transport = new StdioServerTransport();
    await server.connect(transport);
  }
}

const isEntry = process.argv[1] && (process.argv[1].endsWith('server.js') || process.argv[1].endsWith('server.ts'));
if (isEntry) {
  run().catch((err) => {
    console.error('[mcp-cms] Erreur fatale:', err);
    process.exit(1);
  });
}

export * from './cms-service.js';
export * from './auth-guard.js';
