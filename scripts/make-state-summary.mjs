import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync('scripts/state-dump.json', 'utf8'));
const summary = {
  settings: d.settings.map((s) => ({ key: s.key, value: s.valueJson })),
  council: d.council,
  competitions: d.competitions,
  creneaux: d.creneaux.map((c) => ({
    id: c.id,
    quartier: c.quartier?.code,
    day: c.dayOfWeek,
    time: c.timeLabel,
    waste: c.wasteType,
    remark: c.remarkJson,
  })),
  urgences: d.urgences.map((u) => ({
    code: u.code,
    phone: u.phone,
    secondary: u.secondaryPhone,
    hours: u.hoursJson,
    source: u.source,
  })),
  femmeRubrics: d.femmeRubrics.map((s) => ({ key: s.key, value: s.valueJson })),
  faqIncomplete: d.faqIncomplete.map((f) => ({
    slug: f.slug,
    status: f.validationStatus,
    answer: f.answerJson,
  })),
  portfolios: d.portfolios.map((p) => ({
    id: p.id,
    slug: p.slug,
    status: p.status,
    isDemo: p.isDemo,
    zone: p.zoneLabel,
    bio: p.bioJson,
    produits: p.produits.map((x) => ({ name: x.nameJson, price: x.priceLabel })),
  })),
};
fs.writeFileSync('scripts/state-summary.json', JSON.stringify(summary, null, 2), 'utf8');
console.log('ok');
