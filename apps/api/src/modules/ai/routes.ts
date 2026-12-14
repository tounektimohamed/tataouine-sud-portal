import type { FastifyInstance } from 'fastify';
import { prisma, PriorityLevel } from '@tataouine/db';
import {
  createArticleDraftTool,
  getDocumentTextTool,
  saveComplaintTriageTool,
  saveDocumentMetadataTool,
} from '@tataouine/mcp-cms';
import { z } from 'zod';
import { requirePermission } from '../../plugins/auth.js';

async function callLlmJson<T>(systemPrompt: string, userPrompt: string, fallback: () => T): Promise<{ provider: string; result: T }> {
  const provider = process.env.AI_PROVIDER || 'fallback';
  const apiKey = process.env.AI_API_KEY || '';

  if (provider === 'gemini' && apiKey) {
    const model = process.env.AI_MODEL || 'gemini-2.5-flash';
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (resp.ok) {
      const json: any = await resp.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return { provider: 'gemini', result: JSON.parse(text) as T };
    }
  }

  if ((provider === 'openai' || provider === 'ollama') && (apiKey || process.env.AI_BASE_URL)) {
    const baseUrl = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
    const model = process.env.AI_MODEL || 'gpt-4o-mini';
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (resp.ok) {
      const json: any = await resp.json();
      const text = json?.choices?.[0]?.message?.content;
      if (text) return { provider, result: JSON.parse(text) as T };
    }
  }

  return { provider: 'fallback_deterministic', result: fallback() };
}

function classifyComplaintDeterministic(description: string, subject: string) {
  const txt = `${subject} ${description}`.toLowerCase();
  if (/lumière|lampadaire|éclairage|électri|إنارة|كهرباء/.test(txt)) {
    return { category: 'ECLAIRAGE_PUBLIC', priority: PriorityLevel.HIGH };
  }
  if (/route|nid de poule|chaussée|voirie|طريق|طرقات/.test(txt)) {
    return { category: 'VOIRIE', priority: PriorityLevel.MEDIUM };
  }
  if (/déchet|ordure|propreté|poubelle|نظافة|نفايات/.test(txt)) {
    return { category: 'PROPRETE_ENVIRONNEMENT', priority: PriorityLevel.HIGH };
  }
  if (/eau|fuite|canalisation|assainissement|ماء/.test(txt)) {
    return { category: 'EAU_ASSAINISSEMENT', priority: PriorityLevel.URGENT };
  }
  if (/permis|construction|urbanisme|بناء/.test(txt)) {
    return { category: 'URBANISME', priority: PriorityLevel.MEDIUM };
  }
  return { category: 'AUTRE', priority: PriorityLevel.MEDIUM };
}

