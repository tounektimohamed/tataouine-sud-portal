import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MARKERS = ['À_COMPLÉTER', 'À compléter', 'أ_COMPLÉTER', 'DÉMO', 'DEMO'];

const columns = await prisma.$queryRawUnsafe(`
  SELECT table_name, column_name, data_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND data_type IN ('text','character varying','jsonb','json')
  ORDER BY table_name, column_name
`);

let total = 0;
for (const col of columns) {
  const table = col.table_name;
  const column = col.column_name;
  const where = MARKERS.map(
    (m) => `"${column}"::text LIKE '%${m.replace(/'/g, "''")}%'`
  ).join(' OR ');
  try {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT count(*)::int AS n FROM "${table}" WHERE ${where}`
    );
    const n = Number(rows[0]?.n ?? 0);
    if (n > 0) {
      total += n;
      console.log(`${table}.${column}: ${n} ligne(s)`);
      const samples = await prisma.$queryRawUnsafe(
        `SELECT * FROM "${table}" WHERE ${where} LIMIT 3`
      );
      for (const s of samples) {
        const id = s.id ?? s.key ?? '(no id)';
        const val = String(s[column]).slice(0, 160).replace(/\s+/g, ' ');
        console.log(`   - ${id}: ${val}`);
      }
    }
  } catch (e) {
    // ignore columns we cannot cast
  }
}

console.log(`\nTOTAL lignes contenant un marqueur: ${total}`);
await prisma.$disconnect();
