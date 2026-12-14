import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync('scripts/content-dump.json', 'utf8'));
const has = (v) => JSON.stringify(v ?? '').includes('COMPLÉTER');

const out = {
  pageBlocks: d.pageBlocks
    .filter((b) => has(b.contentJson))
    .map((b) => ({
      id: b.id,
      page: b.page?.slug,
      pageTitle: b.page?.titleJson,
      type: b.type,
      sectionKey: b.sectionKey,
      contentJson: b.contentJson,
    })),
  news: d.news
    .filter((n) => has(n.bodyJson) || has(n.excerptJson) || has(n.titleJson))
    .map((n) => ({
      id: n.id,
      slug: n.slug,
      title: n.titleJson,
      excerpt: n.excerptJson,
      body: n.bodyJson,
      status: n.status,
    })),
  agenda: d.agenda.filter((a) => has(a.descJson) || has(a.titleJson)),
  documents: d.documents
    .filter((x) => has(x.summaryJson) || has(x.titleJson))
    .map((x) => ({ id: x.id, title: x.titleJson, summary: x.summaryJson, fileName: x.fileName })),
  gisLayers: d.gisLayers.filter((g) => has(g.geoJsonData) || has(g.nameJson)),
  gisPlaces: d.gisPlaces.filter((g) => has(g.addressJson) || has(g.descriptionJson) || has(g.nameJson)),
  users: d.users.filter((u) => has(u.phone)),
};
fs.writeFileSync('scripts/content-markers.json', JSON.stringify(out, null, 2), 'utf8');
console.log(
  Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Array.isArray(v) ? v.length : 1]))
);
