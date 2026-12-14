import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PrismaClient,
  Role,
  MenuLocation,
  BlockType,
  PublishStatus,
  RequestType,
  RequestStatus,
  PriorityLevel,
  FemmePortfolioStatus,
  FemmeMediaKind,
  FemmeBlockType,
  ConsentementScope,
} from '@prisma/client';
import { FEMME_ACTIVITY_CATEGORY_SEEDS, PLACEHOLDER_TATAOUINE } from '@tataouine/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');
const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function hmacCin(cin: string): string {
  const secret = process.env.CIN_HMAC_SECRET || 'tataouine-dev-cin-hmac-secret-change-in-production';
  return crypto.createHmac('sha256', secret).update(cin).digest('hex');
}

function createSamplePdfBuffer(title: string): Buffer {
  const safeTitle = title.replace(/[^\x20-\x7E]/g, ' ');
  const content = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 120 >>
stream
BT /F1 14 Tf 50 760 Td (Commune de Tataouine Sud - Document Officiel) Tj 0 -24 Td (${safeTitle}) Tj 0 -24 Td ([A_COMPLETER_TATAOUINE_SUD]) Tj ET
endstream
endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000412 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
480
%%EOF`;
  return Buffer.from(content, 'utf-8');
}

async function main() {
  console.log('[seed] Initialisation de la base CMS Commune de Tataouine Sud...');

  // 1. Utilisateurs RBAC
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@tataouine-sud.gov.tn' },
    update: {},
    create: {
      username: 'superadmin',
      email: 'admin@tataouine-sud.gov.tn',
      passwordHash: hashPassword('Admin@2026!'),
      fullName: 'Administrateur Portail Tataouine Sud',
      role: Role.SUPER_ADMIN,
      preferredLocale: 'fr',
      emailVerifiedAt: new Date(),
    },
  });

  const editorUser = await prisma.user.upsert({
    where: { email: 'editeur@tataouine-sud.gov.tn' },
    update: {},
    create: {
      username: 'editeur_cms',
      email: 'editeur@tataouine-sud.gov.tn',
      passwordHash: hashPassword('Editeur@2026!'),
      fullName: 'Éditeur Municipal',
      role: Role.MUNICIPAL_EDITOR,
      preferredLocale: 'fr',
      emailVerifiedAt: new Date(),
    },
  });

  const agentUser = await prisma.user.upsert({
    where: { email: 'agent@tataouine-sud.gov.tn' },
    update: {},
    create: {
      username: 'agent_technique',
      email: 'agent@tataouine-sud.gov.tn',
      passwordHash: hashPassword('Agent@2026!'),
      fullName: 'Agent Technique Municipal',
      role: Role.TECHNICAL_AGENT,
      preferredLocale: 'ar',
      emailVerifiedAt: new Date(),
    },
  });

  const citizenUser = await prisma.user.upsert({
    where: { email: 'citoyen@example.tn' },
    update: {},
    create: {
      username: 'citoyen_demo',
      email: 'citoyen@example.tn',
      passwordHash: hashPassword('Citoyen@2026!'),
      fullName: 'Citoyen Démo Tataouine',
      phone: '',
      cinHash: hmacCin('12345678'),
      role: Role.CITIZEN,
      preferredLocale: 'fr',
      emailVerifiedAt: new Date(),
    },
  });

  // 2. Paramètres globaux CMS (zéro valeur officielle inventée)
  const settingsData = [
    {
      key: 'general',
      description: 'Identité officielle de la Commune de Tataouine Sud',
      valueJson: {
        municipalityName: {
          ar: 'بلدية تطاوين الجنوبية',
          fr: 'Commune de Tataouine Sud',
          en: 'Municipality of Tataouine South',
        },
        portalSubtitle: {
          ar: 'البوابة الرسمية',
          fr: 'Portail Officiel',
          en: 'Official Portal',
        },
        governorateBanner: {
          ar: 'الجمهورية التونسية · وزارة الداخلية · ولاية تطاوين · معتمدية تطاوين الجنوبية',
          fr: "République Tunisienne · Ministère de l'Intérieur · Gouvernorat de Tataouine · Délégation de Tataouine Sud",
          en: 'Republic of Tunisia · Ministry of the Interior · Tataouine Governorate · Tataouine South Delegation',
        },
        logoUrl: '/images/coat-of-arms-tataouine.png',
        copyright: {
          ar: '© 2026 بلدية تطاوين الجنوبية - جميع الحقوق محفوظة',
          fr: '© 2026 Commune de Tataouine Sud — Tous droits réservés',
          en: '© 2026 Municipality of Tataouine South — All rights reserved',
        },
      },
    },
    {
      key: 'contact',
      description: 'Coordonnées administrables dans le CMS',
      valueJson: {
        address: {
          ar: 'مفترق المزطورية 3200، تطاوين',
          fr: 'Déviation Maztouria 3200, Tataouine',
          en: 'Déviation Maztouria 3200, Tataouine [Traduction à valider]',
        },
        phone: '75.862.634 / 75.862.638',
        fax: '75.862.637',
        email: PLACEHOLDER_TATAOUINE,
        workingHours: {
          ar: 'حصص استمرار مصلحة الحالة المدنية: كل يوم سبت 09:00 - 12:00 (بقية الأيام: ' + PLACEHOLDER_TATAOUINE + ')',
          fr: 'Permanence État civil : Samedi 09h00 - 12h00 (Semaine : ' + PLACEHOLDER_TATAOUINE + ')',
          en: 'Civil status Saturday shift: 09:00 - 12:00 (Weekdays: ' + PLACEHOLDER_TATAOUINE + ')',
        },
      },
    },
    {
      key: 'social',
      description: 'Réseaux sociaux officiels',
      valueJson: {
        facebook: PLACEHOLDER_TATAOUINE,
        youtube: PLACEHOLDER_TATAOUINE,
        twitter: PLACEHOLDER_TATAOUINE,
      },
    },
    {
      key: 'mobile_app',
      description: 'Application mobile citoyenne',
      valueJson: {
        androidUrl: PLACEHOLDER_TATAOUINE,
        iosUrl: PLACEHOLDER_TATAOUINE,
        version: PLACEHOLDER_TATAOUINE,
      },
    },
    {
      key: 'gis',
      description: 'Paramètres carte SIG',
      valueJson: {
        centerLat: 32.9297,
        centerLng: 10.4518,
        defaultZoom: 13,
        note: 'Centroïde approximatif région Tataouine — périmètre communal exact : ' + PLACEHOLDER_TATAOUINE,
      },
    },
  ];

  for (const s of settingsData) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { valueJson: s.valueJson, description: s.description },
      create: s,
    });
  }

  // 2b. Enregistrements TER incomplets conservés et clairement marqués « à compléter ».
  // Aucune identité, aucun mandat et aucun calendrier de collecte inventé.
  const councilMembersCount = await prisma.councilMember.count();
  if (councilMembersCount === 0) {
    await prisma.councilMember.create({
      data: {
        fullNameJson: {
          ar: PLACEHOLDER_TATAOUINE,
          fr: PLACEHOLDER_TATAOUINE,
          en: PLACEHOLDER_TATAOUINE,
        },
        roleJson: {
          ar: 'رئيس البلدية / المكلف بالتسيير',
          fr: 'Maire / Président de la délégation spéciale',
          en: 'Mayor / Council President',
        },
        commissionJson: {
          ar: 'المكتب البلدي',
          fr: 'Bureau municipal',
          en: 'Municipal Board',
        },
        mandatePeriod: PLACEHOLDER_TATAOUINE,
        sortOrder: 1,
        isActive: true,
        source: 'SEED_TER_A_COMPLETER',
      },
    });
  }

  await prisma.externalCompetition.upsert({
    where: { refCode: 'CONC-2026-01' },
    update: {},
    create: {
      refCode: 'CONC-2026-01',
      titleJson: {
        ar: 'مناظرة خارجية نموذجية (' + PLACEHOLDER_TATAOUINE + ')',
        fr: 'Concours externe modèle (' + PLACEHOLDER_TATAOUINE + ')',
        en: 'External competition template (' + PLACEHOLDER_TATAOUINE + ')',
      },
      descJson: {
        ar: PLACEHOLDER_TATAOUINE,
        fr: "Espace réservé aux avis de recrutement et concours externes de la Commune de Tataouine Sud (" + PLACEHOLDER_TATAOUINE + ').',
        en: 'Space reserved for recruitment notices and external competitions (' + PLACEHOLDER_TATAOUINE + ').',
      },
      openDate: new Date('2026-12-01T00:00:00Z'),
      closeDate: new Date('2027-01-31T00:00:00Z'),
      isActive: true,
      status: PublishStatus.PUBLISHED,
      source: 'SEED_TER_A_COMPLETER',
    },
  });

  // 3. Menus dynamiques (reproduction fidèle de landing_page.png + arborescence El Aïn)
  await prisma.menuItem.deleteMany({});

  const mainMenuItems = [
    { location: MenuLocation.HEADER_MAIN, labelJson: { ar: 'الاستقبال', fr: 'Accueil', en: 'Home' }, href: '/', icon: 'Home', sortOrder: 1 },
    { location: MenuLocation.HEADER_MAIN, labelJson: { ar: 'الإجراءات', fr: 'Démarches', en: 'Procedures' }, href: '/services/building-permits', icon: 'FileCheck', sortOrder: 2 },
    { location: MenuLocation.HEADER_MAIN, labelJson: { ar: 'الأخبار', fr: 'Actualités', en: 'News' }, href: '/news', icon: 'Newspaper', sortOrder: 3 },
    { location: MenuLocation.HEADER_MAIN, labelJson: { ar: 'فضاء المرأة المنتجة', fr: 'Espace Femmes Entrepreneures', en: 'Women Entrepreneurs' }, href: '/femmes', icon: 'Sparkles', sortOrder: 4 },
    { location: MenuLocation.HEADER_MAIN, labelJson: { ar: 'المشاريع', fr: 'Projets', en: 'Projects' }, href: '/municipality/projects/pai', icon: 'FolderKanban', sortOrder: 5 },
    { location: MenuLocation.HEADER_MAIN, labelJson: { ar: 'الأجندة', fr: 'Agenda', en: 'Agenda' }, href: '/agenda', icon: 'CalendarDays', sortOrder: 6 },
    { location: MenuLocation.HEADER_MAIN, labelJson: { ar: 'الشكاوى', fr: 'Réclamations', en: 'Complaints' }, href: '/services/complaints', icon: 'MessageSquareWarning', sortOrder: 7 },
    { location: MenuLocation.HEADER_MAIN, labelJson: { ar: 'اتصل بنا', fr: 'Contact', en: 'Contact' }, href: '/contact', icon: 'Phone', sortOrder: 8 },
  ];
  for (const m of mainMenuItems) {
    await prisma.menuItem.create({ data: m });
  }

  // Arborescence complète Rubriques (La Municipalité + Relation Citoyen + Services en ligne)
  const rubriquesTree = [
    {
      labelJson: { ar: 'تقديم البلدية', fr: 'Présentation', en: 'Presentation' },
      href: '/municipality/presentation/history',
      sortOrder: 1,
      children: [
        { labelJson: { ar: 'تاريخ المدينة', fr: 'Histoire de la ville', en: 'History of the city' }, href: '/municipality/presentation/history', sortOrder: 1 },
        { labelJson: { ar: 'زيارة المدينة', fr: 'Visite de la ville', en: 'Visiting the city' }, href: '/municipality/presentation/visit', sortOrder: 2 },
        { labelJson: { ar: 'المدينة بالأرقام', fr: 'La ville en chiffres', en: 'The city in numbers' }, href: '/municipality/presentation/key-figures', sortOrder: 3 },
        { labelJson: { ar: 'البناءات والمنشآت البلدية', fr: 'Établissements municipaux', en: 'Municipal buildings' }, href: '/municipality/presentation/buildings', sortOrder: 4 },
        { labelJson: { ar: 'الموقع الجغرافي', fr: 'Situation géographique', en: 'Geographical location' }, href: '/municipality/presentation/location', sortOrder: 5 },
        { labelJson: { ar: 'الحياة الاقتصادية', fr: 'Vie économique', en: 'Economic life' }, href: '/municipality/presentation/economy', sortOrder: 6 },
        { labelJson: { ar: 'التأسيس', fr: 'Création', en: 'Creation' }, href: '/municipality/presentation/creation', sortOrder: 7 },
      ],
    },
    {
      labelJson: { ar: 'الخدمات البلدية', fr: 'Services municipaux', en: 'Municipal services' },
      href: '/municipality/services/civil-status',
      sortOrder: 2,
      children: [
        { labelJson: { ar: 'خدمات الحالة المدنية', fr: "État civil", en: 'Civil status services' }, href: '/municipality/services/civil-status', sortOrder: 1 },
        { labelJson: { ar: 'الخدمات الإدارية العمرانية', fr: 'Administration urbaine', en: 'Urban administration' }, href: '/municipality/services/urban-admin', sortOrder: 2 },
        { labelJson: { ar: 'خدمات الأداءات', fr: 'Prestations & taxes', en: 'Payment & tax services' }, href: '/municipality/services/taxes-payments', sortOrder: 3 },
        { labelJson: { ar: 'الأنشطة التجارية والحرفية', fr: 'Activités commerciales & artisanales', en: 'Commercial & artisanal activities' }, href: '/municipality/services/commercial-activities', sortOrder: 4 },
        { labelJson: { ar: 'خدمات الشؤون الاقتصادية', fr: 'Affaires économiques', en: 'Economic affairs' }, href: '/municipality/services/economic-affairs', sortOrder: 5 },
      ],
    },
    {
      labelJson: { ar: 'الإدارة البلدية', fr: 'Administration', en: 'Administration' },
      href: '/municipality/administration/organization',
      sortOrder: 3,
      children: [
        { labelJson: { ar: 'إرشادات عن البلدية', fr: 'Directives', en: 'Guidelines' }, href: '/municipality/administration/guidelines', sortOrder: 1 },
        { labelJson: { ar: 'المهام الموكلة للبلدية', fr: 'Missions', en: 'Missions' }, href: '/municipality/administration/missions', sortOrder: 2 },
        { labelJson: { ar: 'التنظيم الهيكلي', fr: 'Organigramme', en: 'Organization chart' }, href: '/municipality/administration/organization', sortOrder: 3 },
        { labelJson: { ar: 'الخطط الوظيفية', fr: 'Plans fonctionnels', en: 'Career plans' }, href: '/municipality/administration/career-plans', sortOrder: 4 },
        { labelJson: { ar: 'تنمية الموارد البشرية', fr: 'Ressources humaines', en: 'HR development' }, href: '/municipality/administration/hr-development', sortOrder: 5 },
      ],
    },
    {
      labelJson: { ar: 'المجلس البلدي والمحاضر', fr: 'Conseil & PV des séances', en: 'Council & Minutes' },
      href: '/municipality/council/minutes',
      sortOrder: 4,
      children: [
        { labelJson: { ar: 'محاضر الجلسات', fr: 'PV globaux', en: 'All session minutes' }, href: '/municipality/council/minutes', sortOrder: 1 },
        { labelJson: { ar: 'ألبوم صور الجلسات', fr: 'Album photos', en: 'Photo album' }, href: '/municipality/council/photo-album', sortOrder: 2 },
        { labelJson: { ar: 'أعضاء المجلس البلدي', fr: 'Membres du Conseil municipal', en: 'Council members' }, href: '/municipality/council/members', sortOrder: 3 },
        { labelJson: { ar: 'محاضر الجلسات التمهيدية', fr: 'Séances préparatoires', en: 'Preparatory sessions' }, href: '/municipality/council/minutes/preparatory', sortOrder: 4 },
        { labelJson: { ar: 'محاضر الجلسات العادية', fr: 'Séances ordinaires', en: 'Ordinary sessions' }, href: '/municipality/council/minutes/ordinary', sortOrder: 5 },
        { labelJson: { ar: 'محاضر الجلسات الاستثنائية', fr: 'Séances extraordinaires', en: 'Extraordinary sessions' }, href: '/municipality/council/minutes/extraordinary', sortOrder: 6 },
      ],
    },
    {
      labelJson: { ar: 'المتابعة المالية والمشاريع', fr: 'Finances & Projets', en: 'Finance & Projects' },
      href: '/municipality/finance/budget',
      sortOrder: 5,
      children: [
        { labelJson: { ar: 'الميزانية', fr: 'Budget Municipal', en: 'Municipal budget' }, href: '/municipality/finance/budget', sortOrder: 1 },
        { labelJson: { ar: 'البرنامج الاستثماري التشاركي', fr: 'Investissement participatif', en: 'Participatory investment' }, href: '/municipality/finance/participatory-investment', sortOrder: 2 },
        { labelJson: { ar: 'الحساب المالي', fr: 'Compte financier', en: 'Financial account' }, href: '/municipality/finance/financial-account', sortOrder: 3 },
        { labelJson: { ar: 'نتائج تقييم الأداء', fr: 'Évaluation de performance', en: 'Performance evaluation' }, href: '/municipality/finance/performance-evaluation', sortOrder: 4 },
        { labelJson: { ar: 'البرنامج السنوي للاستثمار (PAI)', fr: 'Programme Annuel Invest. (PAI)', en: 'Annual Investment Program' }, href: '/municipality/projects/pai', sortOrder: 5 },
        { labelJson: { ar: 'متابعة تنفيذ الصفقات', fr: 'Exécution des marchés', en: 'Contracts execution' }, href: '/municipality/projects/contracts-dashboard', sortOrder: 6 },
        { labelJson: { ar: 'التصرف البيئي والاجتماعي', fr: 'Gestion environnementale & sociale', en: 'Environmental & social' }, href: '/municipality/projects/environmental-social', sortOrder: 7 },
        { labelJson: { ar: 'تقدم تنفيذ PAI', fr: 'Avancement du PAI', en: 'PAI progress' }, href: '/municipality/projects/pai-progress', sortOrder: 8 },
      ],
    },
    {
      labelJson: { ar: 'العلاقة مع المواطن والخدمات', fr: 'Relation Citoyen & Services', en: 'Citizen Relations & Services' },
      href: '/citizen-relations/access-to-information',
      sortOrder: 6,
      children: [
        { labelJson: { ar: 'فضاء المرأة المنتجة', fr: 'Espace Femmes Entrepreneures', en: 'Women Entrepreneurs' }, href: '/femmes', sortOrder: 12 },
        { labelJson: { ar: 'النفاذ إلى المعلومة', fr: "Accès à l'information", en: 'Access to information' }, href: '/citizen-relations/access-to-information', sortOrder: 1 },
        { labelJson: { ar: 'تقارير متابعة الشكاوى', fr: 'Rapports suivi plaintes', en: 'Complaint reports' }, href: '/citizen-relations/complaints-reports', sortOrder: 2 },
        { labelJson: { ar: 'التشخيص الفني للطرقات', fr: 'Diagnostic technique des routes', en: 'Roads diagnosis' }, href: '/citizen-relations/roads-diagnosis', sortOrder: 3 },
        { labelJson: { ar: 'التشخيص الفني للشبكات العمومية', fr: 'Diagnostic réseaux publics', en: 'Networks diagnosis' }, href: '/citizen-relations/networks-diagnosis', sortOrder: 4 },
        { labelJson: { ar: 'متابعة رخص البناء', fr: 'Suivi permis de bâtir', en: 'Building permits' }, href: '/services/building-permits', sortOrder: 5 },
        { labelJson: { ar: 'متابعة رخص الكهرباء', fr: 'Raccordements électricité', en: 'Electricity permits' }, href: '/services/electricity-permits', sortOrder: 6 },
        { labelJson: { ar: 'متابعة رخص الماء', fr: 'Raccordements eau', en: 'Water permits' }, href: '/services/water-permits', sortOrder: 7 },
        { labelJson: { ar: 'نظم المعلومات الجغرافية', fr: 'SIG (Carte de la ville)', en: 'GIS Map' }, href: '/services/gis', sortOrder: 8 },
        { labelJson: { ar: 'المناظرات الخارجية', fr: 'Concours externes', en: 'External competitions' }, href: '/services/external-competitions', sortOrder: 9 },
        { labelJson: { ar: 'القرارات البلدية', fr: 'Décisions municipales', en: 'Municipal decisions' }, href: '/news/decisions', sortOrder: 10 },
        { labelJson: { ar: 'البلاغات والإعلانات', fr: 'Communiqués & annonces', en: 'Announcements' }, href: '/news/announcements', sortOrder: 11 },
      ],
    },
  ];

  for (const parent of rubriquesTree) {
    const p = await prisma.menuItem.create({
      data: {
        location: MenuLocation.HEADER_RUBRIQUES,
        labelJson: parent.labelJson,
        href: parent.href,
        sortOrder: parent.sortOrder,
      },
    });
    for (const child of parent.children) {
      await prisma.menuItem.create({
        data: {
          location: MenuLocation.HEADER_RUBRIQUES,
          parentId: p.id,
          labelJson: child.labelJson,
          href: child.href,
          sortOrder: child.sortOrder,
        },
      });
    }
  }

  // Footer colonnes
  const footerCols = [
    { location: MenuLocation.FOOTER_COL_1, labelJson: { ar: 'تاريخ المدينة', fr: 'Histoire de la ville', en: 'City history' }, href: '/municipality/presentation/history', sortOrder: 1 },
    { location: MenuLocation.FOOTER_COL_1, labelJson: { ar: 'أعضاء المجلس البلدي', fr: 'Membres du Conseil', en: 'Council members' }, href: '/municipality/council/members', sortOrder: 2 },
    { location: MenuLocation.FOOTER_COL_1, labelJson: { ar: 'الميزانية البلدية', fr: 'Budget Municipal', en: 'Municipal budget' }, href: '/municipality/finance/budget', sortOrder: 3 },
    { location: MenuLocation.FOOTER_COL_1, labelJson: { ar: 'محاضر الجلسات', fr: 'PV des séances', en: 'Session minutes' }, href: '/municipality/council/minutes', sortOrder: 4 },
    { location: MenuLocation.FOOTER_COL_2, labelJson: { ar: 'رخص البناء', fr: 'Permis de bâtir', en: 'Building permits' }, href: '/services/building-permits', sortOrder: 1 },
    { location: MenuLocation.FOOTER_COL_2, labelJson: { ar: 'تقديم شكوى', fr: 'Déposer une plainte', en: 'Submit complaint' }, href: '/services/complaints', sortOrder: 2 },
    { location: MenuLocation.FOOTER_COL_2, labelJson: { ar: 'النفاذ إلى المعلومة', fr: "Accès à l'information", en: 'Access to info' }, href: '/citizen-relations/access-to-information', sortOrder: 3 },
    { location: MenuLocation.FOOTER_COL_2, labelJson: { ar: 'الخريطة التفاعلية (SIG)', fr: 'Carte interactive (SIG)', en: 'Interactive GIS Map' }, href: '/services/gis', sortOrder: 4 },
    { location: MenuLocation.FOOTER_COL_3, labelJson: { ar: 'بوابة الحكومة التونسية', fr: 'Portail du Gouvernement', en: 'Government Portal' }, href: 'https://www.tunisie.gov.tn/', isExternal: true, sortOrder: 1 },
    { location: MenuLocation.FOOTER_COL_3, labelJson: { ar: 'الجامعة الوطنية للبلديات', fr: 'FNVT', en: 'National Federation (FNVT)' }, href: 'https://fnvt.org/', isExternal: true, sortOrder: 2 },
    { location: MenuLocation.FOOTER_COL_3, labelJson: { ar: 'الرائد الرسمي (JORT)', fr: 'Journal Officiel (JORT)', en: 'Official Journal (JORT)' }, href: 'http://www.iort.gov.tn/', isExternal: true, sortOrder: 3 },
    { location: MenuLocation.FOOTER_COL_3, labelJson: { ar: 'الاستشارة الوطنية', fr: 'Consultation Nationale', en: 'National Consultation' }, href: 'https://www.collectiviteslocales.gov.tn/', isExternal: true, sortOrder: 4 },
    { location: MenuLocation.FOOTER_COL_3, labelJson: { ar: 'البيانات المفتوحة', fr: 'Open Data Tunisie', en: 'Open Data' }, href: 'https://www.data.gov.tn/fr/', isExternal: true, sortOrder: 5 },
    { location: MenuLocation.FOOTER_COL_3, labelJson: { ar: 'وزارة البيئة', fr: "Ministère de l'Environnement", en: 'Ministry of Environment' }, href: 'https://www.environnement.gov.tn/', isExternal: true, sortOrder: 6 },
    { location: MenuLocation.FOOTER_COL_3, labelJson: { ar: 'GSI', fr: 'GSI', en: 'GSI' }, href: 'https://www.web.gsi.com.tn/', isExternal: true, sortOrder: 7 },
  ];
  for (const fc of footerCols) {
    await prisma.menuItem.create({ data: fc });
  }

  // 4. Les 17+ catégories documentaires PDF (correspondance exacte El Aïn)
  const docCategories = [
    { code: 'BUDGET', legacyIdm: 1, parentGroup: 'FINANCE', sortOrder: 1, nameJson: { ar: 'الميزانية', fr: 'Budget Municipal', en: 'Municipal Budget' } },
    { code: 'PERFORMANCE_EVAL', legacyIdm: 2, parentGroup: 'FINANCE', sortOrder: 2, nameJson: { ar: 'نتائج تقييم الأداء', fr: 'Évaluation de performance', en: 'Performance Evaluation' } },
    { code: 'PV_GLOBAL', legacyIdm: 3, parentGroup: 'COUNCIL', sortOrder: 3, nameJson: { ar: 'محاضر الجلسات', fr: 'PV des séances du Conseil', en: 'Council Session Minutes' } },
    { code: 'PV_ORDINARY', legacyIdm: 4, parentGroup: 'COUNCIL', sortOrder: 4, nameJson: { ar: 'محاضر الجلسات العادية', fr: 'PV des séances ordinaires', en: 'Ordinary Session Minutes' } },
    { code: 'PV_PREPARATORY', legacyIdm: 5, parentGroup: 'COUNCIL', sortOrder: 5, nameJson: { ar: 'محاضر الجلسات التمهيدية', fr: 'PV des séances préparatoires', en: 'Preparatory Session Minutes' } },
    { code: 'PV_EXTRAORDINARY', legacyIdm: null, parentGroup: 'COUNCIL', sortOrder: 6, nameJson: { ar: 'محاضر الجلسات الاستثنائية', fr: 'PV des séances extraordinaires', en: 'Extraordinary Session Minutes' } },
    { code: 'FINANCIAL_ACCOUNT', legacyIdm: 6, parentGroup: 'FINANCE', sortOrder: 7, nameJson: { ar: 'الحساب المالي', fr: 'Compte financier', en: 'Financial Account' } },
    { code: 'ENV_SOCIAL_PROG', legacyIdm: 7, parentGroup: 'PROJECTS', sortOrder: 8, nameJson: { ar: 'برنامج التصرف البيئي والاجتماعي', fr: 'Gestion environnementale et sociale', en: 'Environmental & Social Program' } },
    { code: 'PAI', legacyIdm: 8, parentGroup: 'PROJECTS', sortOrder: 9, nameJson: { ar: 'البرنامج السنوي للاستثمار (PAI)', fr: "Programme Annuel d'Investissement (PAI)", en: 'Annual Investment Program (PAI)' } },
    { code: 'PAI_PROGRESS', legacyIdm: 9, parentGroup: 'PROJECTS', sortOrder: 10, nameJson: { ar: 'تقدم تنفيذ PAI', fr: 'Avancement du PAI', en: 'PAI Implementation Progress' } },
    { code: 'PIP', legacyIdm: 11, parentGroup: 'FINANCE', sortOrder: 11, nameJson: { ar: 'البرنامج الاستثماري التشاركي', fr: "Programme d'Investissement Participatif", en: 'Participatory Investment Program' } },
    { code: 'ANNOUNCEMENTS', legacyIdm: 12, parentGroup: 'NEWS', sortOrder: 12, nameJson: { ar: 'البلاغات والإعلانات البلدية', fr: 'Communiqués & Annonces municipales', en: 'Municipal Announcements' } },
    { code: 'DECISIONS', legacyIdm: 13, parentGroup: 'NEWS', sortOrder: 13, nameJson: { ar: 'القرارات البلدية', fr: 'Décisions municipales', en: 'Municipal Decisions' } },
    { code: 'COMPLAINT_REPORTS', legacyIdm: 14, parentGroup: 'CITIZEN_RELATIONS', sortOrder: 14, nameJson: { ar: 'تقارير متابعة الشكاوى', fr: 'Rapports de suivi des plaintes', en: 'Complaint Follow-up Reports' } },
    { code: 'CONTRACTS_DASHBOARD', legacyIdm: 15, parentGroup: 'PROJECTS', sortOrder: 15, nameJson: { ar: 'جدول قيادة متابعة تنفيذ الصفقات', fr: "Tableau de bord d'exécution des marchés", en: 'Contracts Execution Dashboard' } },
    { code: 'NETWORKS_DIAGNOSIS', legacyIdm: 16, parentGroup: 'CITIZEN_RELATIONS', sortOrder: 16, nameJson: { ar: 'التشخيص الفني للشبكات العمومية', fr: 'Diagnostic technique des réseaux publics', en: 'Public Networks Diagnosis' } },
    { code: 'ROADS_DIAGNOSIS', legacyIdm: 17, parentGroup: 'CITIZEN_RELATIONS', sortOrder: 17, nameJson: { ar: 'التشخيص الفني للطرقات', fr: 'Diagnostic technique des routes', en: 'Roads Technical Diagnosis' } },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of docCategories) {
    const saved = await prisma.documentCategory.upsert({
      where: { code: cat.code },
      update: { nameJson: cat.nameJson, legacyIdm: cat.legacyIdm, parentGroup: cat.parentGroup, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryMap[cat.code] = saved.id;
  }

  // 5. Landing Page modulaire 100% pilotée par CMS
  const homePage = await prisma.page.upsert({
    where: { slug: 'home' },
    update: {},
    create: {
      slug: 'home',
      templateKey: 'T1',
      titleJson: {
        ar: 'بلدية تطاوين الجنوبية - البوابة الرسمية',
        fr: 'Commune de Tataouine Sud — Portail Officiel',
        en: 'Municipality of Tataouine South — Official Portal',
      },
      status: PublishStatus.PUBLISHED,
      publishedAt: new Date(),
      authorId: adminUser.id,
    },
  });

  await prisma.pageBlock.deleteMany({ where: { pageId: homePage.id } });
  const homeBlocks = [
    {
      pageId: homePage.id,
      type: BlockType.HERO_BANNER,
      sectionKey: 'hero',
      sortOrder: 1,
      contentJson: {
        kicker: {
          ar: 'ولاية تطاوين · معتمدية تطاوين الجنوبية',
          fr: 'Gouvernorat de Tataouine · Délégation de Tataouine Sud',
          en: 'Tataouine Governorate · Tataouine South Delegation',
        },
        title: {
          ar: 'مرحباً بكم في بوابة بلدية',
          fr: 'Bienvenue sur le portail de la Commune de',
          en: 'Welcome to the portal of',
        },
        highlightedText: {
          ar: 'تطاوين الجنوبية',
          fr: 'Tataouine Sud',
          en: 'Tataouine South',
        },
        subtitle: {
          ar: 'بلدية أقرب إليكم، لحياة يومية أسهل',
          fr: 'Une commune plus proche de vous, pour un quotidien facilité',
          en: 'A municipality closer to you, for an easier daily life',
        },
        backgroundImageUrl: '/images/hero-tataouine.jpg',
        searchPlaceholder: {
          ar: 'ابحث عن خدمة، وثيقة، معلومة...',
          fr: 'Rechercher un service, une information...',
          en: 'Search for a service, document, or info...',
        },
        searchButtonLabel: { ar: 'بحث', fr: 'Rechercher', en: 'Search' },
        ctas: [
          { label: { ar: 'خدمات على الخط', fr: 'Services en ligne', en: 'Online Services' }, href: '/services/building-permits', variant: 'primary' },
          { label: { ar: 'تعرّف على المدينة', fr: 'Découvrir la ville', en: 'Discover the city' }, href: '/municipality/presentation/history', variant: 'secondary' },
        ],
        showGeometricFrieze: true,
      },
    },
    {
      pageId: homePage.id,
      type: BlockType.QUICK_ACCESS_GRID,
      sectionKey: 'quick_access',
      sortOrder: 2,
      contentJson: {
        cards: [
          { id: 'qc-1', title: { ar: 'الإجراءات الإدارية ورخص البناء', fr: 'Démarches & Permis de bâtir', en: 'Administrative & Building Permits' }, href: '/services/building-permits', icon: 'FileText', colorHex: '#0E57CC' },
          { id: 'qc-2', title: { ar: 'النفاذ إلى المعلومة', fr: "Accès à l'information", en: 'Access to Information' }, href: '/citizen-relations/access-to-information', icon: 'Users', colorHex: '#16ABB5' },
          { id: 'qc-3', title: { ar: 'المتابعة المالية والميزانية', fr: 'Suivi financier', en: 'Financial Monitoring' }, href: '/municipality/finance/budget', icon: 'Megaphone', colorHex: '#FD891F' },
          { id: 'qc-4', title: { ar: 'الأجندة والبلاغات البلدية', fr: 'Agenda & Annonces', en: 'Agenda & Announcements' }, href: '/news/announcements', icon: 'CalendarDays', colorHex: '#148B5B' },
          { id: 'qc-5', title: { ar: 'المشاريع والصفقات العمومية', fr: 'Projets & Opportunités', en: 'Projects & Opportunities' }, href: '/municipality/projects/pai', icon: 'Handshake', colorHex: '#7255B3' },
          { id: 'qc-6', title: { ar: 'الشكاوى والقرارات البلدية', fr: 'Plaintes & Décisions', en: 'Complaints & Decisions' }, href: '/services/complaints', icon: 'MessagesSquare', colorHex: '#118CC4' },
        ],
      },
    },
    {
      pageId: homePage.id,
      type: BlockType.NEWS_AGENDA_SPLIT,
      sectionKey: 'news_agenda',
      sortOrder: 3,
      contentJson: {
        newsHeader: { ar: 'أخبار البلدية', fr: 'Actualités', en: 'Municipal News' },
        newsViewAllLabel: { ar: 'عرض كل الأخبار', fr: 'Voir toutes les actualités', en: 'View all news' },
        newsViewAllHref: '/news',
        maxNewsItems: 3,
        agendaHeader: { ar: 'الأجندة البلدية', fr: 'Agenda Communal', en: 'Municipal Agenda' },
        agendaViewAllLabel: { ar: 'عرض كل الأجندة', fr: "Voir tout l'agenda", en: 'View full agenda' },
        agendaViewAllHref: '/agenda',
        maxAgendaItems: 1,
      },
    },
    {
      pageId: homePage.id,
      type: BlockType.KPI_PRESENTATION,
      sectionKey: 'presentation_kpis',
      sortOrder: 4,
      contentJson: {
        title: {
          ar: 'بلدية تطاوين الجنوبية في خدمة المواطن والتنمية المحلية',
          fr: 'Commune de Tataouine Sud, au service du citoyen et du développement',
          en: 'Municipality of Tataouine South, serving citizens and local development',
        },
        description: {
          ar: 'بوابة رقمية موحدة لتقريب الخدمات البلدية وتعزيز الشفافية والحوكمة المحلية في تطاوين الجنوبية.',
          fr: 'Un portail numérique unifié pour rapprocher les services municipaux, renforcer la transparence et accompagner le développement local.',
          en: 'A unified digital portal bringing municipal services closer to citizens and strengthening local transparency.',
        },
        ctaLabel: { ar: 'تاريخ المدينة', fr: 'Histoire de la ville', en: 'History of the city' },
        ctaHref: '/municipality/presentation/history',
        kpis: [
          { key: 'creation_year', label: { ar: 'سنة التأسيس', fr: 'Année de création', en: 'Year established' }, value: '2016', icon: 'Landmark' },
          { key: 'area_km2', label: { ar: 'المساحة (كم²)', fr: 'Superficie km²', en: 'Area (km²)' }, value: '1 864 km²', icon: 'Map' },
          { key: 'housing_count', label: { ar: 'عدد المساكن', fr: 'Nombre de logements', en: 'Housing units' }, value: PLACEHOLDER_TATAOUINE, icon: 'Building2' },
          { key: 'population', label: { ar: 'عدد السكان (2024)', fr: "Nombre d'habitants (2024)", en: 'Population (2024)' }, value: '7 500', icon: 'Users' },
        ],
      },
    },
    {
      pageId: homePage.id,
      type: BlockType.DOCS_SHOWCASE,
      sectionKey: 'transparency_docs',
      sortOrder: 5,
      contentJson: {
        title: { ar: 'الشفافية والمساءلة (الوثائق الرسمية)', fr: 'Transparence & Redevabilité (Documents officiels)', en: 'Transparency & Accountability (Official Documents)' },
        subtitle: { ar: 'الاطلاع على الميزانيات، البرامج الاستثمارية ومحاضر الجلسات', fr: 'Consultez librement les budgets, programmes d’investissement et PV du Conseil', en: 'Access municipal budgets, investment programs and session minutes' },
        viewAllLabel: { ar: 'كل الوثائق PDF', fr: 'Tous les documents PDF', en: 'All PDF documents' },
        viewAllHref: '/municipality/finance/budget',
        categoryCodes: ['BUDGET', 'PIP', 'PAI', 'PV_GLOBAL'],
      },
    },
    {
      pageId: homePage.id,
      type: BlockType.ONLINE_SERVICES,
      sectionKey: 'online_services',
      sortOrder: 6,
      contentJson: {
        title: { ar: 'الخدمات على الخط (دون تنقل)', fr: 'Services en Ligne (Sans déplacement)', en: 'Online Services (Without visiting)' },
        subtitle: { ar: 'تابع ملفاتك البلدية وقدّم شكاواك عن بعد', fr: 'Suivez vos dossiers municipaux et déposez vos réclamations à distance', en: 'Track your municipal applications and file complaints remotely' },
        helpLabel: { ar: 'مساعدة / اتصل بنا', fr: 'Aide / Contact', en: 'Help / Contact' },
        helpHref: '/contact',
        services: [
          { title: { ar: 'متابعة رخص البناء', fr: 'Suivi permis de bâtir', en: 'Building permit tracking' }, subtitle: { ar: 'تتبع مراحل دراسة الملف عبر رقم الملف و ب.ت.و', fr: "Suivez les étapes d'instruction par CIN & N° dossier", en: 'Track application stages using ID & file number' }, href: '/services/building-permits', icon: 'HardHat' },
          { title: { ar: 'الربط بشبكة الكهرباء', fr: 'Raccordements électricité', en: 'Electricity connections' }, subtitle: { ar: 'حالة مطلب الربط بالشبكة الكهربائية', fr: 'État de la demande de raccordement électrique', en: 'Electricity connection permit status' }, href: '/services/electricity-permits', icon: 'Zap' },
          { title: { ar: 'الربط بشبكة الماء', fr: 'Raccordements eau', en: 'Water connections' }, subtitle: { ar: 'حالة مطلب الربط بشبكة المياه', fr: 'État de la demande de raccordement en eau potable', en: 'Water connection permit status' }, href: '/services/water-permits', icon: 'Droplets' },
          { title: { ar: 'تقديم ومتابعة شكوى', fr: 'Dépôt de plainte', en: 'Submit a complaint' }, subtitle: { ar: 'إرسال شكوى مرفقة بالموقع الجغرافي والصورة', fr: 'Signalement géolocalisé avec suivi par numéro', en: 'Geolocated complaint with tracking number' }, href: '/services/complaints', icon: 'AlertCircle' },
          { title: { ar: 'نظم المعلومات الجغرافية (SIG)', fr: 'SIG (Plan interactif)', en: 'GIS Interactive Map' }, subtitle: { ar: 'خريطة المدينة والشبكات والمشاريع', fr: 'Carte communale des infrastructures et projets', en: 'Municipal infrastructure & project map' }, href: '/services/gis', icon: 'MapPin' },
        ],
      },
    },
    {
      pageId: homePage.id,
      type: BlockType.SPACES_MOBILE_BANNER,
      sectionKey: 'spaces_mobile',
      sortOrder: 7,
      contentJson: {
        spacesTitle: { ar: 'الفضاءات البلدية والتطبيقة الجوالة', fr: 'Espaces Municipaux & Application Mobile', en: 'Municipal Spaces & Mobile App' },
        spaces: [
          { title: { ar: 'فضاء المرأة المنتجة', fr: 'Espace Femmes Entrepreneures', en: 'Women Entrepreneurs' }, description: { ar: 'دليل المنتجات والأنشطة النسائية بالبلدية', fr: 'Annuaire des produits et savoir-faire des femmes entrepreneures', en: 'Directory of women-led products and know-how' }, href: '/femmes', icon: 'Sparkles' },
          { title: { ar: 'فضاء الجمعيات', fr: 'Espace Associations', en: 'Associations Space' }, description: { ar: 'الشراكة مع المجتمع المدني', fr: 'Partenariat avec la société civile', en: 'Civil society partnership' }, href: '/news/announcements', icon: 'UsersRound' },
          { title: { ar: 'فضاء النظافة', fr: 'Espace Propreté', en: 'Cleanliness Space' }, description: { ar: 'العناية بالمحيط ونظافة الأحياء', fr: 'Salubrité publique et cadre de vie', en: 'Urban hygiene & environment' }, href: '/services/complaints', icon: 'Sparkles' },
          { title: { ar: 'طلبات العروض والبلاغات', fr: "Appels d'offres & Annonces", en: 'Tenders & Notices' }, description: { ar: 'الصفقات العمومية والمناظرات', fr: 'Marchés publics et concours', en: 'Public tenders & competitions' }, href: '/news/announcements', icon: 'FileSpreadsheet' },
          { title: { ar: 'تقديم شكوى', fr: 'Déposer une plainte', en: 'File a complaint' }, description: { ar: 'تفاعل مباشر مع المصالح الفنية', fr: 'Intervention rapide des services techniques', en: 'Direct technical service routing' }, href: '/services/complaints', icon: 'MessageSquarePlus' },
        ],
        mobileApp: {
          title: { ar: 'البلدية في جيبك', fr: 'La commune dans votre poche', en: 'The municipality in your pocket' },
          subtitle: { ar: 'حمّل تطبيقة بلدية تطاوين الجنوبية للبقاء على اطلاع دائم', fr: "Téléchargez l'application officielle pour suivre vos démarches", en: 'Download the official app to stay updated' },
          badgeLabel: { ar: 'متوفر على Google Play', fr: 'Disponible sur Google Play', en: 'Available on Google Play' },
          downloadHref: '',
        },
      },
    },
  ];
  for (const b of homeBlocks) {
    await prisma.pageBlock.create({ data: b });
  }

  // 6. Pages institutionnelles CMS couvrant toutes les rubriques El Aïn
  const institutionalPages: Array<{ slug: string; templateKey: string; title: { ar: string; fr: string; en: string }; parent: string }> = [
    { slug: 'municipality/presentation/history', templateKey: 'T4', parent: 'La Municipalité', title: { ar: 'تاريخ المدينة', fr: 'Histoire de la ville', en: 'History of the city' } },
    { slug: 'municipality/presentation/visit', templateKey: 'T4', parent: 'La Municipalité', title: { ar: 'زيارة المدينة', fr: 'Visite de la ville', en: 'Visiting the city' } },
    { slug: 'municipality/presentation/key-figures', templateKey: 'T5', parent: 'La Municipalité', title: { ar: 'المدينة بالأرقام', fr: 'La ville en chiffres', en: 'The city in numbers' } },
    { slug: 'municipality/presentation/buildings', templateKey: 'T4', parent: 'La Municipalité', title: { ar: 'البناءات والمنشآت البلدية', fr: 'Établissements municipaux', en: 'Municipal buildings' } },
    { slug: 'municipality/presentation/location', templateKey: 'T4', parent: 'La Municipalité', title: { ar: 'الموقع الجغرافي', fr: 'Situation géographique', en: 'Geographical location' } },
    { slug: 'municipality/presentation/economy', templateKey: 'T4', parent: 'La Municipalité', title: { ar: 'الحياة الاقتصادية', fr: 'Vie économique', en: 'Economic life' } },
    { slug: 'municipality/presentation/creation', templateKey: 'T4', parent: 'La Municipalité', title: { ar: 'التأسيس', fr: 'Création de la commune', en: 'Creation of the municipality' } },
    { slug: 'municipality/services/civil-status', templateKey: 'T4', parent: 'Services municipaux', title: { ar: 'خدمات الحالة المدنية', fr: 'État civil', en: 'Civil status services' } },
    { slug: 'municipality/services/urban-admin', templateKey: 'T4', parent: 'Services municipaux', title: { ar: 'الخدمات الإدارية العمرانية', fr: 'Administration urbaine', en: 'Urban administration' } },
    { slug: 'municipality/services/taxes-payments', templateKey: 'T4', parent: 'Services municipaux', title: { ar: 'خدمات الأداءات والرسوم', fr: 'Prestations & taxes', en: 'Payment & taxes' } },
    { slug: 'municipality/services/commercial-activities', templateKey: 'T4', parent: 'Services municipaux', title: { ar: 'الأنشطة التجارية والحرفية', fr: 'Activités commerciales et artisanales', en: 'Commercial and artisanal activities' } },
    { slug: 'municipality/services/economic-affairs', templateKey: 'T4', parent: 'Services municipaux', title: { ar: 'خدمات الشؤون الاقتصادية', fr: 'Affaires économiques', en: 'Economic affairs' } },
    { slug: 'municipality/administration/guidelines', templateKey: 'T4', parent: 'Administration', title: { ar: 'إرشادات عن البلدية', fr: 'Directives sur la municipalité', en: 'Guidelines' } },
    { slug: 'municipality/administration/missions', templateKey: 'T4', parent: 'Administration', title: { ar: 'المهام الموكلة للبلدية', fr: 'Missions confiées à la municipalité', en: 'Municipal missions' } },
    { slug: 'municipality/administration/organization', templateKey: 'T4', parent: 'Administration', title: { ar: 'التنظيم الهيكلي', fr: 'Organigramme administratif', en: 'Structural organization' } },
    { slug: 'municipality/administration/career-plans', templateKey: 'T4', parent: 'Administration', title: { ar: 'الخطط الوظيفية', fr: 'Plans fonctionnels', en: 'Career plans' } },
    { slug: 'municipality/administration/hr-development', templateKey: 'T4', parent: 'Administration', title: { ar: 'تنمية الموارد البشرية', fr: 'Ressources humaines', en: 'HR development' } },
    { slug: 'citizen-relations/access-to-information', templateKey: 'T4', parent: 'Relation Citoyen', title: { ar: 'النفاذ إلى المعلومة', fr: "Accès à l'information", en: 'Access to information' } },
  ];

  for (const ip of institutionalPages) {
    const existing = await prisma.page.findUnique({ where: { slug: ip.slug } });
    if (!existing) {
      const created = await prisma.page.create({
        data: {
          slug: ip.slug,
          templateKey: ip.templateKey,
          titleJson: ip.title,
          breadcrumbParent: ip.parent,
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
          authorId: adminUser.id,
        },
      });
      if (ip.templateKey === 'T5') {
        await prisma.pageBlock.create({
          data: {
            pageId: created.id,
            type: BlockType.DATA_TABLE,
            sectionKey: 'main_content',
            sortOrder: 1,
            contentJson: {
              title: ip.title,
              columns: [
                { ar: 'المؤشر', fr: 'Indicateur', en: 'Indicator' },
                { ar: 'القيمة الرسمية', fr: 'Valeur officielle', en: 'Official value' },
              ],
              rows: [],
            },
          },
        });
      }
    }
  }

  // 7. Actualités & Agenda Communal (fidèles à landing_page.png)
  await prisma.newsArticle.upsert({
    where: { slug: 'tataouine-sud-developpement-local-2026' },
    update: {},
    create: {
      slug: 'tataouine-sud-developpement-local-2026',
      category: 'COMMUNE',
      titleJson: {
        ar: 'بلدية تطاوين الجنوبية تواصل جهودها من أجل إقليم ديناميكي',
        fr: 'La Commune de Tataouine Sud poursuit ses efforts pour un territoire dynamique',
        en: 'Municipality of Tataouine South continues its efforts for a dynamic territory',
      },
      excerptJson: {
        ar: 'في إطار برنامج التنمية المحلية، تعمل البلدية على تحسين الخدمات وتعزيز جودة حياة المواطنين.',
        fr: 'Dans le cadre de son programme de développement local, la commune œuvre pour améliorer les services et renforcer la qualité de vie des citoyens.',
        en: 'As part of its local development program, the municipality works to improve services and enhance citizen quality of life.',
      },
      bodyJson: {
        ar: 'تعمل مصالح بلدية تطاوين الجنوبية على تطوير البنية التحتية والخدمات الرقمية.',
        fr: 'Les services de la Commune de Tataouine Sud poursuivent les actions de proximité et de modernisation des démarches administratives.',
        en: 'Municipal services in Tataouine South continue local proximity and service modernization efforts.',
      },
      isFeatured: true,
      status: PublishStatus.PUBLISHED,
      publishedAt: new Date('2026-12-14T09:00:00Z'),
      authorId: editorUser.id,
    },
  });

  await prisma.agendaEvent.upsert({
    where: { slug: 'camp-hiver-foyer-taib-el-mahiri-2026' },
    update: {},
    create: {
      slug: 'camp-hiver-foyer-taib-el-mahiri-2026',
      titleJson: {
        ar: 'المخيم الشتوي بدار الشباب الطيب المهيري',
        fr: 'Camp d’hiver du Foyer Taib El-Mahiri',
        en: 'Winter Camp at Taib El-Mahiri Youth Center',
      },
      descJson: {
        ar: 'نشاط شبابي وثقافي ببلدية تطاوين الجنوبية.',
        fr: 'Activité culturelle et jeunesse organisée à Tataouine Sud.',
        en: 'Youth and cultural event hosted in Tataouine South.',
      },
      locationJson: { ar: 'تطاوين الجنوبية', fr: 'Tataouine Sud', en: 'Tataouine South' },
      startDate: new Date('2026-12-24T09:00:00Z'),
      endDate: new Date('2026-12-26T17:00:00Z'),
      priceLabel: '45 DT',
      category: 'JEUNESSE',
      status: PublishStatus.PUBLISHED,
    },
  });

  // 8. Documents PDF de démonstration (stockés localement dans ./storage/pdfs)
  const storageBase = process.env.STORAGE_LOCAL_DIR || path.join(repoRoot, 'storage');
  const storageDir = path.join(storageBase, 'pdfs');
  fs.mkdirSync(storageDir, { recursive: true });

  const sampleDocs = [
    { code: 'BUDGET', ref: 'BUD-2026-001', title: { ar: 'مشروع الميزانية البلدية 2026', fr: 'Budget Municipal 2026 (Modèle CMS)', en: 'Municipal Budget 2026 (CMS Template)' }, year: 2026 },
    { code: 'PIP', ref: 'PIP-2026-001', title: { ar: 'البرنامج الاستثماري التشاركي', fr: "Programme d'Investissement Participatif", en: 'Participatory Investment Program' }, year: 2026 },
    { code: 'PAI', ref: 'PAI-2026-001', title: { ar: 'البرنامج السنوي للاستثمار (PAI)', fr: "Programme Annuel d'Investissement (PAI)", en: 'Annual Investment Program (PAI)' }, year: 2026 },
    { code: 'PV_GLOBAL', ref: 'PV-2026-001', title: { ar: 'محضر جلسة المجلس البلدي', fr: 'PV de séance du Conseil municipal', en: 'Municipal Council Session Minutes' }, year: 2026 },
    { code: 'DECISIONS', ref: 'DEC-2026-001', title: { ar: 'قرار بلدي نموذجي', fr: 'Décision municipale (Modèle CMS)', en: 'Municipal Decision (CMS Template)' }, year: 2026 },
    { code: 'ANNOUNCEMENTS', ref: 'ANN-2026-001', title: { ar: 'بلاغ بلدي للعموم', fr: 'Communiqué municipal (Modèle CMS)', en: 'Municipal Announcement (CMS Template)' }, year: 2026 },
  ];

  for (const d of sampleDocs) {
    const existingDoc = await prisma.document.findFirst({ where: { referenceCode: d.ref } });
    if (!existingDoc) {
      const pdfBuf = createSamplePdfBuffer(d.title.fr);
      const sha256 = crypto.createHash('sha256').update(pdfBuf).digest('hex');
      const fileName = `${d.ref.toLowerCase()}.pdf`;
      const absPath = path.join(storageDir, fileName);
      fs.writeFileSync(absPath, pdfBuf);

      const media = await prisma.mediaAsset.upsert({
        where: { sha256 },
        update: {},
        create: {
          fileName,
          originalName: fileName,
          mimeType: 'application/pdf',
          sizeBytes: pdfBuf.length,
          sha256,
          storagePath: `pdfs/${fileName}`,
        },
      });

      await prisma.document.create({
        data: {
          categoryId: categoryMap[d.code],
          mediaId: media.id,
          referenceCode: d.ref,
          titleJson: d.title,
          summaryJson: {
            ar: 'وثيقة رسمية منشورة من طرف البلدية.',
            fr: 'Document officiel publié par la municipalité.',
            en: 'Official document published by the municipality.',
          },
          fiscalYear: d.year,
          publishedDate: new Date('2026-12-01T00:00:00Z'),
          status: PublishStatus.PUBLISHED,
          uploaderId: adminUser.id,
        },
      });
    }
  }

  // 9. Couche SIG
  await prisma.gisLayer.upsert({
    where: { code: 'MUNICIPAL_CENTROID' },
    update: {},
    create: {
      code: 'MUNICIPAL_CENTROID',
      nameJson: {
        ar: 'نقطة مرجعية - تطاوين الجنوبية',
        fr: 'Point de référence — Tataouine Sud',
        en: 'Reference point — Tataouine South',
      },
      colorHex: '#02346D',
      sortOrder: 1,
      geoJsonData: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {
              name: 'Commune de Tataouine Sud',
              note: 'Point de référence municipal.',
            },
            geometry: { type: 'Point', coordinates: [10.4518, 32.9297] },
          },
        ],
      },
    },
  });

  // 9b. Catégories SIG & Endroits géolocalisés administrables
  const gisCategoriesData = [
    {
      code: 'MUNICIPAL_ADMIN',
      nameJson: { ar: 'مقرات وإدارات بلدية', fr: 'Administration & Services', en: 'Municipal Administration' },
      colorHex: '#02346D',
      badgeLabel: '🏛️',
      sortOrder: 1,
    },
    {
      code: 'GREEN_SPACES',
      nameJson: { ar: 'مساحات خضراء وحدائق', fr: 'Espaces verts & Parcs', en: 'Green Spaces & Parks' },
      colorHex: '#148B5B',
      badgeLabel: '🌳',
      sortOrder: 2,
    },
    {
      code: 'CLEANLINESS',
      nameJson: { ar: 'النظافة والبيئة', fr: 'Propreté & Environnement', en: 'Cleanliness & Environment' },
      colorHex: '#16ABB5',
      badgeLabel: '♻️',
      sortOrder: 3,
    },
    {
      code: 'INFRASTRUCTURE',
      nameJson: { ar: 'البنية التحتية والطرقات', fr: 'Voirie & Infrastructures', en: 'Roads & Infrastructure' },
      colorHex: '#FD891F',
      badgeLabel: '🚧',
      sortOrder: 4,
    },
    {
      code: 'YOUTH_CULTURE',
      nameJson: { ar: 'منشآت شبابية وثقافية', fr: 'Équipements Jeunesse & Culture', en: 'Youth & Culture Facilities' },
      colorHex: '#7255B3',
      badgeLabel: '🎭',
      sortOrder: 5,
    },
  ];

  const gisCategoryMap: Record<string, string> = {};
  for (const gc of gisCategoriesData) {
    const savedCat = await prisma.gisCategory.upsert({
      where: { code: gc.code },
      update: { nameJson: gc.nameJson, colorHex: gc.colorHex, badgeLabel: gc.badgeLabel, sortOrder: gc.sortOrder },
      create: gc,
    });
    gisCategoryMap[gc.code] = savedCat.id;
  }

  const existingPlacesCount = await prisma.gisPlace.count();
  if (existingPlacesCount === 0) {
    await prisma.gisPlace.create({
      data: {
        categoryId: gisCategoryMap['MUNICIPAL_ADMIN'],
        nameJson: {
          ar: 'موقع مرجعي — بلدية تطاوين الجنوبية',
          fr: 'Point de référence — Commune de Tataouine Sud',
          en: 'Reference point — Municipality of Tataouine South',
        },
        descriptionJson: {
          ar: 'الموقع المرجعي للبلدية على الخريطة.',
          fr: 'Point de référence de la municipalité sur la carte.',
          en: 'Municipality reference point on the map.',
        },
        addressJson: { ar: '', fr: '', en: '' },
        latitude: 32.9297,
        longitude: 10.4518,
        googleMapsUrl: 'https://www.google.com/maps?q=32.9297,10.4518',
        isVisible: true,
      },
    });
  }

  // 10. Demandes citoyennes de démonstration (Permis de bâtir + Plainte géolocalisée)
  await prisma.citizenRequest.upsert({
    where: { trackingNumber: 'TAT-2026-000001' },
    update: {},
    create: {
      trackingNumber: 'TAT-2026-000001',
      type: RequestType.BUILDING_PERMIT,
      status: RequestStatus.UNDER_REVIEW,
      priority: PriorityLevel.MEDIUM,
      ownerUserId: citizenUser.id,
      applicantName: 'Citoyen Démo Tataouine',
      cinHash: hmacCin('12345678'),
      cinMasked: '****5678',
      subject: 'Demande de permis de bâtir — Lotissement démonstration',
      description: 'Dossier modèle pour démonstration du suivi en ligne par CIN et numéro de dossier.',
      address: 'Tataouine Sud',
      assignedAgentId: agentUser.id,
      steps: {
        create: [
          {
            toStatus: RequestStatus.SUBMITTED,
            publicNoteJson: {
              ar: 'تم إيداع الملف بنجاح لدى مكتب الضبط.',
              fr: "Dossier déposé et enregistré au bureau d'ordre.",
              en: 'Application submitted and registered.',
            },
          },
          {
            fromStatus: RequestStatus.SUBMITTED,
            toStatus: RequestStatus.UNDER_REVIEW,
            actorId: agentUser.id,
            publicNoteJson: {
              ar: 'الملف قيد الدرس الفني لدى اللجنة المختصة.',
              fr: "Dossier en cours d'instruction par la commission technique.",
              en: 'Application under technical review.',
            },
          },
        ],
      },
    },
  });

  await prisma.citizenRequest.upsert({
    where: { trackingNumber: 'TAT-2026-000002' },
    update: {},
    create: {
      trackingNumber: 'TAT-2026-000002',
      type: RequestType.COMPLAINT,
      status: RequestStatus.SUBMITTED,
      priority: PriorityLevel.HIGH,
      applicantName: 'Signalement Citoyen Démo',
      subject: 'Éclairage public défectueux sur avenue principale',
      description: 'Deux lampadaires sont éteints depuis trois jours au niveau du carrefour principal, causant un manque de visibilité la nuit.',
      address: 'Tataouine Sud',
      latitude: 32.9297,
      longitude: 10.4518,
      steps: {
        create: [
          {
            toStatus: RequestStatus.SUBMITTED,
            publicNoteJson: {
              ar: 'تم تسجيل الشكوى وإحالتها للفرز.',
              fr: 'Réclamation enregistrée et transmise pour triage.',
              en: 'Complaint registered and queued for triage.',
            },
          },
        ],
      },
    },
  });

  console.log('[seed] Initialisation des traductions UI dynamiques...');
  const uiTranslations = [
    { key: 'citizenSpace', group: 'header', valueJson: { ar: 'فضاء المواطن', fr: 'Espace Citoyen', en: 'Citizen Space' } },
    { key: 'trackFile', group: 'header', valueJson: { ar: 'متابعة ملفي', fr: 'Suivre mon dossier', en: 'Track My File' } },
    { key: 'rubriques', group: 'header', valueJson: { ar: 'الأقسام', fr: 'Rubriques', en: 'Sections' } },
    { key: 'login', group: 'auth', valueJson: { ar: 'الدخول', fr: 'Connexion', en: 'Log in' } },
    { key: 'register', group: 'auth', valueJson: { ar: 'إشتراك', fr: 'Inscription', en: 'Register' } },
    { key: 'logout', group: 'auth', valueJson: { ar: 'تسجيل الخروج', fr: 'Déconnexion', en: 'Sign out' } },
    { key: 'adminConsole', group: 'header', valueJson: { ar: 'لوحة التحكم CMS', fr: 'Console CMS', en: 'CMS Console' } },
    { key: 'loading', group: 'common', valueJson: { ar: 'جاري التحميل...', fr: 'Chargement...', en: 'Loading...' } },
    { key: 'noResults', group: 'common', valueJson: { ar: 'لا توجد نتائج.', fr: 'Aucun résultat trouvé.', en: 'No results found.' } },
    { key: 'downloadPdf', group: 'documents', valueJson: { ar: 'تحميل PDF', fr: 'Télécharger PDF', en: 'Download PDF' } },
    { key: 'allYears', group: 'documents', valueJson: { ar: 'كل السنوات', fr: 'Toutes les années', en: 'All years' } },
    { key: 'searchDocs', group: 'documents', valueJson: { ar: 'البحث عن وثيقة...', fr: 'Rechercher un document...', en: 'Search documents...' } },
    { key: 'submit', group: 'common', valueJson: { ar: 'إرسال', fr: 'Envoyer', en: 'Submit' } },
    { key: 'cinLabel', group: 'services', valueJson: { ar: 'رقم بطاقة التعريف (8 أرقام)', fr: 'Numéro CIN (8 chiffres)', en: 'National ID (8 digits)' } },
    { key: 'trackingLabel', group: 'services', valueJson: { ar: 'رقم الملف', fr: 'Numéro de dossier', en: 'Tracking Number' } },
    { key: 'checkStatus', group: 'services', valueJson: { ar: 'متابعة الحالة', fr: 'Vérifier le statut', en: 'Check Status' } },
    { key: 'readMore', group: 'news', valueJson: { ar: 'إقرأ المزيد', fr: 'Lire la suite', en: 'Read more' } },
    { key: 'noNews', group: 'news', valueJson: { ar: 'لا توجد أخبار منشورة حالياً.', fr: 'Aucune actualité publiée pour le moment.', en: 'No news published yet.' } },
    { key: 'noEvents', group: 'agenda', valueJson: { ar: 'لا توجد تظاهرات مبرمجة حالياً.', fr: 'Aucun événement programmé.', en: 'No upcoming events.' } },
    { key: 'noPhotos', group: 'council', valueJson: { ar: 'لا توجد صور منشورة حالياً — قابلة للإدارة من لوحة التحكم.', fr: 'Aucune photo publiée pour le moment — administrable depuis le CMS.', en: 'No photos published yet — managed in CMS.' } },
    { key: 'pageDraftNotice', group: 'pages', valueJson: { ar: 'المحتوى قيد التحرير في نظام إدارة المحتوى', fr: 'Contenu en cours de rédaction CMS', en: 'Content being drafted in CMS' } },
    { key: 'municipalityCol', group: 'footer', valueJson: { ar: 'البلدية', fr: 'La Municipalité', en: 'Municipality' } },
    { key: 'servicesCol', group: 'footer', valueJson: { ar: 'الخدمات البلدية', fr: 'Services Municipaux', en: 'Municipal Services' } },
    { key: 'usefulLinksCol', group: 'footer', valueJson: { ar: 'روابط مفيدة', fr: 'Liens Utiles', en: 'Useful Links' } },
    { key: 'contactCol', group: 'footer', valueJson: { ar: 'بيانات الاتصال', fr: 'Coordonnées', en: 'Contact Info' } },
    { key: 'backHome', group: 'common', valueJson: { ar: 'العودة إلى الاستقبال', fr: "Retour à l'accueil", en: 'Back to home' } },
  ];

  for (const tr of uiTranslations) {
    await prisma.uiTranslation.upsert({
      where: { key: tr.key },
      update: { group: tr.group, valueJson: tr.valueJson },
      create: { ...tr, source: 'seed_system_ui' },
    });
  }

  // ============================================================
  // 11. PHASE 3 QUATER — Espace Femmes Entrepreneures
  // ============================================================
  console.log('[seed] Initialisation de l’Espace Femmes Entrepreneures (Phase 3 QUATER)...');

  const femmeCategoryMap: Record<string, string> = {};
  for (const category of FEMME_ACTIVITY_CATEGORY_SEEDS) {
    const saved = await prisma.categorieActivite.upsert({
      where: { code: category.code },
      update: {},
      create: {
        code: category.code,
        nameJson: category.nameJson,
        descriptionJson: category.descriptionJson,
        icon: category.icon,
        sortOrder: category.sortOrder,
        source: 'SEED_CAHIER_CHARGES',
      },
    });
    femmeCategoryMap[category.code] = saved.id;
  }

  const femmeRubricTexts = [
    {
      key: 'femmesSpace.intro',
      description: 'Texte de présentation de l’Espace Femmes Entrepreneures (AR/FR/EN)',
      valueJson: {
        ar:
          'فضاء مخصص للنساء المنتجات ببلدية تطاوين الجنوبية: المنتجات الفلاحية، الصناعات التقليدية، الخياطة والنسيج، الطبخ ومنتجات الأرض. تُنشر الصفحات بعد موافقة الفريق البلدي. معلومات محلية إضافية: ' +
          PLACEHOLDER_TATAOUINE,
        fr:
          "Espace dédié aux femmes entrepreneures de la Commune de Tataouine Sud : produits agricoles, artisanat traditionnel, couture et tissage, cuisine et produits du terroir. Les pages sont publiées après validation par l'équipe municipale. Informations locales complémentaires : " +
          PLACEHOLDER_TATAOUINE,
        en:
          'Space dedicated to women entrepreneurs of Tataouine South Municipality: farm produce, traditional crafts, sewing and weaving, cooking and local terroir products. Pages are published after validation by the municipal team. Additional local information: ' +
          PLACEHOLDER_TATAOUINE,
      },
    },
    {
      key: 'femmesSpace.terms',
      description: 'Conditions d’utilisation de l’Espace Femmes Entrepreneures (AR/FR/EN)',
      valueJson: {
        ar:
          'شروط استخدام الفضاء: تقديم معلومات صحيحة، احترام حقوق الآخرين، الموافقة الصريحة على نشر البيانات، وعدم نشر محتوى مخالف للقانون. المراجع القانونية المحلية: ' +
          PLACEHOLDER_TATAOUINE,
        fr:
          "Conditions d'utilisation : fournir des informations exactes, respecter les droits d'autrui, consentir explicitement à la publication des données et ne pas publier de contenu contraire à la loi. Références juridiques locales : " +
          PLACEHOLDER_TATAOUINE,
        en:
          'Terms of use: provide accurate information, respect the rights of others, give explicit consent to publish data and do not publish unlawful content. Local legal references: ' +
          PLACEHOLDER_TATAOUINE,
      },
    },
    {
      key: 'femmesSpace.charter',
      description: 'Charte de l’Espace Femmes Entrepreneures (AR/FR/EN)',
      valueJson: {
        ar:
          'ميثاق الفضاء: الأصالة والاحترام، عدم نشر صور أو أرقام دون موافقة، إمكانية إخفاء الاتصال أو حذف الصفحة في أي وقت، ومراجعة بلدية قبل النشر. مصادقة المجلس البلدي: ' +
          PLACEHOLDER_TATAOUINE,
        fr:
          "Charte de l'espace : authenticité et respect, aucune photo ou coordonnée publiée sans accord, possibilité de masquer ses contacts ou de supprimer sa page à tout moment, et validation municipale avant publication. Approbation du conseil municipal : " +
          PLACEHOLDER_TATAOUINE,
        en:
          'Space charter: authenticity and respect, no photo or contact published without consent, ability to hide contacts or delete the page at any time, and municipal validation before publication. Municipal council approval: ' +
          PLACEHOLDER_TATAOUINE,
      },
    },
    {
      key: 'femmesSpace.consentText',
      description: 'Texte de consentement explicite affiché aux porteuses de portfolio (AR/FR/EN)',
      valueJson: {
        ar: `أوافق صراحة على نشر اسمي أو اسم نشاطي، نبذتي، صوري ومنتجاتي ومعلومات الاتصال التي أختار إظهارها على بوابة بلدية تطاوين الجنوبية. يمكنني إخفاء اتصالاتي أو تعديل صفحتي أو حذفها في أي وقت.`,
        fr: `J'accepte expressément la publication de mon nom ou nom d'activité, de ma biographie, de mes photos, de mes produits et des coordonnées que je choisis d'afficher sur le portail de la Commune de Tataouine Sud. Je peux masquer mes contacts, modifier ou supprimer ma page à tout moment.`,
        en: `I expressly consent to the publication of my name or business name, biography, photos, products and the contact details I choose to display on the Tataouine South Municipality portal. I can hide my contacts, edit or delete my page at any time.`,
      },
    },
  ];

  for (const setting of femmeRubricTexts) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: { ...setting, source: 'SEED_CAHIER_CHARGES' },
    });
  }

  // Porteuse de démonstration : portfolio clairement marqué DÉMO et supprimable en un clic.
  const demoOwner = await prisma.user.upsert({
    where: { email: 'porteuse.demo@example.tn' },
    update: {},
    create: {
      username: 'porteuse_demo',
      email: 'porteuse.demo@example.tn',
      passwordHash: hashPassword('DemoPorteuse@2026!'),
      fullName: 'Porteuse Démo (DÉMO)',
      role: Role.PORTFOLIO_OWNER,
      preferredLocale: 'ar',
      emailVerifiedAt: new Date(),
    },
  });

  const demoQuartier = await prisma.quartier.findFirst({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  const demoPortfolios = [
    {
      slug: 'demo-atelier-couture',
      publicName: 'DÉMO — Atelier de couture (donnée de démonstration)',
      activityNameJson: {
        ar: 'ورشة خياطة (بيانات تجريبية)',
        fr: 'Atelier de couture (démonstration)',
        en: 'Sewing workshop (demo)',
      },
      bioJson: {
        ar: 'صفحة تجريبية لعرض شكل فضاء المرأة المنتجة. البيانات ليست حقيقية وقابلة للحذف بنقرة واحدة. ' + PLACEHOLDER_TATAOUINE,
        fr: "Page de démonstration illustrant le fonctionnement de l'Espace Femmes Entrepreneures. Les données ne sont pas réelles et sont supprimables en un clic. " + PLACEHOLDER_TATAOUINE,
        en: 'Demo page illustrating how the Women Entrepreneurs space works. Data is not real and can be deleted in one click. ' + PLACEHOLDER_TATAOUINE,
      },
      savoirFaireJson: {
        ar: 'خياطة تقليدية وتطريز (نموذج تجريبي).',
        fr: 'Couture traditionnelle et broderie (exemple de démonstration).',
        en: 'Traditional sewing and embroidery (demo example).',
      },
      categoryId: femmeCategoryMap.COUTURE_TISSAGE,
      isFeatured: true,
      products: [
        {
          nameJson: { ar: 'منتج تجريبي 1', fr: 'Produit démo 1', en: 'Demo product 1' },
          descriptionJson: { ar: 'وصف تجريبي.', fr: 'Description de démonstration.', en: 'Demo description.' },
          priceLabel: PLACEHOLDER_TATAOUINE,
          sortOrder: 1,
        },
        {
          nameJson: { ar: 'منتج تجريبي 2', fr: 'Produit démo 2', en: 'Demo product 2' },
          descriptionJson: { ar: 'وصف تجريبي.', fr: 'Description de démonstration.', en: 'Demo description.' },
          priceLabel: PLACEHOLDER_TATAOUINE,
          sortOrder: 2,
        },
      ],
    },
    {
      slug: 'demo-produits-terroir',
      publicName: 'DÉMO — Produits du terroir (donnée de démonstration)',
      activityNameJson: {
        ar: 'منتجات الأرض (بيانات تجريبية)',
        fr: 'Produits du terroir (démonstration)',
        en: 'Local terroir products (demo)',
      },
      bioJson: {
        ar: 'صفحة تجريبية لعرض شكل فضاء المرأة المنتجة. البيانات ليست حقيقية وقابلة للحذف بنقرة واحدة. ' + PLACEHOLDER_TATAOUINE,
        fr: "Page de démonstration illustrant le fonctionnement de l'Espace Femmes Entrepreneures. Les données ne sont pas réelles et sont supprimables en un clic. " + PLACEHOLDER_TATAOUINE,
        en: 'Demo page illustrating how the Women Entrepreneurs space works. Data is not real and can be deleted in one click. ' + PLACEHOLDER_TATAOUINE,
      },
      savoirFaireJson: {
        ar: 'تحويل المنتجات الفلاحية (نموذج تجريبي).',
        fr: 'Transformation de produits agricoles (exemple de démonstration).',
        en: 'Farm produce processing (demo example).',
      },
      categoryId: femmeCategoryMap.CUISINE,
      isFeatured: false,
      products: [
        {
          nameJson: { ar: 'منتج تجريبي', fr: 'Produit démo', en: 'Demo product' },
          descriptionJson: { ar: 'وصف تجريبي.', fr: 'Description de démonstration.', en: 'Demo description.' },
          priceLabel: PLACEHOLDER_TATAOUINE,
          sortOrder: 1,
        },
      ],
    },
  ];

  for (const demo of demoPortfolios) {
    await prisma.portfolioFemme.upsert({
      where: { slug: demo.slug },
      update: {},
      create: {
        slug: demo.slug,
        ownerUserId: demoOwner.id,
        publicName: demo.publicName,
        activityNameJson: demo.activityNameJson,
        bioJson: demo.bioJson,
        savoirFaireJson: demo.savoirFaireJson,
        categoryId: demo.categoryId,
        quartierId: demoQuartier?.id ?? null,
        zoneLabel: PLACEHOLDER_TATAOUINE,
        status: FemmePortfolioStatus.PUBLISHED,
        isFeatured: demo.isFeatured,
        isDemo: true,
        moderationNote: 'DÉMO — donnée de démonstration supprimable en un clic depuis la console de modération.',
        source: 'SEED_DEMO',
        submittedAt: new Date(),
        reviewedAt: new Date(),
        publishedAt: new Date(),
        showPhone: false,
        showWhatsapp: false,
        showEmail: false,
        showSocial: false,
        produits: {
          create: demo.products.map((product) => ({
            nameJson: product.nameJson,
            descriptionJson: product.descriptionJson,
            priceLabel: product.priceLabel,
            sortOrder: product.sortOrder,
            isActive: true,
          })),
        },
        blocs: {
          create: [
            {
              type: FemmeBlockType.TEXT,
              sortOrder: 1,
              contentJson: {
                title: { ar: 'تقديم', fr: 'Présentation', en: 'Presentation' },
                body: demo.bioJson,
              },
            },
            {
              type: FemmeBlockType.CONTACT,
              sortOrder: 2,
              contentJson: {
                title: { ar: 'الاتصال', fr: 'Contact', en: 'Contact' },
              },
            },
          ],
        },
        consentements: {
          create: [
            {
              userId: demoOwner.id,
              scope: ConsentementScope.PUBLICATION,
              textVersion: 'v1-demo',
              textSnapshotJson: {
                version: 'v1-demo',
                note: 'Consentement fictif pour données DÉMO.',
                capturedAt: new Date().toISOString(),
              },
              granted: true,
            },
            {
              userId: demoOwner.id,
              scope: ConsentementScope.CONTACTS,
              textVersion: 'v1-demo',
              textSnapshotJson: {
                version: 'v1-demo',
                note: 'Consentement fictif pour données DÉMO.',
                capturedAt: new Date().toISOString(),
              },
              granted: true,
            },
            {
              userId: demoOwner.id,
              scope: ConsentementScope.IMAGE_RIGHTS,
              textVersion: 'v1-demo',
              textSnapshotJson: {
                version: 'v1-demo',
                note: 'Consentement fictif pour données DÉMO.',
                capturedAt: new Date().toISOString(),
              },
              granted: true,
            },
          ],
        },
      },
    });
  }

  console.log('[seed] Base CMS Tataouine Sud initialisée avec succès.');
}

main()
  .catch((e) => {
    console.error('[seed] Erreur:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
