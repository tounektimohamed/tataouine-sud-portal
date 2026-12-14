import assert from 'node:assert/strict';

const WEB = 'http://127.0.0.1:3000';
const API = 'http://127.0.0.1:4000/api/v1';
const MCP = 'http://127.0.0.1:4100';

async function checkHtml(path, assertions = []) {
  const res = await fetch(`${WEB}${path}`);
  assert.equal(res.status, 200, `Expected HTTP 200 on ${path}, got ${res.status}`);
  const html = await res.text();
  for (const fn of assertions) fn(html);
  return html;
}

async function run() {
  console.log('=== E2E TEST SUITE — PORTAIL COMMUNE DE TATAOUINE SUD ===');

  // 1. Accessibilité, RTL/LTR et routes publiques principales
  console.log('[1/6] Vérification SSR Trilingue RTL/LTR & Accessibilité...');
  await checkHtml('/fr', [
    (h) => assert.ok(h.includes('dir="ltr"') && h.includes('lang="fr"'), 'FR doit être LTR'),
    (h) => assert.ok(h.includes('Commune de Tataouine Sud'), 'Nom français présent'),
    (h) => assert.ok(!h.includes('passwordHash') && !h.includes('cinHash'), 'Aucune fuite PII/secret'),
    (h) => assert.ok(h.includes('alt="'), 'Attribut alt présent sur les images'),
  ]);
  await checkHtml('/ar', [
    (h) => assert.ok(h.includes('dir="rtl"') && h.includes('lang="ar"'), 'AR doit être RTL'),
    (h) => assert.ok(h.includes('تطاوين الجنوبية'), 'Nom arabe présent'),
  ]);
  await checkHtml('/en', [
    (h) => assert.ok(h.includes('dir="ltr"') && h.includes('lang="en"'), 'EN doit être LTR'),
    (h) => assert.ok(h.includes('Tataouine South'), 'Nom anglais présent'),
  ]);

  const routesToVerify = [
    '/fr/news',
    '/fr/news/decisions',
    '/fr/news/announcements',
    '/fr/agenda',
    '/fr/municipality/presentation/history',
    '/fr/municipality/presentation/key-figures',
    '/fr/municipality/services/civil-status',
    '/fr/municipality/administration/organization',
    '/fr/municipality/council/members',
    '/fr/municipality/council/photo-album',
    '/fr/municipality/council/minutes',
    '/fr/municipality/finance/budget',
    '/fr/municipality/projects/pai',
    '/fr/citizen-relations/access-to-information',
    '/fr/citizen-relations/roads-diagnosis',
    '/fr/services/building-permits',
    '/fr/services/electricity-permits',
    '/fr/services/water-permits',
    '/fr/services/complaints',
    '/fr/services/gis',
    '/fr/services/external-competitions',
    '/fr/contact',
    '/fr/search?q=Tataouine',
    '/fr/citizen/login',
    '/fr/citizen/register',
    '/fr/admin',
  ];
  for (const r of routesToVerify) {
    await checkHtml(r);
  }
  console.log(`   -> ${routesToVerify.length + 3} routes SSR vérifiées HTTP 200.`);

  // 2. Parcours Citoyen : Inscription, Dépôt plainte, Suivi permis CIN
  console.log('[2/6] Parcours Citoyen (Inscription, Dépôt plainte, Suivi permis)...');
  const uniqueUser = `cit_${Date.now()}`;
  const uniqueCin = String(10000000 + (Date.now() % 89000000));
  const regRes = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: uniqueUser,
      email: `${uniqueUser}@example.tn`,
      password: 'Password2026!',
      fullName: 'Citoyen E2E',
      cin: uniqueCin,
      preferredLocale: 'fr',
    }),
  });
  assert.equal(regRes.status, 201);
  const { token: citizenToken } = await regRes.json();

  const badTrack = await fetch(`${API}/requests/track?trackingNumber=TAT-2026-000001&cin=99999999`);
  assert.equal(badTrack.status, 403, 'Mauvais CIN doit retourner 403');
  const okTrack = await fetch(`${API}/requests/track?trackingNumber=TAT-2026-000001&cin=12345678`);
  assert.equal(okTrack.status, 200, 'Bon CIN doit retourner 200');

  const compRes = await fetch(`${API}/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      type: 'COMPLAINT',
      applicantName: 'Citoyen E2E',
      subject: 'Fuite eau potable rue centrale',
      description: 'Une fuite importante d’eau potable est visible près du carrefour depuis ce matin.',
      latitude: 32.9301,
      longitude: 10.4521,
    }),
  });
  assert.equal(compRes.status, 201);
  const { trackingNumber } = await compRes.json();
  assert.match(trackingNumber, /^TAT-\d{4}-\d{6}$/);

  const mineRes = await fetch(`${API}/requests/mine`, {
    headers: { Authorization: `Bearer ${citizenToken}` },
  });
  assert.equal(mineRes.status, 200);
  const mineJson = await mineRes.json();
  assert.ok(mineJson.items.some((i) => i.trackingNumber === trackingNumber));

  // 3. Sécurité & RBAC & Validation fichiers/contenus
  console.log('[3/6] Contrôles Sécurité, RBAC et Validation stricte...');
  const unauthLogs = await fetch(`${API}/audit-logs`);
  assert.equal(unauthLogs.status, 401);

  const citizenCreatePage = await fetch(`${API}/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({ slug: 'hack', templateKey: 'T4', titleJson: { ar: 'x', fr: 'x', en: 'x' } }),
  });
  assert.equal(citizenCreatePage.status, 403, 'Citoyen bloqué sur création page');

  const mcpHealth = await fetch(`${MCP}/health`);
  assert.equal(mcpHealth.status, 200);
  const mcpUnauth = await fetch(`${MCP}/mcp`, { method: 'POST' });
  assert.equal(mcpUnauth.status, 401, 'MCP HTTP doit refuser les appels sans X-MCP-Token');

  // 4. Parcours Admin CMS : Page Builder + Workflow Publication 3 langues
  console.log('[4/6] Parcours Admin CMS (Page Builder, Validation 3 langues, Publication)...');
  const adminLogin = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'superadmin', password: 'Admin@2026!' }),
  });
  assert.equal(adminLogin.status, 200);
  const { token: adminToken } = await adminLogin.json();

  // Tentative publication avec langue EN vide -> 400 attendu
  const dynSlug = `municipality/presentation/e2e-${Date.now()}`;
  const draftPageRes = await fetch(`${API}/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      slug: dynSlug,
      templateKey: 'T4',
      titleJson: { ar: 'صفحة اختبار', fr: 'Page Test E2E', en: '' },
      blocks: [
        {
          type: 'RICH_TEXT',
          sectionKey: 'main',
          sortOrder: 1,
          contentJson: {
            body: { ar: 'محتوى', fr: 'Contenu E2E dynamique', en: 'E2E dynamic content' },
          },
        },
      ],
    }),
  });
  assert.equal(draftPageRes.status, 201);
  const { page: createdPage } = await draftPageRes.json();

  const failPublish = await fetch(`${API}/pages/${createdPage.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'PUBLISHED' }),
  });
  assert.equal(failPublish.status, 400, 'Publication refusée si une des 3 langues manque');

  // Correction titre 3 langues puis publication
  await fetch(`${API}/pages/${createdPage.id}/blocks`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      titleJson: { ar: 'صفحة اختبار', fr: 'Page Test E2E', en: 'E2E Test Page' },
      blocks: createdPage.blocks.map((b) => ({
        type: b.type,
        sectionKey: b.sectionKey,
        sortOrder: b.sortOrder,
        isVisible: true,
        contentJson: b.contentJson,
      })),
    }),
  });
  const okPublish = await fetch(`${API}/pages/${createdPage.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'PUBLISHED' }),
  });
  assert.equal(okPublish.status, 200);

  // 5. Upload PDF réel + Extraction IA + Rejet faux PDF
  console.log('[5/6] Upload PDF sécurisé + Extraction IA via MCP...');
  const fakePdfForm = new FormData();
  fakePdfForm.append('file', new Blob(['NOT_A_PDF'], { type: 'application/pdf' }), 'fake.pdf');
  fakePdfForm.append('categoryCode', 'BUDGET');
  fakePdfForm.append('fiscalYear', '2026');
  fakePdfForm.append('titleJson', JSON.stringify({ ar: 'ت', fr: 'Faux', en: 'Fake' }));
  const fakeUpload = await fetch(`${API}/documents`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: fakePdfForm,
  });
  assert.equal(fakeUpload.status, 400, 'Un faux PDF doit être rejeté (magic bytes)');

  const realPdfForm = new FormData();
  const pdfContent = '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF';
  realPdfForm.append('file', new Blob([pdfContent], { type: 'application/pdf' }), 'budget-e2e.pdf');
  realPdfForm.append('categoryCode', 'BUDGET');
  realPdfForm.append('fiscalYear', '2026');
  realPdfForm.append('status', 'PUBLISHED');
  realPdfForm.append('titleJson', JSON.stringify({ ar: 'ميزانية E2E', fr: 'Budget E2E', en: 'Budget E2E' }));
  const realUpload = await fetch(`${API}/documents`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: realPdfForm,
  });
  assert.equal(realUpload.status, 201);
  const { document: uploadedDoc } = await realUpload.json();

  const aiExtract = await fetch(`${API}/ai/extract-pdf/${uploadedDoc.id}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(aiExtract.status, 200);
  assert.equal((await aiExtract.json()).document.aiExtracted, true);

  // 6. Triage IA Plainte + Résolution + Vérification Timeline Citoyen + AuditLog AI_MCP
  console.log('[6/6] Triage IA Plainte via MCP + Workflow Résolution + AuditLog...');
  const allReqsRes = await fetch(`${API}/requests?type=COMPLAINT`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const targetComplaint = (await allReqsRes.json()).items.find((i) => i.trackingNumber === trackingNumber);
  assert.ok(targetComplaint);

  const triageRes = await fetch(`${API}/ai/triage-complaint/${targetComplaint.id}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(triageRes.status, 200);
  const triageData = await triageRes.json();
  assert.equal(triageData.triage.aiCategory, 'EAU_ASSAINISSEMENT');
  assert.equal(triageData.triage.aiPriority, 'URGENT');

  const resolveRes = await fetch(`${API}/requests/${targetComplaint.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      toStatus: 'RESOLVED',
      publicNoteJson: {
        ar: 'تم إصلاح التسرب المائي.',
        fr: 'Fuite réparée par la régie technique.',
        en: 'Water leak repaired by technical team.',
      },
    }),
  });
  assert.equal(resolveRes.status, 200);

  const finalTrack = await fetch(`${API}/requests/track?trackingNumber=${trackingNumber}`);
  assert.equal(finalTrack.status, 200);
  const finalDossier = (await finalTrack.json()).dossier;
  assert.equal(finalDossier.status, 'RESOLVED');
  assert.equal(finalDossier.steps.length, 2);

  // 7. Module SIG Admin CRUD : Catégories (Couleur + Sigle) & Endroits (Descriptif + Google Maps)
  console.log('[7/7] Module SIG Admin CRUD (Catégories + Endroits + Carte /ar/services/gis)...');
  const gisCatCreate = await fetch(`${API}/gis/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      code: `E2E_CAT_${Date.now()}`,
      nameJson: { ar: 'فئة اختبار', fr: 'Catégorie E2E', en: 'E2E Category' },
      colorHex: '#DC2626',
      badgeLabel: '🏥',
      isVisible: true,
    }),
  });
  assert.equal(gisCatCreate.status, 201);
  const { category: createdGisCat } = await gisCatCreate.json();

  const gisPlaceCreate = await fetch(`${API}/gis/places`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      categoryId: createdGisCat.id,
      nameJson: { ar: 'موقع اختبار', fr: 'Centre E2E', en: 'E2E Center' },
      descriptionJson: { ar: 'وصف تجريبي', fr: 'Descriptif test SIG', en: 'GIS test description' },
      latitude: 32.9315,
      longitude: 10.4535,
      googleMapsUrl: 'https://www.google.com/maps?q=32.9315,10.4535',
      isVisible: true,
    }),
  });
  assert.equal(gisPlaceCreate.status, 201);
  const { place: createdGisPlace } = await gisPlaceCreate.json();
  assert.equal(createdGisPlace.category.badgeLabel, '🏥');

  const gisPlacePatch = await fetch(`${API}/gis/places/${createdGisPlace.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ nameJson: { ar: 'موقع محدث', fr: 'Centre E2E Modifié', en: 'E2E Center Updated' } }),
  });
  assert.equal(gisPlacePatch.status, 200);

  const publicPlacesRes = await fetch(`${API}/gis/places`);
  assert.equal(publicPlacesRes.status, 200);
  const publicPlaces = (await publicPlacesRes.json()).places;
  assert.ok(publicPlaces.some((p) => p.id === createdGisPlace.id && p.category.colorHex === '#DC2626'));

  // Nettoyage E2E SIG
  assert.equal((await fetch(`${API}/gis/places/${createdGisPlace.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } })).status, 200);
  assert.equal((await fetch(`${API}/gis/categories/${createdGisCat.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } })).status, 200);

  await checkHtml('/ar/services/gis', [
    (h) => assert.ok(h.includes('dir="rtl"'), '/ar/services/gis doit être en RTL'),
    (h) => assert.ok(h.includes('نظم المعلومات الجغرافية'), 'Titre arabe SIG présent'),
  ]);

  console.log('=== TOUS LES TESTS E2E (7/7 GROUPES) ONT RÉUSSI AVEC SUCCÈS ===');
}

run().catch((err) => {
  console.error('ECHEC TEST E2E:', err);
  process.exit(1);
});
