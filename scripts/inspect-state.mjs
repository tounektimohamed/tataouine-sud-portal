import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';

const prisma = new PrismaClient();
const out = {};

out.settings = await prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
out.council = await prisma.councilMember.findMany();
out.competitions = await prisma.externalCompetition.findMany();
out.creneaux = await prisma.creneauCollecte.findMany({
  include: { quartier: true },
  take: 20,
});
out.femmeRubrics = await prisma.siteSetting.findMany({
  where: { key: { startsWith: 'femmes' } },
});
out.portfolios = await prisma.portfolioFemme.findMany({
  include: { produits: true },
});
out.urgences = await prisma.numeroUrgence.findMany();
const allFaq = await prisma.faqItem.findMany();
out.faqIncomplete = allFaq.filter((item) =>
  JSON.stringify(item.answerJson || {}).includes('COMPLÉTER')
);

fs.writeFileSync('scripts/state-dump.json', JSON.stringify(out, null, 2), 'utf8');
console.log('written', Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Array.isArray(v) ? v.length : 1])));
await prisma.$disconnect();
