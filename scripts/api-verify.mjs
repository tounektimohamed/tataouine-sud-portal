import fs from 'node:fs';

const BASE = 'http://127.0.0.1:4000';
const results = {};

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  const text = await res.text();
  return { status: res.status, body: text };
}

async function main() {
  // Settings
  results.settings = await get('/api/v1/settings');
  // Home page
  results.home = await get('/api/v1/pages/home');
  // Contact page (blocks)
  results.contact = await get('/api/v1/pages/contact');
  // Council members
  results.council = await get('/api/v1/council/members');
  // Competitions
  results.competitions = await get('/api/v1/competitions');
  // Collecte calendar
  results.calendrier = await get('/api/v1/collecte/calendrier');
  // Urgences
  results.urgences = await get('/api/v1/urgences');

  // Analyse rapide des marqueurs vs données réelles
  const settingsBody = JSON.parse(results.settings.body || '{}');
  const contact = settingsBody.settings?.contact || {};
  console.log('=== CONTACT SETTINGS ===');
  console.log('phone:', contact.phone);
  console.log('fax:', contact.fax);
  console.log('email:', contact.email);
  console.log('address.fr:', contact.address?.fr);
  console.log('workingHours.fr:', contact.workingHours?.fr);

  const homeBody = JSON.parse(results.home.body || '{}');
  const homePage = homeBody.page || {};
  const kpiBlock = homePage.blocks?.find((b) => b.type === 'KPI_PRESENTATION');
  if (kpiBlock) {
    console.log('=== HOME KPIs ===');
    for (const kpi of kpiBlock.contentJson?.kpis || []) {
      console.log(kpi.key, '=>', kpi.value);
    }
  }

  console.log('=== COUNCIL ===');
  console.log(results.council.body.slice(0, 800));

  console.log('=== COMPETITIONS ===');
  console.log(results.competitions.body.slice(0, 800));

  console.log('=== URGENCES ===');
  const urgBody = JSON.parse(results.urgences.body || '{}');
  for (const u of urgBody.items || []) {
    console.log(u.code, '=>', u.phone);
  }

  fs.writeFileSync('scripts/api-verify.json', JSON.stringify(results, null, 2), 'utf8');
  console.log('=== DONE ===');
}

main().catch((e) => { console.error(e); process.exit(1); });
