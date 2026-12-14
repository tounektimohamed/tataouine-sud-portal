import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const MARKER = 'COMPL';
const columns = await prisma.$queryRawUnsafe(`
  SELECT table_name, column_name, data_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND data_type IN ('text','character varying','jsonb','json')
  ORDER BY table_name, column_name
`);

function walk(value, path, out) {
  if (value === null || value === undefined) return;
  if (typeof value === 'string') {
    if (value.toUpperCase().includes(MARKER) || value.includes('COMPLÉTER') || value.includes('À compléter')) {
      out.push({ path, value });
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, `${path}[${i}]`, out));
    return;
  }
  if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k, out);
  }
}

for (const col of columns) {
  const table = col.table_name;
  const column = col.column_name;
  const where = `"${column}"::text LIKE '%À_COMPLÉTER%' OR "${column}"::text LIKE '%COMPLÉTER_TATAOUINE%' OR "${column}"::text LIKE '%�%COMPL%' OR "${column}"::text LIKE '%COMPLÉTER%'`;
  try {
    const rows = await prisma.$queryRawUnsafe(`SELECT * FROM "${table}" WHERE ${where}`);
    for (const row of rows) {
      const id = row.id ?? row.key ?? '(no id)';
      let parsed = row[column];
      if (typeof parsed === 'string' && (parsed.startsWith('{') || parsed.startsWith('['))) {
        try { parsed = JSON.parse(parsed); } catch {}
      }
      const out = [];
      walk(parsed, String(column), out);
      for (const o of out) {
        console.log(`${table} | ${id} | ${o.path} = ${JSON.stringify(o.value)}`);
      }
    }
  } catch (e) {
    // ignore
  }
}

await prisma.$disconnect();
