import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));

function walk(obj, pathStr, out) {
  if (obj === null || obj === undefined) return;
  if (typeof obj === 'string') {
    if (/COMPL[EÉ]TER|compléter|PLAN_COLLECTE/i.test(obj)) {
      out.push({ path: pathStr, value: obj });
    }
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => walk(v, `${pathStr}[${i}]`, out));
    return;
  }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) walk(v, `${pathStr}.${k}`, out);
  }
}

for (const f of files) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const out = [];
  walk(data, '', out);
  if (out.length) {
    console.log(`\n===== ${f} (${out.length}) =====`);
    for (const o of out) console.log(o.path, '=>', JSON.stringify(o.value));
  }
}