export async function aiRoutes(app: FastifyInstance) {
  // Agent 1 : Rédacteur & Traducteur (crée un brouillon via outil MCP)
  app.post(
    '/ai/writer-translate',
    { preHandler: [requirePermission('ai_agents', 'create')] },
    async (request, reply) => {
      const schema = z.object({
        slug: z.string().min(2).optional(),
        category: z.string().default('COMMUNE'),
        sourceLocale: z.enum(['ar', 'fr', 'en']).default('fr'),
        notes: z.string().min(5),
        saveAsDraft: z.boolean().default(true),
      });
      const parsed = schema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const { slug, category, notes, saveAsDraft } = parsed.data;
      const systemPrompt =
        'Tu es l’Agent Rédacteur & Traducteur de la Commune de Tataouine Sud. Retourne un JSON { "titleJson": {"ar","fr","en"}, "excerptJson": {"ar","fr","en"}, "bodyJson": {"ar","fr","en"} }. N’invente aucune donnée locale.';

      const { provider, result } = await callLlmJson(systemPrompt, notes, () => ({
        titleJson: {
          ar: `بلاغ بلدي (مسودة): ${notes.slice(0, 60)}`,
          fr: `Communiqué municipal (Brouillon) : ${notes.slice(0, 60)}`,
          en: `Municipal notice (Draft): ${notes.slice(0, 60)}`,
        },
        excerptJson: {
          ar: 'ملخص أولي مولد آلياً للمراجعة البشرية.',
          fr: 'Résumé préliminaire généré pour relecture éditoriale.',
          en: 'Preliminary draft generated for editorial review.',
        },
        bodyJson: {
          ar: `${notes}\n\n[مسودة للمراجعة والتحقق من المعطيات]`,
          fr: `${notes}\n\n[Brouillon généré via MCP à valider avant publication]`,
          en: `${notes}\n\n[MCP-generated draft pending human validation]`,
        },
      }));

      let draftArticle = null;
      if (saveAsDraft) {
        const finalSlug = slug || `draft-ai-${Date.now()}`;
        draftArticle = await createArticleDraftTool({
          slug: finalSlug,
          category,
          titleJson: result.titleJson,
          excerptJson: result.excerptJson,
          bodyJson: result.bodyJson,
        });
      }

      return { provider, generated: result, draftArticle };
    }
  );

  // Agent 2 : Modération & Triage de plainte via MCP
  app.post(
    '/ai/triage-complaint/:id',
    { preHandler: [requirePermission('ai_agents', 'create')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const reqRecord = await prisma.citizenRequest.findUnique({ where: { id } });
      if (!reqRecord) return reply.status(404).send({ error: 'Plainte introuvable' });

      const systemPrompt =
        'Tu es l’Agent de Modération & Triage de la Commune de Tataouine Sud. Retourne un JSON { "aiCategory", "aiPriority" ("LOW"|"MEDIUM"|"HIGH"|"URGENT"), "aiSummary", "aiDraftReplyJson": {"ar","fr","en"} }.';

      const { provider, result } = await callLlmJson(
        systemPrompt,
        `Objet: ${reqRecord.subject}\nDescription: ${reqRecord.description}`,
        () => {
          const det = classifyComplaintDeterministic(reqRecord.description, reqRecord.subject);
          return {
            aiCategory: det.category,
            aiPriority: det.priority,
            aiSummary: `Catégorie détectée: ${det.category} | Priorité suggérée: ${det.priority} — "${reqRecord.subject}"`,
            aiDraftReplyJson: {
              ar: `تم استلام شكواكم المصنفة ضمن (${det.category}) وإحالتها إلى المصالح الفنية المختصة للمعاينة.`,
              fr: `Votre réclamation classée sous (${det.category}) a bien été transmise aux services techniques municipaux pour vérification.`,
              en: `Your complaint categorized under (${det.category}) has been routed to the municipal technical services for review.`,
            },
          };
        }
      );

      const saved = await saveComplaintTriageTool({
        requestId: reqRecord.id,
        aiCategory: result.aiCategory,
        aiPriority: result.aiPriority,
        aiSummary: result.aiSummary,
        aiDraftReplyJson: result.aiDraftReplyJson,
      });

      return { provider, triage: saved };
    }
  );

  // Agent 3 : Extraction Documentaire PDF via MCP
  app.post(
    '/ai/extract-pdf/:id',
    { preHandler: [requirePermission('ai_agents', 'create')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const extracted = await getDocumentTextTool(id);
      if (!extracted) return reply.status(404).send({ error: 'Document introuvable' });

      const systemPrompt =
        'Tu es l’Agent d’Extraction Documentaire PDF. Retourne un JSON { "summaryJson": {"ar","fr","en"}, "keywordsJson": {"ar":[],"fr":[],"en":[]} } sans inventer de chiffres absents.';

      const { provider, result } = await callLlmJson(
        systemPrompt,
        `Titre: ${JSON.stringify(extracted.titleJson)}\nTexte:\n${extracted.text}`,
        () => ({
          summaryJson: {
            ar: `ملخص آلي للوثيقة (${extracted.categoryCode} - ${extracted.fiscalYear}).`,
            fr: `Synthèse automatique (${extracted.categoryCode} - ${extracted.fiscalYear}).`,
            en: `Automated summary (${extracted.categoryCode} - ${extracted.fiscalYear}).`,
          },
          keywordsJson: {
            ar: ['بلدية تطاوين الجنوبية', extracted.categoryCode ?? 'DOCUMENT', String(extracted.fiscalYear ?? '')],
            fr: ['Tataouine Sud', extracted.categoryCode ?? 'DOCUMENT', String(extracted.fiscalYear ?? '')],
            en: ['Tataouine South', extracted.categoryCode ?? 'DOCUMENT', String(extracted.fiscalYear ?? '')],
          },
        })
      );

      const saved = await saveDocumentMetadataTool({
        documentId: id,
        summaryJson: result.summaryJson,
        keywordsJson: result.keywordsJson,
      });

      return { provider, ocrRequired: extracted.ocrRequired, document: saved };
    }
  );

  // Audit Logs
  app.get(
    '/audit-logs',
    { preHandler: [requirePermission('audit_logs', 'read')] },
    async (request) => {
      const { limit = '50' } = request.query as { limit?: string };
      const logs = await prisma.auditLog.findMany({
        take: Math.min(Number(limit) || 50, 200),
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { username: true, fullName: true, role: true } } },
      });
      return { logs };
    }
  );
}
