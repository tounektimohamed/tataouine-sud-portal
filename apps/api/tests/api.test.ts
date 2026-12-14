import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PLACEHOLDER_TATAOUINE } from '@tataouine/shared';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';

describe('API CMS Tataouine Sud — Tests d’intégration complets', () => {
  let app: FastifyInstance;
  let adminToken = '';
  let citizenToken = '';
  let createdComplaintTracking = '';
  let createdComplaintId = '';

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health répond 200 OK', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json().status).toBe('ok');
  });

  it('GET /api/v1/settings & /menus retournent les configurations CMS Tataouine Sud', async () => {
    const settingsRes = await app.inject({ method: 'GET', url: '/api/v1/settings' });
    expect(settingsRes.statusCode).toBe(200);
    const settings = settingsRes.json().settings;
    expect(settings.general.municipalityName.fr).toBe('Commune de Tataouine Sud');
    expect(settings.contact.email).toBe(PLACEHOLDER_TATAOUINE);
    expect(settings.contact.phone).toBe('75.862.634 / 75.862.638');

    const menusRes = await app.inject({ method: 'GET', url: '/api/v1/menus?location=HEADER_RUBRIQUES' });
    expect(menusRes.statusCode).toBe(200);
    expect(menusRes.json().items.length).toBeGreaterThanOrEqual(6);
  });

  it('GET /api/v1/pages/home retourne les 7 blocs modulaires de la landing page', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/pages/home' });
    expect(res.statusCode).toBe(200);
    const page = res.json().page;
    expect(page.slug).toBe('home');
    expect(page.blocks.length).toBe(7);
    expect(page.blocks[0].type).toBe('HERO_BANNER');
  });

  it('GET /api/v1/document-categories retourne les 17 catégories officielles', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/document-categories' });
    expect(res.statusCode).toBe(200);
    expect(res.json().categories.length).toBe(17);
  });

  it('POST /api/v1/auth/login authentifie Super Admin & Citoyen et applique RBAC', async () => {
    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { identifier: 'superadmin', password: 'Admin@2026!' },
    });
    expect(adminLogin.statusCode).toBe(200);
    adminToken = adminLogin.json().token;

    const citizenLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { identifier: 'citoyen_demo', password: 'Citoyen@2026!' },
    });
    expect(citizenLogin.statusCode).toBe(200);
    citizenToken = citizenLogin.json().token;

    // Un citoyen ne peut pas créer une page CMS (RBAC 403)
    const forbiddenRes = await app.inject({
      method: 'POST',
      url: '/api/v1/pages',
      headers: { authorization: `Bearer ${citizenToken}` },
      payload: {
        slug: 'forbidden-test',
        templateKey: 'T4',
        titleJson: { ar: 'أ', fr: 'Test', en: 'Test' },
      },
    });
    expect(forbiddenRes.statusCode).toBe(403);
  });

  it('Suivi public permis de bâtir exige CIN exact et masque les PII', async () => {
    const badCin = await app.inject({
      method: 'GET',
      url: '/api/v1/requests/track?trackingNumber=TAT-2026-000001&cin=00000000',
    });
    expect(badCin.statusCode).toBe(403);

    const goodCin = await app.inject({
      method: 'GET',
      url: '/api/v1/requests/track?trackingNumber=TAT-2026-000001&cin=12345678',
    });
    expect(goodCin.statusCode).toBe(200);
    const dossier = goodCin.json().dossier;
    expect(dossier.trackingNumber).toBe('TAT-2026-000001');
    expect(dossier.cinMasked).toBe('****5678');
    expect(dossier.applicantEmail).toBeUndefined();
    expect(dossier.steps.length).toBeGreaterThanOrEqual(2);
  });

  it('Dépôt de plainte géolocalisée + Agent IA Triage via MCP', async () => {
    const submitRes = await app.inject({
      method: 'POST',
      url: '/api/v1/requests',
      payload: {
        type: 'COMPLAINT',
        applicantName: 'Test Citoyen',
        subject: 'Lampadaire en panne avenue Habib Bourguiba',
        description: 'La lumière publique est coupée devant la place centrale depuis 2 jours.',
        latitude: 32.9297,
        longitude: 10.4518,
      },
    });
    expect(submitRes.statusCode).toBe(201);
    createdComplaintTracking = submitRes.json().trackingNumber;
    expect(createdComplaintTracking).toMatch(/^TAT-\d{4}-\d{6}$/);

    // Récupérer l'ID via liste back-office
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/v1/requests?type=COMPLAINT',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.statusCode).toBe(200);
    const found = listRes.json().items.find((i: any) => i.trackingNumber === createdComplaintTracking);
    expect(found).toBeDefined();
    createdComplaintId = found.id;

    // Triage IA via MCP
    const triageRes = await app.inject({
      method: 'POST',
      url: `/api/v1/ai/triage-complaint/${createdComplaintId}`,
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(triageRes.statusCode).toBe(200);
    expect(triageRes.json().triage.aiCategory).toBe('ECLAIRAGE_PUBLIC');
    expect(triageRes.json().triage.aiDraftReplyJson.ar).toBeTruthy();
    expect(triageRes.json().triage.cinHash).toBeUndefined(); // PII masquée par MCP
  });

  it('Agent IA Rédacteur & Traducteur crée un brouillon DRAFT via MCP sans publier', async () => {
    const aiWriter = await app.inject({
      method: 'POST',
      url: '/api/v1/ai/writer-translate',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        slug: `test-ai-draft-${Date.now()}`,
        category: 'COMMUNE',
        notes: 'Campagne de propreté et plantation d’arbres à Tataouine Sud ce samedi.',
      },
    });
    expect(aiWriter.statusCode).toBe(200);
    expect(aiWriter.json().draftArticle.status).toBe('DRAFT');
    expect(aiWriter.json().draftArticle.aiGenerated).toBe(true);
  });

  it('Agent IA Extraction PDF + Téléchargement document PDF', async () => {
    const docsRes = await app.inject({ method: 'GET', url: '/api/v1/documents?categoryCode=BUDGET' });
    expect(docsRes.statusCode).toBe(200);
    const docId = docsRes.json().items[0].id;

    const extractRes = await app.inject({
      method: 'POST',
      url: `/api/v1/ai/extract-pdf/${docId}`,
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(extractRes.statusCode).toBe(200);
    expect(extractRes.json().document.aiExtracted).toBe(true);

    const dlRes = await app.inject({ method: 'GET', url: `/api/v1/documents/${docId}/download` });
    expect(dlRes.statusCode).toBe(200);
    expect(dlRes.headers['content-type']).toContain('application/pdf');
  });

  it('Recherche globale trilingue et AuditLog AI_MCP', async () => {
    const searchRes = await app.inject({
      method: 'GET',
      url: '/api/v1/search?q=Tataouine&locale=fr',
    });
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.json().results.pages.length).toBeGreaterThan(0);
    expect(searchRes.json().results.news.length).toBeGreaterThan(0);

    const auditRes = await app.inject({
      method: 'GET',
      url: '/api/v1/audit-logs?limit=20',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(auditRes.statusCode).toBe(200);
    const hasMcpLog = auditRes.json().logs.some((l: any) => l.source === 'AI_MCP');
    expect(hasMcpLog).toBe(true);
  });

  it('TER — calendrier de collecte, urgences et FAQ servent des données sourcées', async () => {
    const calRes = await app.inject({ method: 'GET', url: '/api/v1/collecte/calendrier' });
    expect(calRes.statusCode).toBe(200);
    const cal = calRes.json();
    expect(cal.quartiers.length).toBeGreaterThanOrEqual(8);
    expect(cal.creneaux.length).toBeGreaterThanOrEqual(8);
    const quartierCodes = cal.quartiers.map((q: any) => q.code);
    expect(quartierCodes).toContain('KSAR_OULED_DEBBAB');
    expect(JSON.stringify(cal.creneaux)).toContain('COMPLÉTER');

    const urgRes = await app.inject({ method: 'GET', url: '/api/v1/urgences' });
    expect(urgRes.statusCode).toBe(200);
    const urgences = urgRes.json().items;
    const urgCodes = urgences.map((u: any) => u.code);
    for (const code of ['STEG', 'SONEDE', 'ONAS', 'PROPRETE_MUNICIPALE', 'SERVICE_TECHNIQUE']) {
      expect(urgCodes).toContain(code);
    }
    const proprete = urgences.find((u: any) => u.code === 'PROPRETE_MUNICIPALE');
    expect(proprete.phone).toBe('75.862.634');
    expect(proprete.secondaryPhone).toBe('75.862.638');
    const steg = urgences.find((u: any) => u.code === 'STEG');
    expect(steg.phone).toContain('COMPLÉTER');

    const faqRes = await app.inject({ method: 'GET', url: '/api/v1/faq' });
    expect(faqRes.statusCode).toBe(200);
    const faq = faqRes.json();
    expect(faq.categories.length).toBeGreaterThanOrEqual(5);
    expect(faq.items.length).toBeGreaterThanOrEqual(10);
    expect(faq.items.some((i: any) => i.validationStatus === 'VALIDATED')).toBe(true);
    expect(faq.items.some((i: any) => i.validationStatus === 'TO_VALIDATE')).toBe(true);

    const faqDetail = await app.inject({ method: 'GET', url: '/api/v1/faq/mariage-documents' });
    expect(faqDetail.statusCode).toBe(200);
    expect(faqDetail.json().item.source).toBe('عقود زواج.pdf');
  });

  it('Recherche groupée TER — tolérance aux fautes, normalisation arabe et suggestions', async () => {
    const typoRes = await app.inject({ method: 'GET', url: '/api/v1/search?q=mariag&locale=fr' });
    expect(typoRes.statusCode).toBe(200);
    const typo = typoRes.json();
    expect(typo.results.faq.some((f: any) => f.slug === 'mariage-documents')).toBe(true);
    expect(typo.results.faq[0].href).toBe('/faq#faq-mariage-documents');

    const accentRes = await app.inject({
      method: 'GET',
      url: '/api/v1/search?q=etat%20civil&locale=fr',
    });
    expect(accentRes.statusCode).toBe(200);
    expect(
      accentRes.json().results.faq.some((f: any) => f.slug === 'etat-civil-permanence-samedi')
    ).toBe(true);

    const arabicRes = await app.inject({
      method: 'GET',
      url: `/api/v1/search?q=${encodeURIComponent('الوثائق المطلوبة')}&locale=ar`,
    });
    expect(arabicRes.statusCode).toBe(200);
    expect(arabicRes.json().results.faq.length).toBeGreaterThan(0);

    const docsRes = await app.inject({ method: 'GET', url: '/api/v1/search?q=budget&locale=fr' });
    expect(docsRes.statusCode).toBe(200);
    expect(docsRes.json().results.documents.length).toBeGreaterThan(0);
    expect(docsRes.json().results.documents[0].href).toContain('/api/v1/documents/');

    const suggestRes = await app.inject({
      method: 'GET',
      url: '/api/v1/search/suggest?q=permis&locale=fr',
    });
    expect(suggestRes.statusCode).toBe(200);
    expect(suggestRes.json().suggestions.length).toBeGreaterThan(0);
  });

  it('TER admin — CRUD, RBAC et validation trilingue à la publication', async () => {
    const auth = { authorization: `Bearer ${adminToken}` };
    const citizenAuth = { authorization: `Bearer ${citizenToken}` };

    // RBAC : un citoyen ne peut pas créer de contenu TER
    const citizenPost = await app.inject({
      method: 'POST',
      url: '/api/v1/collecte/quartiers',
      headers: citizenAuth,
      payload: { code: 'CITOYEN_TEST', nameJson: { fr: 'Interdit' } },
    });
    expect(citizenPost.statusCode).toBe(403);

    // Quartier + créneau
    const qCode = `TEST_Q_${Date.now()}`;
    const createQ = await app.inject({
      method: 'POST',
      url: '/api/v1/collecte/quartiers',
      headers: auth,
      payload: {
        code: qCode,
        nameJson: { ar: 'حي اختبار', fr: 'Quartier test', en: 'Test neighbourhood' },
        isActive: true,
        sortOrder: 99,
      },
    });
    expect(createQ.statusCode).toBe(201);
    const quartierId = createQ.json().item.id;

    const createC = await app.inject({
      method: 'POST',
      url: '/api/v1/collecte/creneaux',
      headers: auth,
      payload: {
        quartierId,
        dayOfWeek: 1,
        timeLabel: '06:00–10:00',
        wasteType: 'MENAGER',
        isActive: true,
        sortOrder: 1,
        source: 'TEST_SOURCE',
      },
    });
    expect(createC.statusCode).toBe(201);
    const creneauId = createC.json().item.id;

    const patchC = await app.inject({
      method: 'PATCH',
      url: `/api/v1/collecte/creneaux/${creneauId}`,
      headers: auth,
      payload: { wasteType: 'RECYCLABLE' },
    });
    expect(patchC.statusCode).toBe(200);
    expect(patchC.json().item.wasteType).toBe('RECYCLABLE');

    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/v1/collecte/creneaux/${creneauId}`,
          headers: auth,
        })
      ).statusCode
    ).toBe(200);
    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/v1/collecte/quartiers/${quartierId}`,
          headers: auth,
        })
      ).statusCode
    ).toBe(200);

    // Alerte : publication trilingue obligatoire
    const badAlert = await app.inject({
      method: 'POST',
      url: '/api/v1/collecte/alertes',
      headers: auth,
      payload: {
        titleJson: { fr: 'Alerte test' },
        messageJson: { fr: 'Message test' },
        level: 'WARNING',
        status: 'PUBLISHED',
      },
    });
    expect(badAlert.statusCode).toBe(400);

    const okAlert = await app.inject({
      method: 'POST',
      url: '/api/v1/collecte/alertes',
      headers: auth,
      payload: {
        titleJson: { fr: 'Alerte test', ar: 'تنبيه اختبار', en: 'Test alert' },
        messageJson: { fr: 'Message test', ar: 'رسالة اختبار', en: 'Test message' },
        level: 'INFO',
        status: 'PUBLISHED',
        isActive: true,
      },
    });
    expect(okAlert.statusCode).toBe(201);
    const alerteId = okAlert.json().item.id;
    const publicCal = await app.inject({ method: 'GET', url: '/api/v1/collecte/calendrier' });
    expect(publicCal.json().alertes.some((a: any) => a.id === alerteId)).toBe(true);
    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/v1/collecte/alertes/${alerteId}`,
          headers: auth,
        })
      ).statusCode
    ).toBe(200);

    // Urgences : publication trilingue obligatoire
    const uCode = `TEST_U_${Date.now()}`;
    const badUrgence = await app.inject({
      method: 'POST',
      url: '/api/v1/urgences',
      headers: auth,
      payload: {
        code: uCode,
        nameJson: { fr: 'Service test' },
        phone: '71 000 000',
        hoursJson: { fr: '24h/24' },
        whenToCallJson: { fr: 'Urgence' },
        status: 'PUBLISHED',
      },
    });
    expect(badUrgence.statusCode).toBe(400);

    const okUrgence = await app.inject({
      method: 'POST',
      url: '/api/v1/urgences',
      headers: auth,
      payload: {
        code: uCode,
        nameJson: { fr: 'Service test', ar: 'مصلحة اختبار', en: 'Test service' },
        phone: '71 000 000',
        hoursJson: { fr: '24h/24', ar: '24 ساعة', en: '24/7' },
        whenToCallJson: { fr: 'Urgence', ar: 'حالة طارئة', en: 'Emergency' },
        status: 'PUBLISHED',
        isActive: true,
      },
    });
    expect(okUrgence.statusCode).toBe(201);
    const urgenceId = okUrgence.json().item.id;
    const publicUrg = await app.inject({ method: 'GET', url: '/api/v1/urgences' });
    expect(publicUrg.json().items.some((u: any) => u.id === urgenceId)).toBe(true);
    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/v1/urgences/${urgenceId}`,
          headers: auth,
        })
      ).statusCode
    ).toBe(200);

    // FAQ : brouillon monolingue accepté, publication trilingue exigée
    const catsRes = await app.inject({ method: 'GET', url: '/api/v1/faq/categories' });
    const categoryId = catsRes.json().items[0].id;
    const slug = `test-faq-${Date.now()}`;
    const draft = await app.inject({
      method: 'POST',
      url: '/api/v1/faq/items',
      headers: auth,
      payload: {
        slug,
        categoryId,
        questionJson: { fr: 'Question test ?' },
        answerJson: { fr: 'Réponse test.' },
        status: 'DRAFT',
        source: 'TEST',
      },
    });
    expect(draft.statusCode).toBe(201);
    const faqId = draft.json().item.id;

    const badPublish = await app.inject({
      method: 'PATCH',
      url: `/api/v1/faq/items/${faqId}`,
      headers: auth,
      payload: { status: 'PUBLISHED' },
    });
    expect(badPublish.statusCode).toBe(400);

    const goodPublish = await app.inject({
      method: 'PATCH',
      url: `/api/v1/faq/items/${faqId}`,
      headers: auth,
      payload: {
        status: 'PUBLISHED',
        questionJson: { fr: 'Question test ?', ar: 'سؤال اختبار؟', en: 'Test question?' },
        answerJson: { fr: 'Réponse test.', ar: 'جواب اختبار.', en: 'Test answer.' },
        validationStatus: 'TO_VALIDATE',
      },
    });
    expect(goodPublish.statusCode).toBe(200);
    expect(goodPublish.json().item.status).toBe('PUBLISHED');

    const publicFaq = await app.inject({ method: 'GET', url: `/api/v1/faq/${slug}` });
    expect(publicFaq.statusCode).toBe(200);
    expect(publicFaq.json().item.questionJson.ar).toBe('سؤال اختبار؟');

    expect(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/v1/faq/items/${faqId}`,
          headers: auth,
        })
      ).statusCode
    ).toBe(200);
  });

  it('QUATER — parcours porteuse : inscription, soumission, validation, publication, signalement, suspension', async () => {
    const stamp = Date.now();
    const username = `porteuse_test_${stamp}`;
    const password = 'Test@2026!';

    // 1. Inscription via l'Espace Citoyen (rôle CITIZEN par défaut)
    const registerRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: `Porteuse Test ${stamp}`,
        username,
        email: `${username}@example.tn`,
        password,
      },
    });
    expect(registerRes.statusCode).toBe(201);
    const ownerToken = registerRes.json().token;
    expect(registerRes.json().user.role).toBe('CITIZEN');

    // Référentiels administrables
    const categoriesRes = await app.inject({ method: 'GET', url: '/api/v1/femmes/categories' });
    expect(categoriesRes.statusCode).toBe(200);
    const femmeCategories = categoriesRes.json().items;
    expect(femmeCategories.length).toBeGreaterThanOrEqual(5);
    const categoryId =
      femmeCategories.find((category: any) => category.code === 'ARTISANAT')?.id ||
      femmeCategories[0].id;

    const quartiersRes = await app.inject({ method: 'GET', url: '/api/v1/femmes/quartiers' });
    expect(quartiersRes.statusCode).toBe(200);
    const quartierId = quartiersRes.json().items?.[0]?.id;

    // 2. Création : consentement explicite obligatoire
    const createPayload = {
      publicName: `Atelier Test ${stamp}`,
      activityNameJson: {
        ar: 'ورشة خياطة تقليدية',
        fr: 'Atelier de couture traditionnelle',
        en: 'Traditional sewing workshop',
      },
      bioJson: {
        ar: 'نبذة تجريبية لعملية اختبار كاملة. <script>alert(1)</script>',
        fr: 'Présentation de test pour le parcours complet. <script>alert(1)</script>',
        en: 'Test presentation for the full journey. <script>alert(1)</script>',
      },
      savoirFaireJson: {
        ar: 'خياطة يدوية وتطريز.',
        fr: 'Couture manuelle et broderie.',
        en: 'Hand sewing and embroidery.',
      },
      categoryId,
      ...(quartierId ? { quartierId } : {}),
      contactPhone: '75 000 000',
      showPhone: true,
      consentAccepted: true,
      consentTextVersion: 'v1',
    };

    const noConsent = await app.inject({
      method: 'POST',
      url: '/api/v1/femmes/me/portfolios',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { ...createPayload, consentAccepted: false },
    });
    expect(noConsent.statusCode).toBe(400);

    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/femmes/me/portfolios',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: createPayload,
    });
    expect(createRes.statusCode).toBe(201);
    const portfolio = createRes.json().portfolio;
    expect(portfolio.status).toBe('DRAFT');
    expect(portfolio.consentActive).toBe(true);

    // Le rôle est élevé en Porteuse de portfolio à la première création.
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().user.role).toBe('PORTFOLIO_OWNER');

    // 3. Un brouillon n'est pas public
    const draftPublic = await app.inject({ method: 'GET', url: `/api/v1/femmes/${portfolio.slug}` });
    expect(draftPublic.statusCode).toBe(404);

    // 4. Soumission à validation
    const submitRes = await app.inject({
      method: 'POST',
      url: `/api/v1/femmes/me/portfolios/${portfolio.id}/submit`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(submitRes.statusCode).toBe(200);
    expect(submitRes.json().portfolio.status).toBe('SUBMITTED');

    // RBAC : pas de modération pour la porteuse
    const forbiddenModeration = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/portfolios/${portfolio.id}/moderate`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { action: 'VALIDATE' },
    });
    expect(forbiddenModeration.statusCode).toBe(403);

    // 5. File de modération admin
    const adminAuth = { authorization: `Bearer ${adminToken}` };
    const queueRes = await app.inject({
      method: 'GET',
      url: '/api/v1/femmes/admin/portfolios?status=SUBMITTED',
      headers: adminAuth,
    });
    expect(queueRes.statusCode).toBe(200);
    const queued = queueRes.json().items.find((item: any) => item.id === portfolio.id);
    expect(queued).toBeTruthy();
    expect(queued.consentActive).toBe(true);

    // 6. Validation puis publication
    const validateRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/portfolios/${portfolio.id}/moderate`,
      headers: adminAuth,
      payload: { action: 'VALIDATE' },
    });
    expect(validateRes.statusCode).toBe(200);
    expect(validateRes.json().portfolio.status).toBe('VALIDATED');

    const publishRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/portfolios/${portfolio.id}/moderate`,
      headers: adminAuth,
      payload: { action: 'PUBLISH' },
    });
    expect(publishRes.statusCode).toBe(200);
    expect(publishRes.json().portfolio.status).toBe('PUBLISHED');

    // 7. Page publique : contact consenti visible, XSS neutralisé
    const publicRes = await app.inject({ method: 'GET', url: `/api/v1/femmes/${portfolio.slug}` });
    expect(publicRes.statusCode).toBe(200);
    const publicPortfolio = publicRes.json().portfolio;
    expect(publicPortfolio.status).toBe('PUBLISHED');
    expect(publicPortfolio.contactPhone).toBe('75 000 000');
    expect(publicPortfolio.bioJson.fr).not.toContain('<script');
    expect(publicPortfolio.consentActive).toBe(true);

    // 8. Signalement visiteur + traitement admin
    const reportRes = await app.inject({
      method: 'POST',
      url: `/api/v1/femmes/${portfolio.slug}/signaler`,
      payload: {
        reason: 'INCORRECT_INFORMATION',
        details: 'Signalement de test automatisé.',
        reporterName: 'Visiteur Test',
      },
    });
    expect(reportRes.statusCode).toBe(201);

    const reportsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/femmes/admin/signalements?status=NEW',
      headers: adminAuth,
    });
    expect(reportsRes.statusCode).toBe(200);
    const reportItem = reportsRes.json().items.find((item: any) => item.portfolio?.id === portfolio.id);
    expect(reportItem).toBeTruthy();

    const handleReport = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/signalements/${reportItem.id}`,
      headers: adminAuth,
      payload: { status: 'REVIEWED', resolutionNote: 'Vérifié, aucune action requise.' },
    });
    expect(handleReport.statusCode).toBe(200);
    expect(handleReport.json().item.status).toBe('REVIEWED');

    // 9. Mise en avant + statistiques
    const featureRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/portfolios/${portfolio.id}/moderate`,
      headers: adminAuth,
      payload: { action: 'FEATURE', isFeatured: true },
    });
    expect(featureRes.statusCode).toBe(200);
    expect(featureRes.json().portfolio.isFeatured).toBe(true);

    const statsRes = await app.inject({ method: 'GET', url: '/api/v1/femmes/admin/stats', headers: adminAuth });
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.json().byStatus.PUBLISHED).toBeGreaterThanOrEqual(1);
    expect(statsRes.json().views).toBeGreaterThanOrEqual(1);

    // 10. Modification sensible : republication soumise à revalidation
    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/me/portfolios/${portfolio.id}`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        bioJson: {
          ar: 'نبذة محدثة.',
          fr: 'Présentation mise à jour après publication.',
          en: 'Updated presentation after publication.',
        },
      },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().portfolio.status).toBe('SUBMITTED');

    const hiddenAfterEdit = await app.inject({
      method: 'GET',
      url: `/api/v1/femmes/${portfolio.slug}`,
    });
    expect(hiddenAfterEdit.statusCode).toBe(404);

    // 11. Nouvelle validation/publication puis suspension motivée
    await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/portfolios/${portfolio.id}/moderate`,
      headers: adminAuth,
      payload: { action: 'VALIDATE' },
    });
    const republishAfterEdit = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/portfolios/${portfolio.id}/moderate`,
      headers: adminAuth,
      payload: { action: 'PUBLISH' },
    });
    expect(republishAfterEdit.statusCode).toBe(200);
    expect(republishAfterEdit.json().portfolio.status).toBe('PUBLISHED');

    const suspendWithoutReason = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/portfolios/${portfolio.id}/moderate`,
      headers: adminAuth,
      payload: { action: 'SUSPEND' },
    });
    expect(suspendWithoutReason.statusCode).toBe(400);

    const suspendRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/portfolios/${portfolio.id}/moderate`,
      headers: adminAuth,
      payload: { action: 'SUSPEND', reason: 'Contenu en cours de vérification.' },
    });
    expect(suspendRes.statusCode).toBe(200);
    expect(suspendRes.json().portfolio.status).toBe('SUSPENDED');
    expect(suspendRes.json().portfolio.moderationNote).toContain('vérification');

    const hiddenSuspended = await app.inject({
      method: 'GET',
      url: `/api/v1/femmes/${portfolio.slug}`,
    });
    expect(hiddenSuspended.statusCode).toBe(404);

    // 12. La porteuse peut supprimer sa page à tout moment
    const deleteRes = await app.inject({
      method: 'DELETE',
      url: `/api/v1/femmes/me/portfolios/${portfolio.id}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(deleteRes.statusCode).toBe(200);

    const goneRes = await app.inject({ method: 'GET', url: `/api/v1/femmes/${portfolio.slug}` });
    expect(goneRes.statusCode).toBe(404);
  });

  it('QUATER admin — catégories administrables et export CSV protégé', async () => {
    const adminAuth = { authorization: `Bearer ${adminToken}` };
    const stamp = Date.now();
    const code = `TEST_CAT_${stamp}`;

    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/femmes/admin/categories',
      headers: adminAuth,
      payload: {
        code,
        nameJson: { ar: 'صنف اختبار', fr: 'Catégorie test', en: 'Test category' },
        isActive: true,
        sortOrder: 99,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const categoryId = createRes.json().item.id;

    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/femmes/admin/categories/${categoryId}`,
      headers: adminAuth,
      payload: { isActive: false, nameJson: { ar: 'صنف اختبار', fr: 'Catégorie test 2', en: 'Test category 2' } },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().item.isActive).toBe(false);

    const deleteRes = await app.inject({
      method: 'DELETE',
      url: `/api/v1/femmes/admin/categories/${categoryId}`,
      headers: adminAuth,
    });
    expect(deleteRes.statusCode).toBe(200);

    // Export CSV protégé par RBAC
    const citizenExport = await app.inject({
      method: 'GET',
      url: '/api/v1/femmes/admin/export',
      headers: { authorization: `Bearer ${citizenToken}` },
    });
    expect(citizenExport.statusCode).toBe(403);

    const exportRes = await app.inject({
      method: 'GET',
      url: '/api/v1/femmes/admin/export',
      headers: adminAuth,
    });
    expect(exportRes.statusCode).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/csv');
    expect(exportRes.body).toContain('nom_public');
  });
});
