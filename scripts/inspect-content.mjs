import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';

const prisma = new PrismaClient();
const out = {};

out.pageBlocks = await prisma.pageBlock.findMany({
  include: { page: { select: { slug: true, titleJson: true, templateKey: true } } },
  orderBy: [{ pageId: 'asc' }, { sortOrder: 'asc' }],
});
out.news = await prisma.newsArticle.findMany();
out.agenda = await prisma.agendaEvent.findMany();
out.documents = await prisma.document.findMany();
out.gisLayers = await prisma.gisLayer.findMany();
out.gisPlaces = await prisma.gisPlace.findMany();
out.users = await prisma.user.findMany({
  select: { id: true, username: true, email: true, phone: true, role: true },
});

fs.writeFileSync('scripts/content-dump.json', JSON.stringify(out, null, 2), 'utf8');
console.log('written', Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
await prisma.$disconnect();
