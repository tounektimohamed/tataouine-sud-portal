import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';

const prisma = new PrismaClient();
const lines = [];

const columns = await prisma.$queryRawUnsafe(`
  SELECT table_name, column_name, data_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND data_type IN ('text','character varying','jsonb','json')
  ORDER BY table_name, column_name
`);

for (const col of columns) {
  const table = col.table_name;
  const column = col.column_name;
  try {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT * FROM "${table}" WHERE "${column}"::text LIKE '%COMPLÉTER%'`
    );
    for (const row of rows) {
      const id = row.id ?? row.key ?? '(no id)';
      const value = String(row[column]).replace(/\s+/g, ' ').slice(0, 400);
      lines.push(`${table} | ${id} | ${column} = ${value}`);
    }
  } catch {
    // ignore non-castable columns
  }
}

fs.writeFileSync('scripts/placeholder-report.txt', lines.join('\n'), 'utf8');
console.log('lines', lines.length);
await prisma.$disconnect();
