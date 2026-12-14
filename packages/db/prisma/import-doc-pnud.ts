import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PrismaClient,
  PublishStatus,
  TranslationStatus,
  WasteType,
  FaqValidationStatus,
} from '@prisma/client';
import { PLACEHOLDER_TATAOUINE } from '@tataouine/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');
const prisma = new PrismaClient();

const SOURCE_ROOT = process.env.DOC_PNUD_DIR || 'C:\\Users\\User1\\Desktop\\doc pnud';
const STORAGE_BASE = process.env.STORAGE_LOCAL_DIR || path.join(repoRoot, 'storage');

const MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

function isArabicText(s: string): boolean {
  return /[\u0600-\u06FF]/.test(s);
}

function buildLocalizedTitleFromFilename(fileName: string): {
  titleJson: { ar: string; fr: string; en: string };
  translationStatus: TranslationStatus;
} {
  const base = fileName.replace(/\.[^.]+$/, '').trim();
  if (isArabicText(base)) {
    return {
      titleJson: {
        ar: base,
        fr: `${base} [Traduction à valider]`,
        en: `${base} [Translation to validate]`,
      },
      translationStatus: TranslationStatus.TO_VALIDATE,
    };
  }
  return {
    titleJson: {
      ar: `${base} [ترجمة للمراجعة]`,
      fr: base,
      en: `${base} [Translation to validate]`,
    },
    translationStatus: TranslationStatus.TO_VALIDATE,
  };
}

function resolveCategoryAndYear(relPath: string): { categoryCode: string; fiscalYear: number } | null {
  const norm = relPath.replace(/\\/g, '/');
  if (norm.startsWith('قرارات ستة 2023/')) return { categoryCode: 'DECISIONS', fiscalYear: 2023 };
  if (norm.startsWith('قرارا سنة 2024/')) return { categoryCode: 'DECISIONS', fiscalYear: 2024 };
  if (norm.startsWith('قرارات سنة 2025/')) return { categoryCode: 'DECISIONS', fiscalYear: 2025 };
  if (norm.startsWith('قرارات سنة 2026/')) return { categoryCode: 'DECISIONS', fiscalYear: 2026 };
  if (norm.startsWith('محاضر جلسات ادارية 2024/')) return { categoryCode: 'PV_GLOBAL', fiscalYear: 2024 };
  if (norm.startsWith('محاضر جلسات ادارية 2025/')) return { categoryCode: 'PV_GLOBAL', fiscalYear: 2025 };
  if (norm.startsWith('محاضر جلسات 2026/')) return { categoryCode: 'PV_GLOBAL', fiscalYear: 2026 };
  if (norm.startsWith('ميزانية 2024/')) return { categoryCode: 'BUDGET', fiscalYear: 2024 };
  if (norm.startsWith('ميزانية 2025/')) return { categoryCode: 'BUDGET', fiscalYear: 2025 };
  if (norm.startsWith('ميزانية 2026/')) return { categoryCode: 'BUDGET', fiscalYear: 2026 };
  if (norm.startsWith('مشاريع/')) return { categoryCode: 'PAI', fiscalYear: 2026 };
  if (norm.startsWith('اعلانات/')) return { categoryCode: 'ANNOUNCEMENTS', fiscalYear: 2026 };

  // Fichiers racine
  const lower = norm.toLowerCase();
  if (lower.includes('paci')) return { categoryCode: 'PAI', fiscalYear: 2025 };
  if (lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.pptx')) {
    return { categoryCode: 'ANNOUNCEMENTS', fiscalYear: 2026 };
  }
  return null;
}

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

async function upsertMediaFromFile(absPath: string, relSource: string, folder: 'images' | 'archives') {
  const buf = fs.readFileSync(absPath);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const ext = path.extname(absPath).toLowerCase();
  const mimeType = MIME_MAP[ext] || 'application/octet-stream';
  const originalName = path.basename(absPath);
  const safeName = `${sha256.slice(0, 12)}-${originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  const existing = await prisma.mediaAsset.findUnique({ where: { sha256 } });
  if (existing) return { asset: existing, created: false };

  const targetDir = path.join(STORAGE_BASE, folder);
  fs.mkdirSync(targetDir, { recursive: true });
  const relStorage = `${folder}/${safeName}`;
  fs.writeFileSync(path.join(STORAGE_BASE, relStorage), buf);

  const asset = await prisma.mediaAsset.create({
    data: {
      fileName: safeName,
      originalName,
      mimeType,
      sizeBytes: buf.length,
      sha256,
      storagePath: relStorage,
      source: relSource,
    },
  });
  return { asset, created: true };
}

async function main() {
  if (!fs.existsSync(SOURCE_ROOT)) {
    throw new Error(`Dossier source introuvable : ${SOURCE_ROOT}`);
  }

  const admin = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  if (!admin) throw new Error('SUPER_ADMIN manquant. Exécutez db:seed au préalable.');

  const stats = {
    totalFilesScanned: 0,
    mediaCreated: 0,
    mediaSkippedDuplicate: 0,
    documentsCreated: 0,
    documentsUpdated: 0,
    newsUpserted: 0,
    pagesUpdated: 0,
    quartiersUpserted: 0,
    creneauxUpserted: 0,
    urgencesUpserted: 0,
    faqCategoriesUpserted: 0,
    faqItemsUpserted: 0,
    errors: [] as Array<{ file: string; error: string }>,
  };

  // 1. Import des images officielles racine (Sceau + Photo Siège)
  const sealPath = path.join(SOURCE_ROOT, 'Sans titre.png');
  const buildingPath = path.join(SOURCE_ROOT, '472912030_4091987124367259_1835055641025764630_n.jpg');
  let sealMediaId: string | null = null;
  let buildingMediaId: string | null = null;

  if (fs.existsSync(sealPath)) {
    const r = await upsertMediaFromFile(sealPath, 'Sans titre.png', 'images');
    sealMediaId = r.asset.id;
  }
  if (fs.existsSync(buildingPath)) {
    const r = await upsertMediaFromFile(buildingPath, '472912030_4091987124367259_1835055641025764630_n.jpg', 'images');
    buildingMediaId = r.asset.id;
  }

  // 2. Mise à jour SiteSetting (general + contact) avec les données vérifiées
  const existingGeneral = await prisma.siteSetting.findUnique({ where: { key: 'general' } });
  if (existingGeneral) {
    const val = (existingGeneral.valueJson as Record<string, any>) || {};
    await prisma.siteSetting.update({
      where: { key: 'general' },
      data: {
        source: 'Sans titre.png ; pnud.docx',
        valueJson: {
          ...val,
          ...(sealMediaId ? { logoUrl: `/api/v1/media/${sealMediaId}/file` } : {}),
          ...(buildingMediaId ? { buildingPhotoUrl: `/api/v1/media/${buildingMediaId}/file` } : {}),
        },
      },
    });
  }

  await prisma.siteSetting.upsert({
    where: { key: 'contact' },
    update: {
      source: 'اعلانات/610599932_1188479923394915_9126097062089428719_n.jpg ; ميزانية 2026/مؤيدات الميزانية.docx',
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
    create: {
      key: 'contact',
      source: 'اعلانات/610599932_1188479923394915_9126097062089428719_n.jpg',
      valueJson: {
        address: { ar: 'مفترق المزطورية 3200، تطاوين', fr: 'Déviation Maztouria 3200, Tataouine', en: 'Déviation Maztouria 3200, Tataouine' },
        phone: '75.862.634 / 75.862.638',
        fax: '75.862.637',
        email: PLACEHOLDER_TATAOUINE,
        workingHours: { ar: PLACEHOLDER_TATAOUINE, fr: PLACEHOLDER_TATAOUINE, en: PLACEHOLDER_TATAOUINE },
      },
    },
  });

  // 3. Mise à jour des KPI réels sur la Landing Page (home) depuis pnud.docx
  const homePage = await prisma.page.findUnique({ where: { slug: 'home' }, include: { blocks: true } });
  if (homePage) {
    const kpiBlock = homePage.blocks.find((b) => b.type === 'KPI_PRESENTATION');
    if (kpiBlock) {
      await prisma.pageBlock.update({
        where: { id: kpiBlock.id },
        data: {
          contentJson: {
            ...(kpiBlock.contentJson as any),
            description: {
              ar: 'تم إحداث بلدية تطاوين الجنوبية بمقتضى الأمر الحكومي عدد 601 لسنة 2016 المؤرخ في 26 ماي 2016 وتضم 07 عمادات: المسرب، الدويرات، بئر ثلاثين، رأس الوادي، شنني القديمة، شنني الجديدة وتونكت-بني بركة.',
              fr: 'Créée par le décret gouvernemental n° 601 du 26 mai 2016, la Commune de Tataouine Sud regroupe 7 imadats : El Masreb, Douiret, Bir Thlathine, Ras El Oued, Chenini Ancienne, Chenini Nouvelle et Tonket-Beni Barka.',
              en: 'Established by Government Decree No. 601 of 26 May 2016, Tataouine South comprises 7 imadats across 1,864 km² [Traduction à valider].',
            },
            kpis: [
              { key: 'creation_year', label: { ar: 'سنة التأسيس', fr: 'Année de création', en: 'Year established' }, value: '2016', icon: 'Landmark' },
              { key: 'area_km2', label: { ar: 'المساحة (كم²)', fr: 'Superficie km²', en: 'Area (km²)' }, value: '1 864 km²', icon: 'Map' },
              { key: 'housing_count', label: { ar: 'عدد المساكن', fr: 'Nombre de logements', en: 'Housing units' }, value: PLACEHOLDER_TATAOUINE, icon: 'Building2' },
              { key: 'population', label: { ar: 'عدد السكان (2024)', fr: "Nombre d'habitants (2024)", en: 'Population (2024)' }, value: '7 485', icon: 'Users' },
            ],
          },
        },
      });
      await prisma.page.update({
        where: { id: homePage.id },
        data: { source: 'pnud.docx', translationStatus: TranslationStatus.OFFICIAL },
      });
      stats.pagesUpdated++;
    }
  }

  // 4. Mise à jour des pages institutionnelles clés avec les données exactes de pnud.docx & التنظيم الهيكلي.docx
  const pageUpdates: Array<{ slug: string; source: string; translationStatus: TranslationStatus; blocks: any[] }> = [
    {
      slug: 'municipality/presentation/key-figures',
      source: 'pnud.docx',
      translationStatus: TranslationStatus.TO_VALIDATE,
      blocks: [
        {
          type: 'DATA_TABLE',
          sectionKey: 'imadats_population',
          contentJson: {
            title: { ar: 'عدد سكان العمادات بين سنة 2014 و 2024', fr: 'Population par Imadat (2014 vs 2024)', en: 'Population by Imadat (2014 vs 2024) [Translation to validate]' },
            columns: [
              { ar: 'العمادة', fr: 'Imadat', en: 'Imadat' },
              { ar: 'عدد السكان سنة 2014', fr: 'Population 2014', en: '2014 Population' },
              { ar: 'عدد السكان سنة 2024', fr: 'Population 2024', en: '2024 Population' },
            ],
            rows: [
              [{ ar: 'المسرب', fr: 'El Masreb', en: 'El Masreb' }, { ar: '3440', fr: '3 440', en: '3,440' }, { ar: '3557', fr: '3 557', en: '3,557' }],
              [{ ar: 'الدويرات', fr: 'Douiret', en: 'Douiret' }, { ar: '607', fr: '607', en: '607' }, { ar: '479', fr: '479', en: '479' }],
              [{ ar: 'بئر ثلاثين', fr: 'Bir Thlathine', en: 'Bir Thlathine' }, { ar: '1024', fr: '1 024', en: '1,024' }, { ar: '884', fr: '884', en: '884' }],
              [{ ar: 'رأس الوادي', fr: 'Ras El Oued', en: 'Ras El Oued' }, { ar: '390', fr: '390', en: '390' }, { ar: '326', fr: '326', en: '326' }],
              [{ ar: 'شنني القديمة', fr: 'Chenini Ancienne', en: 'Old Chenini' }, { ar: '404', fr: '404', en: '404' }, { ar: '326', fr: '326', en: '326' }],
              [{ ar: 'شنني الجديدة', fr: 'Chenini Nouvelle', en: 'New Chenini' }, { ar: '398', fr: '398', en: '398' }, { ar: '469', fr: '469', en: '469' }],
              [{ ar: 'تونكت-بني بركة', fr: 'Tonket - Beni Barka', en: 'Tonket - Beni Barka' }, { ar: '1280', fr: '1 280', en: '1,280' }, { ar: '1444', fr: '1 444', en: '1,444' }],
              [{ ar: 'المجموع', fr: 'Total', en: 'Total' }, { ar: '7543', fr: '7 543', en: '7,543' }, { ar: '7485', fr: '7 485', en: '7,485' }],
            ],
          },
        },
      ],
    },
    {
      slug: 'municipality/presentation/creation',
      source: 'pnud.docx',
      translationStatus: TranslationStatus.TO_VALIDATE,
      blocks: [
        {
          type: 'RICH_TEXT',
          sectionKey: 'creation_text',
          contentJson: {
            title: { ar: 'التأسيس والتعريف بالبلدية', fr: 'Création & Présentation officielle', en: 'Creation & Official Overview' },
            body: {
              ar: 'تم إحداث بلدية تطاوين الجنوبية بمقتضى الأمر الحكومي عدد 601 لسنة 2016 المؤرخ في 26 ماي 2016 وقد ضمت حسب هذا الأمر 07 عمادات وهي: المسرب، الدويرات، بئر ثلاثين، رأس الوادي، شنني القديمة، شنني الجديدة وتونكت-بني بركة.\nتبلغ مساحتها قرابة 186400 هك ويبلغ عدد سكانها 7485 ساكناً (2024)، وتقطعها الطريق الوطنية عدد 19 على طول 33.1 كم.',
              fr: 'La Commune de Tataouine Sud a été créée par le décret gouvernemental n° 601 de 2016 daté du 26 mai 2016. Elle regroupe 7 imadats (El Masreb, Douiret, Bir Thlathine, Ras El Oued, Chenini Ancienne, Chenini Nouvelle, Tonket-Beni Barka), couvre environ 186 400 ha (1 864 km²) et est traversée par la Route Nationale n° 19 sur 33,1 km [Traduction à valider].',
              en: 'Established by Government Decree No. 601 of 26 May 2016, covering ~186,400 ha across 7 imadats with 7,485 inhabitants (2024) [Translation to validate].',
            },
          },
        },
      ],
    },
    {
      slug: 'municipality/presentation/economy',
      source: 'pnud.docx ; سياحة مقترح مشروع.pptx',
      translationStatus: TranslationStatus.TO_VALIDATE,
      blocks: [
        {
          type: 'RICH_TEXT',
          sectionKey: 'economy_tourism',
          contentJson: {
            title: { ar: 'الحياة الاقتصادية والسياحة التراثية', fr: 'Vie économique & Tourisme patrimonial', en: 'Economic Life & Heritage Tourism' },
            body: {
              ar: 'تمتاز بلدية تطاوين الجنوبية بثراء مخزونها التراثي ومعالمها الأثرية والقصور الجبلية بكل من شنني، الدويرات، رأس الوادي، تونكت وقصر أولاد دباب.\nبلغ العدد الجملي للزائرين خلال سنة 2024 بمنطقة شنني القديمة 60250 زائراً، إلى جانب إحداث دور ضيافة شبابية (مثل دار الضيافة أزول بشنني و Tadarromt برأس الوادي).',
              fr: 'Tataouine Sud se distingue par la richesse de son patrimoine et ses ksours de montagne (Chenini, Douiret, Ras El Oued, Tonket, Ksar Ouled Debbab). En 2024, Chenini Ancienne a accueilli 60 250 visiteurs, soutenue par des maisons d’hôtes locales (Azul à Chenini, Tadarromt à Ras El Oued) [Traduction à valider].',
              en: 'Rich heritage of mountain ksours (Chenini, Douiret, Ras El Oued, Tonket, Ksar Ouled Debbab) with 60,250 visitors in Old Chenini in 2024 [Translation to validate].',
            },
          },
        },
      ],
    },
    {
      slug: 'municipality/administration/organization',
      source: 'pnud.docx ; التنظيم الهيكلي.docx',
      translationStatus: TranslationStatus.TO_VALIDATE,
      blocks: [
        {
          type: 'RICH_TEXT',
          sectionKey: 'org_structure',
          contentJson: {
            title: { ar: 'التنظيم الهيكلي لبلدية تطاوين الجنوبية', fr: 'Organigramme administratif', en: 'Administrative Organization' },
            body: {
              ar: 'يشرف على تسيير شؤون البلدية الكاتب العام (السيد الحبيب مشيري وفق محضر 09 جانفي 2024)، وتضم الهيكلة المصالح والأقسام التالية:\n• الضبط المركزي ومراقب التراتيب\n• مصلحة الإعلامية\n• مصلحة الشؤون الاجتماعية والثقافية\n• المصلحة الفنية (قسم التهيئة والتراخيص العمرانية، قسم الأشغال والطرقات والتنوير، قسم النظافة والمحيط، قسم الورشة والصيانة)\n• المصلحة الإدارية والمالية (قسم الموظفين والعملة، قسم الحالة المدنية، قسم الميزانية والحسابيات، قسم الإحصاء والأداءات، قسم النزاعات والشؤون العقارية).',
              fr: 'Sous la direction du Secrétaire Général chargé de la gestion (M. Habib Mchiri selon PV du 09/01/2024), l’administration comprend :\n• Bureau d’ordre central & Contrôleur des règlements\n• Service Informatique\n• Service des Affaires Sociales et Culturelles\n• Service Technique (Aménagement & permis, Travaux/Voirie/Éclairage, Propreté & Environnement, Atelier & Maintenance)\n• Service Administratif et Financier (Personnel, État civil, Budget & Comptabilité, Statistiques & Taxes, Contentieux & Affaires foncières) [Traduction à valider].',
              en: 'Administrative structure under the Secretary General (central registry, IT, social/cultural, technical service, administrative & financial service) [Translation to validate].',
            },
          },
        },
      ],
    },
  ];

  for (const pu of pageUpdates) {
    const p = await prisma.page.findUnique({ where: { slug: pu.slug } });
    if (p) {
      await prisma.pageBlock.deleteMany({ where: { pageId: p.id } });
      for (let i = 0; i < pu.blocks.length; i++) {
        await prisma.pageBlock.create({
          data: {
            pageId: p.id,
            type: pu.blocks[i].type,
            sectionKey: pu.blocks[i].sectionKey,
            contentJson: pu.blocks[i].contentJson,
            sortOrder: i + 1,
            isVisible: true,
          },
        });
      }
      await prisma.page.update({
        where: { id: p.id },
        data: { source: pu.source, translationStatus: pu.translationStatus },
      });
      stats.pagesUpdated++;
    }
  }

  // 5. Actualités & Communiqués attestés issus de doc pnud
  const catMap = new Map(
    (await prisma.documentCategory.findMany()).map((c) => [c.code, c.id])
  );

  // Trouver l'image de l'avis permanence samedi si présente
  const permanenceImgPath = path.join(SOURCE_ROOT, 'اعلانات', '610599932_1188479923394915_9126097062089428719_n.jpg');
  const consultImgPath = path.join(SOURCE_ROOT, 'اعلانات', '928030445_1462751859301052_5582721716988207641_n.jpg');

  const permAsset = fs.existsSync(permanenceImgPath)
    ? (await upsertMediaFromFile(permanenceImgPath, 'اعلانات/610599932_1188479923394915_9126097062089428719_n.jpg', 'images')).asset
    : null;
  const consAsset = fs.existsSync(consultImgPath)
    ? (await upsertMediaFromFile(consultImgPath, 'اعلانات/928030445_1462751859301052_5582721716988207641_n.jpg', 'images')).asset
    : null;

  const officialNews = [
    {
      slug: 'permanence-etat-civil-samedi-2026',
      category: 'ANNOUNCEMENT',
      source: 'اعلانات/610599932_1188479923394915_9126097062089428719_n.jpg',
      translationStatus: TranslationStatus.TO_VALIDATE,
      coverMediaId: permAsset?.id ?? buildingMediaId,
      isFeatured: true,
      publishedAt: new Date('2026-01-02T09:00:00Z'),
      titleJson: {
        ar: 'بلاغ حول تأمين حصص استمرار بمصلحة الحالة المدنية يوم السبت',
        fr: 'Communiqué : Permanence du service État civil chaque samedi (09h00 - 12h00) [Traduction à valider]',
        en: 'Notice: Saturday Civil Status Service Shift (09:00 - 12:00) [Translation to validate]',
      },
      excerptJson: {
        ar: 'تأمين حصص استمرار بمصلحة الحالة المدنية ببلدية تطاوين الجنوبية كل يوم سبت من الساعة 09:00 إلى منتصف النهار بداية من 03 جانفي 2026.',
        fr: 'Permanence assurée au service d’État civil chaque samedi de 09h00 à 12h00 à compter du 03 janvier 2026 [Traduction à valider].',
        en: 'Civil status shift every Saturday from 09:00 to 12:00 starting 03 January 2026 [Translation to validate].',
      },
      bodyJson: {
        ar: 'في إطار الحرص على ضمان استمرارية المرفق البلدي وحسن إسداء الخدمات للمواطنين، يعلم الكاتب العام المكلف بتسيير شؤون بلدية تطاوين الجنوبية أنه يتم تأمين حصص استمرار بمصلحة الحالة المدنية أسبوعياً يوم السبت من الساعة التاسعة صباحاً (09:00) إلى الساعة منتصف النهار (12:00) بداية من يوم السبت 03 جانفي 2026.',
        fr: 'Afin d’assurer la continuité du service municipal, des permanences hebdomadaires du service d’État civil sont assurées chaque samedi de 09h00 à 12h00 à compter du samedi 03 janvier 2026 [Traduction à valider].',
        en: 'Weekly Saturday shifts at the Civil Status office from 09:00 to 12:00 starting Saturday, January 3, 2026 [Translation to validate].',
      },
    },
    {
      slug: 'consultation-2026-27-stade-ksar-ouled-debbab',
      category: 'COMMUNE',
      source: 'اعلانات/928030445_1462751859301052_5582721716988207641_n.jpg',
      translationStatus: TranslationStatus.TO_VALIDATE,
      coverMediaId: consAsset?.id ?? buildingMediaId,
      isFeatured: false,
      publishedAt: new Date('2026-11-19T09:00:00Z'),
      titleJson: {
        ar: 'إعلان عن استشارة عدد 2026/27: مشروع أشغال تعشيب ملعب حي قصر أولاد دباب',
        fr: 'Avis de consultation n° 2026/27 : Engazonnement du stade du quartier Ksar Ouled Debbab [Traduction à valider]',
        en: 'Consultation Notice No. 2026/27: Ksar Ouled Debbab Stadium Turf Works [Translation to validate]',
      },
      excerptJson: {
        ar: 'تعتزم بلدية تطاوين الجنوبية إجراء استشارة عدد 2026/27 عبر منظومة الشراء العمومي على الخط www.tuneps.tn (آخر أجل 04 ديسمبر 2026).',
        fr: 'Consultation n° 2026/27 publiée sur www.tuneps.tn pour les travaux d’engazonnement du stade Ksar Ouled Debbab (date limite 04/12/2026) [Traduction à valider].',
        en: 'Public consultation No. 2026/27 on www.tuneps.tn (deadline 04 Dec 2026) [Translation to validate].',
      },
      bodyJson: {
        ar: 'تعتزم بلدية تطاوين الجنوبية إجراء استشارة عدد 2026/27 لإنجاز مشروع أشغال تعشيب ملعب حي قصر أولاد دباب، وذلك على موقع الشراء العمومي تونابس www.tuneps.tn. حدد آخر أجل لقبول العروض يوم 04 ديسمبر 2026 على الساعة العاشرة صباحاً.',
        fr: 'La Commune de Tataouine Sud lance la consultation n° 2026/27 sur www.tuneps.tn pour l’engazonnement du stade du quartier Ksar Ouled Debbab. Date limite : 04 décembre 2026 à 10h00 [Traduction à valider].',
        en: 'Consultation No. 2026/27 on www.tuneps.tn for turf works at Ksar Ouled Debbab stadium. Deadline: December 4, 2026 at 10:00 [Translation to validate].',
      },
    },
  ];

  for (const n of officialNews) {
    await prisma.newsArticle.upsert({
      where: { slug: n.slug },
      update: {
        titleJson: n.titleJson,
        excerptJson: n.excerptJson,
        bodyJson: n.bodyJson,
        coverMediaId: n.coverMediaId,
        source: n.source,
        translationStatus: n.translationStatus,
        status: PublishStatus.PUBLISHED,
        isActive: true,
      },
      create: {
        ...n,
        status: PublishStatus.PUBLISHED,
        isActive: true,
        authorId: admin.id,
      },
    });
    stats.newsUpserted++;
  }

  // 6. Import récursif idempotent de TOUS les documents du dossier doc pnud
  const allFiles = walkFiles(SOURCE_ROOT);
  stats.totalFilesScanned = allFiles.length;

  for (const absFile of allFiles) {
    const relSource = path.relative(SOURCE_ROOT, absFile).replace(/\\/g, '/');
    const mapping = resolveCategoryAndYear(relSource);
    if (!mapping) continue;

    const categoryId = catMap.get(mapping.categoryCode);
    if (!categoryId) continue;

    try {
      const folder = relSource.startsWith('اعلانات/') ? 'images' : 'archives';
      const { asset, created: mediaCreated } = await upsertMediaFromFile(absFile, relSource, folder);
      if (mediaCreated) stats.mediaCreated++;
      else stats.mediaSkippedDuplicate++;

      const { titleJson, translationStatus } = buildLocalizedTitleFromFilename(path.basename(absFile));
      const existingDoc = await prisma.document.findFirst({
        where: { source: relSource },
      });

      if (existingDoc) {
        await prisma.document.update({
          where: { id: existingDoc.id },
          data: {
            categoryId,
            mediaId: asset.id,
            fiscalYear: mapping.fiscalYear,
            titleJson,
            translationStatus,
            status: PublishStatus.PUBLISHED,
            isActive: true,
          },
        });
        stats.documentsUpdated++;
      } else {
        await prisma.document.create({
          data: {
            categoryId,
            mediaId: asset.id,
            referenceCode: `PNUD-${mapping.fiscalYear}-${asset.sha256.slice(0, 6).toUpperCase()}`,
            titleJson,
            fiscalYear: mapping.fiscalYear,
            publishedDate: fs.statSync(absFile).mtime,
            status: PublishStatus.PUBLISHED,
            isActive: true,
            translationStatus,
            source: relSource,
            uploaderId: admin.id,
          },
        });
        stats.documentsCreated++;
      }
    } catch (err) {
      stats.errors.push({
        file: relSource,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 7. PHASE 3 TER — Calendrier de collecte, numéros d'urgence et FAQ trilingues
  // Toute donnée locale non attestée dans doc pnud reste explicitement marquée
  // par PLACEHOLDER_TATAOUINE ou « à valider » (aucune invention).
  const placeholderNote = {
    ar: 'المعلومة غير متوفرة في الوثائق المصدرية؛ يجب استكمالها من المصالح المختصة قبل الاعتماد النهائي.',
    fr: 'Information non disponible dans les documents sources ; à compléter par les services compétents avant validation définitive.',
    en: 'Information not available in the source documents; to be completed by the competent services before final validation.',
  };

  const quartierSeeds = [
    {
      code: 'MASREB',
      nameJson: { ar: 'المسرب', fr: 'El Masreb', en: 'El Masreb' },
      descriptionJson: {
        ar: 'عمادة واردة بالوثائق الرسمية لبلدية تطاوين الجنوبية. جدول جمع الفضلات في انتظار التأكيد.',
        fr: 'Imadat citée dans les documents officiels de Tataouine Sud. Calendrier de collecte en attente de confirmation.',
        en: 'Imadat listed in Tataouine South official documents. Collection schedule pending confirmation.',
      },
      source: 'pnud.docx',
      sortOrder: 1,
    },
    {
      code: 'DOUIRET',
      nameJson: { ar: 'الدويرات', fr: 'Douiret', en: 'Douiret' },
      descriptionJson: {
        ar: 'عمادة واردة بالوثائق الرسمية لبلدية تطاوين الجنوبية. جدول جمع الفضلات في انتظار التأكيد.',
        fr: 'Imadat citée dans les documents officiels de Tataouine Sud. Calendrier de collecte en attente de confirmation.',
        en: 'Imadat listed in Tataouine South official documents. Collection schedule pending confirmation.',
      },
      source: 'pnud.docx',
      sortOrder: 2,
    },
    {
      code: 'BIR_THLATHINE',
      nameJson: { ar: 'بئر ثلاثين', fr: 'Bir Thlathine', en: 'Bir Thlathine' },
      descriptionJson: {
        ar: 'عمادة واردة بالوثائق الرسمية لبلدية تطاوين الجنوبية. جدول جمع الفضلات في انتظار التأكيد.',
        fr: 'Imadat citée dans les documents officiels de Tataouine Sud. Calendrier de collecte en attente de confirmation.',
        en: 'Imadat listed in Tataouine South official documents. Collection schedule pending confirmation.',
      },
      source: 'pnud.docx',
      sortOrder: 3,
    },
    {
      code: 'RAS_EL_OUED',
      nameJson: { ar: 'رأس الوادي', fr: 'Ras El Oued', en: 'Ras El Oued' },
      descriptionJson: {
        ar: 'عمادة واردة بالوثائق الرسمية لبلدية تطاوين الجنوبية. جدول جمع الفضلات في انتظار التأكيد.',
        fr: 'Imadat citée dans les documents officiels de Tataouine Sud. Calendrier de collecte en attente de confirmation.',
        en: 'Imadat listed in Tataouine South official documents. Collection schedule pending confirmation.',
      },
      source: 'pnud.docx',
      sortOrder: 4,
    },
    {
      code: 'CHENINI_ANCIENNE',
      nameJson: { ar: 'شنني القديمة', fr: 'Chenini Ancienne', en: 'Old Chenini' },
      descriptionJson: {
        ar: 'عمادة واردة بالوثائق الرسمية لبلدية تطاوين الجنوبية. جدول جمع الفضلات في انتظار التأكيد.',
        fr: 'Imadat citée dans les documents officiels de Tataouine Sud. Calendrier de collecte en attente de confirmation.',
        en: 'Imadat listed in Tataouine South official documents. Collection schedule pending confirmation.',
      },
      source: 'pnud.docx',
      sortOrder: 5,
    },
    {
      code: 'CHENINI_NOUVELLE',
      nameJson: { ar: 'شنني الجديدة', fr: 'Chenini Nouvelle', en: 'New Chenini' },
      descriptionJson: {
        ar: 'عمادة واردة بالوثائق الرسمية لبلدية تطاوين الجنوبية. جدول جمع الفضلات في انتظار التأكيد.',
        fr: 'Imadat citée dans les documents officiels de Tataouine Sud. Calendrier de collecte en attente de confirmation.',
        en: 'Imadat listed in Tataouine South official documents. Collection schedule pending confirmation.',
      },
      source: 'pnud.docx',
      sortOrder: 6,
    },
    {
      code: 'TONKET_BENI_BARKA',
      nameJson: { ar: 'تونكت-بني بركة', fr: 'Tonket - Beni Barka', en: 'Tonket - Beni Barka' },
      descriptionJson: {
        ar: 'عمادة واردة بالوثائق الرسمية لبلدية تطاوين الجنوبية. جدول جمع الفضلات في انتظار التأكيد.',
        fr: 'Imadat citée dans les documents officiels de Tataouine Sud. Calendrier de collecte en attente de confirmation.',
        en: 'Imadat listed in Tataouine South official documents. Collection schedule pending confirmation.',
      },
      source: 'pnud.docx',
      sortOrder: 7,
    },
    {
      code: 'KSAR_OULED_DEBBAB',
      nameJson: { ar: 'قصر أولاد دباب', fr: 'Ksar Ouled Debbab', en: 'Ksar Ouled Debbab' },
      descriptionJson: {
        ar: 'منطقة واردة في وثائق البلدية (السوق الأسبوعية والاستشارة). جدول جمع الفضلات في انتظار التأكيد.',
        fr: 'Localité citée dans les documents municipaux (marché hebdomadaire et consultation). Calendrier de collecte en attente de confirmation.',
        en: 'Locality mentioned in municipal documents (weekly market and consultation). Collection schedule pending confirmation.',
      },
      source: 'قرارات سنة 2025/قرار تغيير مكان و يوم انتصاب  سوق بلدي.docx ; محاضر جلسات ادارية 2025/محضر جلسة اسواق اسبوعية.docx ; اعلانات/928030445_1462751859301052_5582721716988207641_n.jpg',
      sortOrder: 8,
    },
  ];

  for (const q of quartierSeeds) {
    const quartier = await prisma.quartier.upsert({
      where: { code: q.code },
      update: {
        nameJson: q.nameJson,
        descriptionJson: q.descriptionJson,
        source: q.source,
        sortOrder: q.sortOrder,
        isActive: true,
        translationStatus: TranslationStatus.TO_VALIDATE,
      },
      create: {
        code: q.code,
        nameJson: q.nameJson,
        descriptionJson: q.descriptionJson,
        source: q.source,
        sortOrder: q.sortOrder,
        isActive: true,
        translationStatus: TranslationStatus.TO_VALIDATE,
      },
    });
    stats.quartiersUpserted++;

    const slotSource = `PLAN_COLLECTE_A_COMPLETER:${q.code}`;
    const slotData = {
      dayOfWeek: null,
      timeLabel: PLACEHOLDER_TATAOUINE,
      wasteType: WasteType.NON_RENSEIGNE,
      remarkJson: {
        ar: 'لم يتم العثور على أيام وساعات جمع الفضلات الخاصة بهذا القطاع في الوثائق المصدرية؛ في انتظار تحيين المصلحة الفنية.',
        fr: 'Les jours et horaires de collecte de ce secteur ne figurent pas dans les documents sources ; en attente de mise à jour par le service technique.',
        en: 'Collection days and times for this sector are not available in the source documents; awaiting update by the technical service.',
      },
      isActive: true,
      sortOrder: 1,
      translationStatus: TranslationStatus.TO_VALIDATE,
      source: slotSource,
    };
    const existingSlot = await prisma.creneauCollecte.findFirst({
      where: { quartierId: quartier.id, source: slotSource },
    });
    if (existingSlot) {
      await prisma.creneauCollecte.update({ where: { id: existingSlot.id }, data: slotData });
    } else {
      await prisma.creneauCollecte.create({
        data: { ...slotData, quartierId: quartier.id },
      });
    }
    stats.creneauxUpserted++;
  }

  const budgetSource = 'ميزانية 2026/مؤيدات الميزانية.docx';
  const urgenceSeeds = [
    {
      code: 'STEG',
      nameJson: {
        ar: 'الشركة التونسية للكهرباء والغاز (STEG)',
        fr: 'Société tunisienne de l’électricité et du gaz (STEG)',
        en: 'Tunisian Electricity and Gas Company (STEG)',
      },
      phone: PLACEHOLDER_TATAOUINE,
      secondaryPhone: null,
      hoursJson: {
        ar: PLACEHOLDER_TATAOUINE,
        fr: PLACEHOLDER_TATAOUINE,
        en: PLACEHOLDER_TATAOUINE,
      },
      whenToCallJson: {
        ar: 'في حالة انقطاع التيار الكهربائي أو وجود خطر أو عطب في الشبكة أو العدادات.',
        fr: 'En cas de coupure d’électricité, de danger ou de panne sur le réseau ou les compteurs.',
        en: 'In case of power outage, danger or a fault on the network or meters.',
      },
      notesJson: placeholderNote,
      icon: 'Zap',
      colorHex: '#D97706',
      sortOrder: 1,
      source: null,
    },
    {
      code: 'SONEDE',
      nameJson: {
        ar: 'الشركة الوطنية لاستغلال وتوزيع المياه (SONEDE)',
        fr: 'Société nationale d’exploitation et de distribution des eaux (SONEDE)',
        en: 'National Water Exploitation and Distribution Company (SONEDE)',
      },
      phone: PLACEHOLDER_TATAOUINE,
      secondaryPhone: null,
      hoursJson: {
        ar: PLACEHOLDER_TATAOUINE,
        fr: PLACEHOLDER_TATAOUINE,
        en: PLACEHOLDER_TATAOUINE,
      },
      whenToCallJson: {
        ar: 'في حالة تسرب أو انقطاع الماء الصالح للشرب أو عطب في العدادات أو الشبكة.',
        fr: 'En cas de fuite, de coupure d’eau potable ou de panne sur les compteurs ou le réseau.',
        en: 'In case of a leak, drinking water outage or a fault on meters or the network.',
      },
      notesJson: placeholderNote,
      icon: 'Droplets',
      colorHex: '#0284C7',
      sortOrder: 2,
      source: null,
    },
    {
      code: 'ONAS',
      nameJson: {
        ar: 'الديوان الوطني للتطهير (ONAS)',
        fr: 'Office national de l’assainissement (ONAS)',
        en: 'National Sanitation Utility (ONAS)',
      },
      phone: PLACEHOLDER_TATAOUINE,
      secondaryPhone: null,
      hoursJson: {
        ar: PLACEHOLDER_TATAOUINE,
        fr: PLACEHOLDER_TATAOUINE,
        en: PLACEHOLDER_TATAOUINE,
      },
      whenToCallJson: {
        ar: 'في حالة انسداد أو فيضان شبكة التطهير أو تسرب المياه المستعملة.',
        fr: 'En cas d’obstruction ou de débordement du réseau d’assainissement ou de fuite d’eaux usées.',
        en: 'In case of blockage or overflow of the sanitation network or a wastewater leak.',
      },
      notesJson: placeholderNote,
      icon: 'Waves',
      colorHex: '#0D9488',
      sortOrder: 3,
      source: null,
    },
    {
      code: 'PROPRETE_MUNICIPALE',
      nameJson: {
        ar: 'مصلحة النظافة والمحيط (البلدية)',
        fr: 'Service de la propreté et de l’environnement (Municipalité)',
        en: 'Cleanliness and Environment Service (Municipality)',
      },
      phone: '75.862.634',
      secondaryPhone: '75.862.638',
      hoursJson: {
        ar: PLACEHOLDER_TATAOUINE,
        fr: PLACEHOLDER_TATAOUINE,
        en: PLACEHOLDER_TATAOUINE,
      },
      whenToCallJson: {
        ar: 'للإبلاغ عن عدم رفع الفضلات المنزلية أو امتلاء الحاويات أو انتشار النفايات أو مشاكل نظافة الفضاءات العمومية.',
        fr: 'Pour signaler un défaut de collecte des ordures ménagères, des conteneurs débordants, des dépôts sauvages ou un problème de propreté des espaces publics.',
        en: 'To report missed household waste collection, overflowing containers, illegal dumping or cleanliness issues in public spaces.',
      },
      notesJson: {
        ar: 'الهاتف البلدي مستخرج من وثيقة مؤيدات الميزانية 2026؛ أوقات العمل المباشرة للقسم غير مذكورة في المصدر.',
        fr: 'Numéro municipal issu du document « مؤيدات الميزانية » 2026 ; les horaires directs du service ne figurent pas dans la source.',
        en: 'Municipal number taken from the 2026 budget supporting document; direct service hours are not stated in the source.',
      },
      icon: 'Trash2',
      colorHex: '#16A34A',
      sortOrder: 4,
      source: budgetSource,
    },
    {
      code: 'SERVICE_TECHNIQUE',
      nameJson: {
        ar: 'المصلحة الفنية البلدية',
        fr: 'Service technique municipal',
        en: 'Municipal Technical Service',
      },
      phone: '75.862.638',
      secondaryPhone: '75.862.634',
      hoursJson: {
        ar: PLACEHOLDER_TATAOUINE,
        fr: PLACEHOLDER_TATAOUINE,
        en: PLACEHOLDER_TATAOUINE,
      },
      whenToCallJson: {
        ar: 'للإبلاغ عن أعطاب التنوير العمومي أو الطرقات والأرصفة أو شبكات تصريف المياه أو مشاكل تقنية بلدية.',
        fr: 'Pour signaler une panne d’éclairage public, un problème de voirie ou de trottoirs, de réseaux d’évacuation des eaux ou un incident technique municipal.',
        en: 'To report public lighting outages, road or pavement issues, drainage network problems or municipal technical incidents.',
      },
      notesJson: {
        ar: 'الهاتف البلدي مستخرج من وثيقة مؤيدات الميزانية 2026؛ أوقات العمل المباشرة للقسم غير مذكورة في المصدر.',
        fr: 'Numéro municipal issu du document « مؤيدات الميزانية » 2026 ; les horaires directs du service ne figurent pas dans la source.',
        en: 'Municipal number taken from the 2026 budget supporting document; direct service hours are not stated in the source.',
      },
      icon: 'Wrench',
      colorHex: '#4F46E5',
      sortOrder: 5,
      source: budgetSource,
    },
  ];

  for (const u of urgenceSeeds) {
    await prisma.numeroUrgence.upsert({
      where: { code: u.code },
      update: {
        nameJson: u.nameJson,
        phone: u.phone,
        secondaryPhone: u.secondaryPhone,
        hoursJson: u.hoursJson,
        whenToCallJson: u.whenToCallJson,
        notesJson: u.notesJson,
        icon: u.icon,
        colorHex: u.colorHex,
        sortOrder: u.sortOrder,
        isActive: true,
        status: PublishStatus.PUBLISHED,
        translationStatus: TranslationStatus.TO_VALIDATE,
        source: u.source,
      },
      create: {
        code: u.code,
        nameJson: u.nameJson,
        phone: u.phone,
        secondaryPhone: u.secondaryPhone,
        hoursJson: u.hoursJson,
        whenToCallJson: u.whenToCallJson,
        notesJson: u.notesJson,
        icon: u.icon,
        colorHex: u.colorHex,
        sortOrder: u.sortOrder,
        isActive: true,
        status: PublishStatus.PUBLISHED,
        translationStatus: TranslationStatus.TO_VALIDATE,
        source: u.source,
      },
    });
    stats.urgencesUpserted++;
  }

  const faqCategorySeeds = [
    {
      code: 'ETAT_CIVIL',
      nameJson: { ar: 'الحالة المدنية', fr: 'État civil', en: 'Civil status' },
      descriptionJson: {
        ar: 'عقود الزواج والوثائق وحصص الاستمرار.',
        fr: 'Mariage, documents et permanences du service.',
        en: 'Marriage, documents and service shifts.',
      },
      icon: 'BookUser',
      sortOrder: 1,
      source: 'عقود زواج.pdf ; اعلانات/610599932_1188479923394915_9126097062089428719_n.jpg',
    },
    {
      code: 'URBANISME',
      nameJson: { ar: 'التعمير والرخص', fr: 'Urbanisme et autorisations', en: 'Planning and permits' },
      descriptionJson: {
        ar: 'رخصة البناء ومكونات ملفات التهيئة العمرانية.',
        fr: 'Permis de bâtir et composition des dossiers d’urbanisme.',
        en: 'Building permits and planning application documents.',
      },
      icon: 'HardHat',
      sortOrder: 2,
      source: 'رخصة بناء.pdf ; قرارا سنة 2024/قرار التنظيم الهيكلي قـــــرار عـدد07.docx',
    },
    {
      code: 'RESEAUX',
      nameJson: {
        ar: 'الربط بالشبكات العمومية',
        fr: 'Raccordement aux réseaux publics',
        en: 'Public network connections',
      },
      descriptionJson: {
        ar: 'تراخيص الماء والكهرباء والتطهير والوضعيات الاستثنائية.',
        fr: 'Autorisations eau, électricité, assainissement et cas exceptionnels.',
        en: 'Water, electricity and sanitation permits and exceptional cases.',
      },
      icon: 'Zap',
      sortOrder: 3,
      source: 'مطلب ترخيص ماء و ضو.pdf ; قرارا سنة 2024/قرار 01 لجنة فنية.docx',
    },
    {
      code: 'PROPRETE',
      nameJson: { ar: 'النظافة والمحيط', fr: 'Propreté et environnement', en: 'Cleanliness and environment' },
      descriptionJson: {
        ar: 'قواعد حفظ الصحة والنظافة والخطايا الإدارية.',
        fr: 'Règles de salubrité, de propreté et amendes administratives.',
        en: 'Public health, cleanliness rules and administrative fines.',
      },
      icon: 'Trash2',
      sortOrder: 4,
      source: 'قرارات سنة 2026/قرار  عدد 02 يتعلق بتحديد خطايا مخالفة التراتيب الخصوصية لحفظ الصحة والنظافة.docx',
    },
    {
      code: 'MARCHES_ADMIN',
      nameJson: {
        ar: 'الأسواق والإدارة البلدية',
        fr: 'Marchés et administration municipale',
        en: 'Markets and municipal administration',
      },
      descriptionJson: {
        ar: 'السوق الأسبوعية، الاتصال بالبلدية والمصالح الفنية.',
        fr: 'Marché hebdomadaire, contacts municipaux et services techniques.',
        en: 'Weekly market, municipal contacts and technical services.',
      },
      icon: 'Store',
      sortOrder: 5,
      source: 'قرارات سنة 2025/قرار تغيير مكان و يوم انتصاب  سوق بلدي.docx ; محاضر جلسات ادارية 2025/محضر جلسة اسواق اسبوعية.docx ; ميزانية 2026/مؤيدات الميزانية.docx',
    },
    {
      code: 'ACCES_INFO',
      nameJson: { ar: 'النفاذ إلى المعلومة', fr: "Accès à l'information", en: 'Access to information' },
      descriptionJson: {
        ar: 'إجراءات طلب النفاذ إلى الوثائق الإدارية.',
        fr: "Procédure de demande d'accès aux documents administratifs.",
        en: 'Procedure for requesting access to administrative documents.',
      },
      icon: 'FileSearch',
      sortOrder: 6,
      source: 'تفاذ للمعلومة.pdf',
    },
  ];

  const categoryIdByCode = new Map<string, string>();
  for (const c of faqCategorySeeds) {
    const category = await prisma.faqCategorie.upsert({
      where: { code: c.code },
      update: {
        nameJson: c.nameJson,
        descriptionJson: c.descriptionJson,
        icon: c.icon,
        sortOrder: c.sortOrder,
        isActive: true,
        translationStatus: TranslationStatus.TO_VALIDATE,
        source: c.source,
      },
      create: {
        code: c.code,
        nameJson: c.nameJson,
        descriptionJson: c.descriptionJson,
        icon: c.icon,
        sortOrder: c.sortOrder,
        isActive: true,
        translationStatus: TranslationStatus.TO_VALIDATE,
        source: c.source,
      },
    });
    categoryIdByCode.set(c.code, category.id);
    stats.faqCategoriesUpserted++;
  }

  const faqItemSeeds = [
    {
      slug: 'mariage-documents',
      categoryCode: 'ETAT_CIVIL',
      questionJson: {
        ar: 'ما هي الوثائق المطلوبة لإبرام عقد زواج بالبلدية؟',
        fr: 'Quels documents sont nécessaires pour célébrer un mariage à la municipalité ?',
        en: 'Which documents are required to celebrate a marriage at the municipality?',
      },
      answerJson: {
        ar: `وفق الوثيقة الرسمية «عقود زواج»، يُطلب:
• مضمون ولادة لكل من الزوجين (مدة صلوحية 20 يوماً، دون التقيد بهذه المدة بالنسبة للأجانب)؛
• شهادة طبية لإتمام الزواج؛
• نسخة من بطاقة التعريف أو أي وثيقة رسمية تثبت هوية الزوجين؛
• إذن من المحكمة لمن هم دون السن القانوني؛
• موافقة الولي أو الأم بمفردها عند وفاة الأب بالنسبة للقاصر، أو إذن المحكمة عند امتناع الولي أو الأم؛
• مضمون وفاة الزوج أو الزوجة بالنسبة للأرامل؛
• نسخة من حكم الطلاق أو مضمون ولادة منصوص به على الطلاق بالنسبة للمطلقين؛
• بينة من القنصلية أو البعثة الدبلوماسية تشهد بإمكانية عقد الزواج بالنسبة للأجانب؛
• شهادة في عدم الارتباط بأي علاقة زوجية بالنسبة للأجانب؛
• بطاقة التعريف بالنسبة للشاهدين مع توفر الشروط القانونية؛
• تراخيص خاصة للعسكريين وأعوان السلك الدبلوماسي والمنتمين لقوات الأمن الداخلي والديوانة.
يُستحسن التأكد من القائمة عند إيداع الملف.`,
        fr: `Selon le document officiel « عقود زواج », il faut :
• un extrait de naissance pour chacun des époux (validité de 20 jours, les étrangers n’étant pas soumis à cette durée) ;
• un certificat médical prénuptial ;
• une copie de la carte d’identité ou d’un document officiel d’identité ;
• une autorisation du tribunal pour les personnes mineures ;
• le consentement du tuteur ou de la mère seule en cas de décès du père pour le mineur, ou une autorisation du tribunal en cas de refus ;
• un acte de décès du conjoint pour les veufs et veuves ;
• une copie du jugement de divorce ou un extrait de naissance mentionnant le divorce ;
• une attestation consulaire ou diplomatique pour les étrangers ;
• un certificat de non-mariage pour les étrangers ;
• la carte d’identité des deux témoins, sous réserve des conditions légales ;
• les autorisations spécifiques pour les militaires, le personnel diplomatique, les forces de sécurité et les douanes.
Il est conseillé de confirmer la liste au dépôt du dossier.`,
        en: `According to the official document “عقود زواج”, the following are required:
• a birth certificate for each spouse (valid 20 days; foreign nationals are not subject to this validity period);
• a premarital medical certificate;
• a copy of the identity card or an official identity document;
• court authorisation for minors;
• consent of the guardian or the mother alone if the father is deceased, or court authorisation if consent is refused;
• the spouse’s death certificate for widows and widowers;
• a copy of the divorce judgment or a birth certificate mentioning the divorce;
• a consular or diplomatic certificate for foreign nationals;
• a certificate of non-marriage for foreign nationals;
• identity cards for both witnesses, subject to legal conditions;
• specific authorisations for military personnel, diplomats, security forces and customs officers.
It is advisable to confirm the list when filing the application.`,
      },
      keywordsJson: {
        ar: 'زواج عقد مضمون ولادة شهادة طبية وثائق',
        fr: 'mariage acte naissance certificat médical dossier',
        en: 'marriage birth certificate medical documents',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: true,
      sortOrder: 1,
      source: 'عقود زواج.pdf',
    },
    {
      slug: 'etat-civil-permanence-samedi',
      categoryCode: 'ETAT_CIVIL',
      questionJson: {
        ar: 'هل تؤمّن مصلحة الحالة المدنية حصة استمرار يوم السبت؟',
        fr: 'Le service de l’état civil assure-t-il une permanence le samedi ?',
        en: 'Does the civil status service operate on Saturdays?',
      },
      answerJson: {
        ar: 'نعم. يعلم الكاتب العام المكلف بتسيير شؤون بلدية تطاوين الجنوبية أنه يتم تأمين حصص استمرار بمصلحة الحالة المدنية أسبوعياً يوم السبت من الساعة 09:00 إلى الساعة 12:00 بداية من يوم السبت 03 جانفي 2026. توقيت بقية أيام الأسبوع غير مذكور في البلاغ.',
        fr: 'Oui. Le secrétaire général chargé de la gestion de la Commune de Tataouine Sud annonce des permanences hebdomadaires du service de l’état civil chaque samedi de 09h00 à 12h00 à compter du samedi 03 janvier 2026. Les horaires des autres jours de la semaine ne figurent pas dans le communiqué.',
        en: 'Yes. The Secretary General in charge of Tataouine South Municipality announces weekly civil status shifts every Saturday from 09:00 to 12:00 starting Saturday, 3 January 2026. Weekday opening hours are not stated in the notice.',
      },
      keywordsJson: {
        ar: 'الحالة المدنية السبت استمرار توقيت ساعات',
        fr: 'état civil samedi permanence horaires ouverture',
        en: 'civil status Saturday shift opening hours',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: true,
      sortOrder: 2,
      source: 'اعلانات/610599932_1188479923394915_9126097062089428719_n.jpg',
    },
    {
      slug: 'acces-information-demande',
      categoryCode: 'ACCES_INFO',
      questionJson: {
        ar: 'كيف أقدّم مطلب نفاذ إلى وثيقة إدارية؟',
        fr: 'Comment déposer une demande d’accès à un document administratif ?',
        en: 'How can I request access to an administrative document?',
      },
      answerJson: {
        ar: `يُستعمل مطلب النفاذ إلى وثيقة إدارية المخصص لهذا الغرض، مع مراعاة الإرشادات التالية:
• المطلب خاص بوثيقة إدارية واحدة؛
• وضع علامة (×) في الخانة المناسبة؛
• ذكر رقم بطاقة التعريف الوطنية أو جواز السفر بالنسبة للأجنبي؛
• إرفاق ما يثبت صفة الممثل القانوني عند الاقتضاء؛
• تحديد الهوية والعنوان والهاتف والفاكس والبريد الإلكتروني؛
• وصف الوثيقة الإدارية والهيكل المعني والمرجع إن وُجد؛
• اختيار الصورة المطلوبة: الاطلاع على عين المكان، نسخة ورقية، نسخة إلكترونية، أو نسخة مرقونة للعبارات المسجلة سمعياً أو بصرياً؛
• تأريخ المطلب وإمضاؤه.
يُسجّل المطلب بالمرجع الخاص بالسجل المتابعة لدى المكلف بالإعلام والنفاذ إلى الوثائق الإدارية.`,
        fr: `Utiliser le formulaire officiel de demande d’accès à une document administratif, en respectant les indications suivantes :
• une demande porte sur un seul document administratif ;
• cocher la case correspondante ;
• indiquer le numéro de la carte d’identité nationale ou du passeport pour un étranger ;
• joindre, le cas échéant, la preuve de la qualité de représentant légal ;
• fournir l’identité, l’adresse, le téléphone, le fax et l’adresse électronique ;
• identifier le document administratif, l’administration concernée et la référence éventuelle ;
• choisir la forme souhaitée : consultation sur place, copie papier, copie électronique ou copie transcrite des enregistrements sonores ou visuels ;
• dater et signer la demande.
La demande est inscrite au registre de suivi des demandes d’accès auprès du chargé de l’information et de l’accès aux documents administratifs.`,
        en: `Use the official access-to-documents request form and follow these instructions:
• one request covers one administrative document only;
• tick the relevant box;
• provide the national identity card number or passport number for foreign nationals;
• attach proof of legal-representative status where applicable;
• provide identity, address, telephone, fax and email;
• identify the administrative document, the department concerned and any reference;
• choose the requested format: on-site consultation, paper copy, electronic copy or transcribed copy of audio or visual recordings;
• date and sign the request.
The request is entered in the access-request register kept by the information and access officer.`,
      },
      keywordsJson: {
        ar: 'نفاذ معلومة وثيقة إدارية مطلب نموذج',
        fr: 'accès information document administratif demande formulaire',
        en: 'access information administrative document request form',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: true,
      sortOrder: 1,
      source: 'تفاذ للمعلومة.pdf',
    },
    {
      slug: 'permis-batir-documents',
      categoryCode: 'URBANISME',
      questionJson: {
        ar: 'ما هي الوثائق اللازمة للحصول على رخصة بناء؟',
        fr: 'Quels sont les documents nécessaires pour une demande de permis de bâtir ?',
        en: 'Which documents are required for a building permit application?',
      },
      answerJson: {
        ar: `وفق الوثيقة الرسمية «رخصة بناء»، يشتمل الملف على:
• مطلب كتابي موجه إلى السلطة البلدية المختصة حسب النموذج المعتمد؛
• 6 أمثلة هندسية؛
• نسختان من شهادة الملكية (إحداهما أصلية) محيّنة، أو نسختان من عقد بيع ومحضر التحويز بالنسبة للمقاسم المشتراة من وكالة التصرف في أملاك الدولة؛
• نسختان من شهادة الإبراء (للعقارات المبنية أو غير المبنية)؛
• نسختان من وصل الدخل السنوي من القباضة المالية؛
• نسختان من بطاقة التعريف الوطنية؛
• ظرفان متنبران يحملان عنوان المعني بالأمر؛
• قرار تصفيف الملك العمومي للطرقات بالنسبة للمشاريع المحاذية للطرقات المرقمة؛
• قرار تصفيف الملك العمومي البحري بالنسبة للمشاريع المحاذية للبحر؛
• بطاقة إرشادات فنية ممضاة من المهندس المعماري مصمم المشروع، باستثناء الحالات التي لا تقتضي الاستعانة بمهندس معماري؛
• دراسة فنية للنجاعة الحرارية للمباني المعدة للسكن الجماعي أو المكاتب التي تتجاوز المساحة المغطاة فيها الحد المنصوص عليه بالتراتيب.`,
        fr: `Selon le document officiel « رخصة بناء », le dossier comprend :
• une demande écrite adressée à l’autorité municipale compétente selon le modèle prévu ;
• 6 exemplaires de plans d’architecture ;
• 2 copies du titre de propriété (dont un original) actualisé, ou 2 copies du contrat de vente et du procès-verbal d’attribution pour les lots acquis auprès de l’AFH ;
• 2 copies du quitus (immeubles bâtis ou non bâtis) ;
• 2 copies du reçu de revenu annuel délivré par la recette des finances ;
• 2 copies de la carte d’identité nationale ;
• 2 enveloppes timbrées portant l’adresse de l’intéressé ;
• la décision d’alignement du domaine public routier pour les projets longeant des routes numérotées ;
• la décision d’alignement du domaine public maritime pour les projets situés en bord de mer ;
• une fiche technique signée par l’architecte concepteur, sauf dans les cas ne nécessitant pas le recours à un architecte ;
• une étude technique d’efficacité thermique pour les bâtiments d’habitat collectif et les bureaux dépassant le seuil de surface couverte fixé par la réglementation.`,
        en: `According to the official document “رخصة بناء”, the application file includes:
• a written request addressed to the competent municipal authority using the prescribed form;
• 6 sets of architectural drawings;
• 2 copies of the updated ownership title (one original), or 2 copies of the sale contract and allocation report for plots purchased from AFH;
• 2 copies of the quitus certificate (built or unbuilt property);
• 2 copies of the annual income receipt issued by the tax office;
• 2 copies of the national identity card;
• 2 stamped envelopes bearing the applicant’s address;
• the road public-domain alignment decision for projects bordering numbered roads;
• the maritime public-domain alignment decision for projects bordering the sea;
• a technical guidance sheet signed by the project architect, except where an architect is not required;
• a thermal-efficiency technical study for collective housing and office buildings exceeding the covered-area threshold set by regulation.`,
      },
      keywordsJson: {
        ar: 'رخصة بناء تعمير وثائق أمثلة هندسية شهادة ملكية',
        fr: 'permis bâtir construction urbanisme documents plans architecte',
        en: 'building permit construction planning documents drawings architect',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: true,
      sortOrder: 1,
      source: 'رخصة بناء.pdf',
    },
    {
      slug: 'raccordement-reseaux-documents',
      categoryCode: 'RESEAUX',
      questionJson: {
        ar: 'ما هي الوثائق المطلوبة للربط بالشبكات العمومية (الماء والكهرباء والتطهير)؟',
        fr: 'Quels documents sont exigés pour le raccordement aux réseaux publics (eau, électricité, assainissement) ?',
        en: 'Which documents are required to connect to public networks (water, electricity, sanitation)?',
      },
      answerJson: {
        ar: `وفق الوثيقة الرسمية «مطلب ترخيص ماء و ضو»، يشتمل الملف على:
• مطلب كتابي يبين موضوع الطلب وعنوان المسكن المعني بالربط؛
• نسخة من بطاقة التعريف الوطنية لطالب الرخصة؛
• شهادة الإبراء؛
• وثيقة الملكية أو التصرف في العقار؛
• مثال موقعي؛
• مثال الحالة الموجودة؛
• صورة شمسية حديثة العهد للبناية؛
• كل وثيقة ترى اللجنة فائدة في تقديمها.`,
        fr: `Selon le document officiel « مطلب ترخيص ماء و ضو », le dossier comprend :
• une demande écrite précisant l’objet de la demande et l’adresse du logement concerné ;
• une copie de la carte d’identité nationale du demandeur ;
• un quitus ;
• un document de propriété ou de disposition du bien ;
• un plan de situation ;
• un plan de l’état existant ;
• une photo récente du bâtiment ;
• tout document que la commission juge utile de produire.`,
        en: `According to the official document “مطلب ترخيص ماء و ضو”, the file includes:
• a written request stating the purpose and the address of the dwelling to be connected;
• a copy of the applicant’s national identity card;
• a quitus certificate;
• an ownership or property-disposition document;
• a location plan;
• an existing-state plan;
• a recent photograph of the building;
• any document the committee considers useful.`,
      },
      keywordsJson: {
        ar: 'ربط شبكات ماء كهرباء تطهير ترخيص وثائق شهادة إبراء',
        fr: 'raccordement réseaux eau électricité assainissement autorisation documents quitus',
        en: 'connection networks water electricity sanitation permit documents',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: true,
      sortOrder: 1,
      source: 'مطلب ترخيص ماء و ضو.pdf',
    },
    {
      slug: 'raccordement-batiment-non-conforme',
      categoryCode: 'RESEAUX',
      questionJson: {
        ar: 'ما هو الإجراء المتبع لطلب ربط بناء أقيم خارج التراتيب العمرانية بالشبكات العمومية؟',
        fr: 'Quelle est la procédure pour demander le raccordement aux réseaux publics d’une construction édifiée en dehors des règles d’urbanisme ?',
        en: 'What is the procedure for requesting a public-network connection for a building erected outside planning rules?',
      },
      answerJson: {
        ar: `بمقتضى مقرر عدد 01 المؤرخ في 02 جانفي 2024، أُحدثت ببلدية تطاوين الجنوبية لجنة لدراسة مطالب الحصول على التراخيص الاستثنائية لربط المساكن الفردية بالشبكات العمومية (ماء، كهرباء، غاز، تطهير...) بالنسبة للبناءات المقامة خلافاً للتراتيب العمرانية.
تدرس اللجنة توفر الشروط، وخاصة:
• ألا تكون البناية مقامة ضمن المناطق أو الأجزاء أو المساحات المخصصة للشبكات العمومية أو بحرمة الطريق أو بالمناطق الخضراء أو في مجال ارتفاعات الملك العمومي البحري أو المياه أو تحت الضغط العالي أو المناطق المحجر بها البناء؛
• ألا تكون البناية مشمولة بأي إجراء قضائي أو محل نزاع استحقاقي مع الغير.
تتركب اللجنة من الكاتب العام رئيساً، والقابض البلدي، وممثل عن مركز الحرس البلدي، وممثل عن المصلحة الفنية للبلدية، وممثل عن STEG أو SONEDE أو ONAS حسب الحالة.`,
        fr: `Par décision n° 01 du 02 janvier 2024, une commission a été créée à la Commune de Tataouine Sud pour examiner les demandes d’autorisation exceptionnelle de raccordement des logements individuels aux réseaux publics (eau, électricité, gaz, assainissement, etc.) pour les constructions édifiées en violation des règles d’urbanisme.
La commission vérifie notamment :
• que la construction ne se situe pas dans les zones ou emprises réservées aux réseaux publics, dans le recul routier, dans les espaces verts, dans le domaine public maritime ou hydraulique, sous une ligne à haute tension ou dans une zone où construire est interdit ;
• que la construction ne fait l’objet d’aucune procédure judiciaire ni d’un litige de propriété avec un tiers.
La commission est présidée par le secrétaire général et comprend le receveur municipal, un représentant du centre de la Garde nationale, un représentant du service technique municipal et un représentant de la STEG, de la SONEDE ou de l’ONAS selon le cas.`,
        en: `Under Decision No. 01 of 2 January 2024, a committee was established at Tataouine South Municipality to examine applications for exceptional authorisation to connect individual dwellings to public networks (water, electricity, gas, sanitation, etc.) where buildings were erected in breach of planning rules.
The committee verifies in particular that:
• the building is not located in areas or reserves intended for public networks, within road setbacks, in green areas, in the public maritime or water domain, under high-voltage lines or in areas where construction is prohibited;
• the building is not subject to any judicial procedure or ownership dispute with a third party.
The committee is chaired by the Secretary General and includes the municipal receiver, a representative of the National Guard centre, a representative of the municipal technical service and a representative of STEG, SONEDE or ONAS as applicable.`,
      },
      keywordsJson: {
        ar: 'ربط استثنائي بناء خارج التراتيب لجنة الماء الكهرباء التطهير',
        fr: 'raccordement exceptionnel construction non conforme urbanisme commission réseaux',
        en: 'exceptional connection non-compliant building planning committee networks',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: false,
      sortOrder: 2,
      source: 'قرارا سنة 2024/قرار 01 لجنة فنية.docx',
    },
    {
      slug: 'dechets-hors-conteneurs',
      categoryCode: 'PROPRETE',
      questionJson: {
        ar: 'ما هي الخطايا الإدارية المترتبة عن رمي الفضلات خارج الحاويات أو على جوانب الطرقات؟',
        fr: 'Quelles amendes administratives s’appliquent en cas de dépôt de déchets hors des conteneurs ou sur les bordures de routes ?',
        en: 'Which administrative fines apply for dumping waste outside containers or along roadsides?',
      },
      answerJson: {
        ar: `بمقتضى القرار عدد 02 المؤرخ في 22 جانفي 2026 المتعلق بتحديد الخطايا الإدارية لمخالفة التراتيب الخصوصية لحفظ الصحة والنظافة العامة، تُحدد بعض الخطايا كما يلي:
• رمي الفضلات المختلفة على جوانب الطرقات: 500 دينار؛
• رمي الفضلات خارج الحاويات المخصصة لها: 300 دينار؛
• إلقاء الأتربة وفواضل البناء والفضلات المختلفة بمجاري الأودية: 500 دينار؛
• حرق الفضلات بمختلف أنواعها: 500 دينار؛
• صب المرجين على قارعة الطريق: 1000 دينار؛
• ترك أثاث أو معدات أو هياكل وسائل نقل بالأرصفة أو الطرقات أو الساحات أو الحدائق العمومية: 500 دينار؛
• إتلاف الحاويات أو السلات المخصصة للفضلات: 500 دينار.
القائمة الكاملة والتفاصيل الأخرى واردة بالقرار المنشور ضمن الوثائق البلدية.`,
        fr: `Selon la décision n° 02 du 22 janvier 2026 fixant les amendes administratives pour violation des règles de salubrité et de propreté publique, certaines amendes sont notamment :
• dépôt de déchets divers sur les bordures des routes : 500 dinars ;
• dépôt de déchets en dehors des conteneurs prévus à cet effet : 300 dinars ;
• dépôt de terre, gravats et autres déchets dans les lits d’oueds : 500 dinars ;
• incinération de déchets de toute nature : 500 dinars ;
• déversement de margines sur le bord de la route : 1 000 dinars ;
• abandon de meubles, équipements ou carcasses de véhicules sur les trottoirs, routes, places, jardins publics : 500 dinars ;
• détérioration des conteneurs ou corbeilles à déchets : 500 dinars.
La liste complète et les autres précisions figurent dans la décision publiée parmi les documents municipaux.`,
        en: `Under Decision No. 02 of 22 January 2026 setting administrative fines for breaches of public health and cleanliness rules, the following fines apply in particular:
• dumping various waste along roadsides: 500 dinars;
• dumping waste outside the designated containers: 300 dinars;
• dumping soil, rubble and other waste into wadi beds: 500 dinars;
• burning waste of any kind: 500 dinars;
• discharging olive-mill wastewater (margines) onto the roadside: 1,000 dinars;
• leaving furniture, equipment or vehicle carcasses on pavements, roads, squares or public gardens: 500 dinars;
• damaging waste containers or baskets: 500 dinars.
The full list and further details appear in the decision published among the municipal documents.`,
      },
      keywordsJson: {
        ar: 'خطايا نظافة فضلات حاويات طرقات أودية حرق مرجين',
        fr: 'amendes propreté déchets conteneurs routes oueds incinération margines',
        en: 'fines cleanliness waste containers roads wadis burning margins',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: true,
      sortOrder: 1,
      source: 'قرارات سنة 2026/قرار  عدد 02 يتعلق بتحديد خطايا مخالفة التراتيب الخصوصية لحفظ الصحة والنظافة.docx',
    },
    {
      slug: 'commerces-conteneurs',
      categoryCode: 'PROPRETE',
      questionJson: {
        ar: 'ما هي الالتزامات المفروضة على المحلات التجارية والمقاهي والمطاعم في مجال النظافة؟',
        fr: 'Quelles obligations de propreté s’imposent aux commerces, cafés et restaurants ?',
        en: 'Which cleanliness obligations apply to shops, cafés and restaurants?',
      },
      answerJson: {
        ar: `بمقتضى القرار البلدي عدد 02 لسنة 2026، من بين الالتزامات والخطايا المرتبطة بها:
• تخصيص حاويات مهيأة للغرض داخل المحلات المفتوحة للعموم كالمقاهي والمطاعم والنزل وغيرها، وتُحدد خطية عدم القيام بذلك بـ 500 دينار؛
• إبرام اتفاقيات رفع الفضلات غير المنزلية مع البلدية أو الخواص، وتُحدد خطية عدم القيام بذلك بـ 500 دينار؛
• توفير وصيانة وتنظيف المركبات الصحية داخل المحلات لممارسة الأنشطة التجارية أو الحرفية طبقاً للشروط الصحية المحددة من قبل البلدية، وتُحدد خطية الإخلال بذلك بـ 300 دينار؛
• تجنب تلويث الأرصفة أو الطرقات أو الساحات العمومية من جراء تصريف المياه المستعملة من المحلات، وتُحدد خطية ذلك بـ 300 دينار.`,
        fr: `Selon la décision municipale n° 02 de 2026, les obligations et amendes associées comprennent notamment :
• prévoir des conteneurs adaptés à l’intérieur des établissements ouverts au public tels que cafés, restaurants et hôtels, sous peine d’une amende de 500 dinars ;
• conclure des conventions d’enlèvement des déchets non ménagers avec la municipalité ou des opérateurs privés, sous peine d’une amende de 500 dinars ;
• fournir, entretenir et nettoyer les installations sanitaires des locaux d’activité commerciale ou artisanale conformément aux conditions sanitaires fixées par la municipalité, sous peine d’une amende de 300 dinars ;
• éviter de souiller les trottoirs, routes ou places publiques par le rejet des eaux usées des locaux, sous peine d’une amende de 300 dinars.`,
        en: `Under Municipal Decision No. 02 of 2026, the obligations and related fines include:
• providing suitable containers inside public-access premises such as cafés, restaurants and hotels, failing which a 500-dinar fine applies;
• concluding non-household waste collection agreements with the municipality or private operators, failing which a 500-dinar fine applies;
• providing, maintaining and cleaning sanitary facilities in commercial or craft premises in accordance with the health conditions set by the municipality, failing which a 300-dinar fine applies;
• avoiding soiling pavements, roads or public squares by discharging wastewater from premises, failing which a 300-dinar fine applies.`,
      },
      keywordsJson: {
        ar: 'محلات تجارية مقاهي مطاعم حاويات فضلات نظافة مركبات صحية',
        fr: 'commerces cafés restaurants conteneurs déchets propreté sanitaires',
        en: 'shops cafés restaurants containers waste cleanliness sanitary',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: false,
      sortOrder: 2,
      source: 'قرارات سنة 2026/قرار  عدد 02 يتعلق بتحديد خطايا مخالفة التراتيب الخصوصية لحفظ الصحة والنظافة.docx',
    },
    {
      slug: 'marche-ksar-ouled-debbab-jour',
      categoryCode: 'MARCHES_ADMIN',
      questionJson: {
        ar: 'في أي يوم ومكان يُنتصب السوق الأسبوعي بقصر أولاد دباب؟',
        fr: 'Quel jour et à quel emplacement se tient le marché hebdomadaire de Ksar Ouled Debbab ?',
        en: 'On which day and where is the Ksar Ouled Debbab weekly market held?',
      },
      answerJson: {
        ar: 'أصبح يوم انتصاب السوق الأسبوعية بمنطقة قصر أولاد دباب هو يوم الاثنين من كل أسبوع عوضاً عن يوم السبت، وذلك بمقتضى القرار البلدي المتعلق بتغيير يوم ومكان الانتصاب والمصادق عليه بمحضر الجلسة الإدارية المنعقدة بتاريخ 15 جانفي 2025. كما تم تغيير مكان السوق وضبط حدوده بداية من التقاطع بين الطريق المؤدي للمزطورية والطريق المؤدي إلى حي الزهور على الجهة اليسرى حسب المثال المصاحب.',
        fr: 'Le marché hebdomadaire de Ksar Ouled Debbab se tient désormais chaque lundi au lieu du samedi, en application de la décision municipale modifiant le jour et le lieu d’implantation, approuvée par le procès-verbal de la réunion administrative du 15 janvier 2025. L’emplacement a également été modifié : il commence à l’intersection entre la route de Maztouria et la route menant au quartier Ezzouhour, sur le côté gauche, conformément au plan joint.',
        en: 'The Ksar Ouled Debbab weekly market is now held every Monday instead of Saturday, under the municipal decision changing the market day and location approved by the minutes of the administrative meeting of 15 January 2025. The location was also changed to start at the intersection of the Maztouria road and the road leading to Ezzouhour district, on the left side, in accordance with the attached plan.',
      },
      keywordsJson: {
        ar: 'سوق أسبوعي قصر أولاد دباب الاثنين السبت المزطورية حي الزهور',
        fr: 'marché hebdomadaire Ksar Ouled Debbab lundi samedi Maztouria Ezzouhour',
        en: 'weekly market Ksar Ouled Debbab Monday Saturday Maztouria Ezzouhour',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: true,
      sortOrder: 1,
      source: 'قرارات سنة 2025/قرار تغيير مكان و يوم انتصاب  سوق بلدي.docx ; محاضر جلسات ادارية 2025/محضر جلسة اسواق اسبوعية.docx',
    },
    {
      slug: 'vente-hors-marche',
      categoryCode: 'MARCHES_ADMIN',
      questionJson: {
        ar: 'ما هي الخطية المترتبة عن الانتصاب خارج الأسواق البلدية؟',
        fr: 'Quelle amende s’applique en cas d’installation en dehors des marchés municipaux ?',
        en: 'What fine applies for setting up outside municipal markets?',
      },
      answerJson: {
        ar: 'حُددت خطية الانتصاب خارج الأسواق البلدية بـ 500 دينار بمقتضى القرار البلدي عدد 02 المؤرخ في 22 جانفي 2026 المتعلق بتحديد الخطايا الإدارية لمخالفة التراتيب الخصوصية لحفظ الصحة والنظافة العامة.',
        fr: 'L’installation en dehors des marchés municipaux est passible d’une amende de 500 dinars, en vertu de la décision municipale n° 02 du 22 janvier 2026 fixant les amendes administratives pour violation des règles de salubrité et de propreté publique.',
        en: 'Setting up outside municipal markets is subject to a 500-dinar fine under Municipal Decision No. 02 of 22 January 2026 setting administrative fines for breaches of public health and cleanliness rules.',
      },
      keywordsJson: {
        ar: 'انتصاب خارج الأسواق البلدية خطية 500 دينار',
        fr: 'installation hors marchés municipaux amende 500 dinars',
        en: 'selling outside municipal markets fine 500 dinars',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: false,
      sortOrder: 2,
      source: 'قرارات سنة 2026/قرار  عدد 02 يتعلق بتحديد خطايا مخالفة التراتيب الخصوصية لحفظ الصحة والنظافة.docx',
    },
    {
      slug: 'contacts-services-municipaux',
      categoryCode: 'MARCHES_ADMIN',
      questionJson: {
        ar: 'كيف يمكن الاتصال ببلدية تطاوين الجنوبية ومصالحها؟',
        fr: 'Comment contacter la Commune de Tataouine Sud et ses services ?',
        en: 'How can I contact Tataouine South Municipality and its services?',
      },
      answerJson: {
        ar: `تتمثل البيانات المؤكدة في الوثائق المصدرية في:
• العنوان: مفترق المزطورية 3200، تطاوين؛
• الهاتف: 75.862.634 / 75.862.638؛
• الفاكس: 75.862.637.
أما البريد الإلكتروني وأوقات العمل الإدارية فلم يقع النص عليهما في المصادر المتوفرة ويجب استكمالهما (${PLACEHOLDER_TATAOUINE}). يمكن أيضاً استعمال صفحة الاتصال وخدمة الشكاوى بالبوابة.`,
        fr: `Les coordonnées confirmées par les documents sources sont :
• adresse : Déviation Maztouria 3200, Tataouine ;
• téléphone : 75.862.634 / 75.862.638 ;
• fax : 75.862.637.
L’adresse électronique et les horaires d’ouverture administratifs ne figurent pas dans les sources disponibles et doivent être complétés (${PLACEHOLDER_TATAOUINE}). La page contact et le service de réclamations du portail peuvent également être utilisés.`,
        en: `The contact details confirmed by the source documents are:
• address: Déviation Maztouria 3200, Tataouine;
• telephone: 75.862.634 / 75.862.638;
• fax: 75.862.637.
The email address and administrative opening hours are not stated in the available sources and must be completed (${PLACEHOLDER_TATAOUINE}). The portal contact page and complaints service can also be used.`,
      },
      keywordsJson: {
        ar: 'اتصال هاتف عنوان فاكس بلدية تطاوين الجنوبية',
        fr: 'contact téléphone adresse fax mairie Tataouine Sud',
        en: 'contact phone address fax Tataouine South municipality',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: false,
      sortOrder: 1,
      source: 'ميزانية 2026/مؤيدات الميزانية.docx ; pnud.docx',
    },
    {
      slug: 'missions-services-techniques',
      categoryCode: 'MARCHES_ADMIN',
      questionJson: {
        ar: 'ما هي مهام المصلحة الفنية البلدية ومن أتصل به بشأن التنوير والطرقات والنظافة؟',
        fr: 'Quelles sont les missions du service technique municipal et qui contacter pour l’éclairage, la voirie et la propreté ?',
        en: 'What are the municipal technical service’s duties and whom should I contact about lighting, roads and cleanliness?',
      },
      answerJson: {
        ar: `بمقتضى قرار التنظيم الهيكلي عدد 07 لسنة 2024، تشتمل المصلحة الفنية على:
• قسم النظافة والمحيط: نظافة الشوارع والساحات والحدائق، رفع الفضلات المنزلية وفواضل البناء والفضلات التجارية والصناعية، صيانة المناطق الخضراء ومجاري المياه المستعملة؛
• قسم الأشغال والطرقات والتنوير: صيانة الطرقات البلدية والأرصفة وشبكة التنوير العمومي؛
• قسم التهيئة والتراخيص العمرانية: دراسة ملفات رخص البناء والتقاسم ومتابعة التهيئة العمرانية؛
• قسم الورشة والصيانة.
يمكن الاتصال بالبلدية على الأرقام 75.862.634 / 75.862.638، مع العلم أن الأرقام المباشرة وأوقات عمل الأقسام غير مذكورة في المصادر (${PLACEHOLDER_TATAOUINE}).`,
        fr: `Selon la décision d’organisation structurelle n° 07 de 2024, le service technique comprend :
• le service de la propreté et de l’environnement : propreté des rues, places et jardins, enlèvement des ordures ménagères, déblais de construction et déchets commerciaux et industriels, entretien des espaces verts et des réseaux d’eaux usées ;
• le service des travaux, de la voirie et de l’éclairage : entretien des routes municipales, des trottoirs et du réseau d’éclairage public ;
• le service de l’aménagement et des autorisations d’urbanisme : instruction des permis de bâtir et des lotissements, suivi de l’urbanisme ;
• le service de l’atelier et de la maintenance.
La municipalité est joignable au 75.862.634 / 75.862.638 ; les lignes directes et horaires des services ne figurent pas dans les sources (${PLACEHOLDER_TATAOUINE}).`,
        en: `Under organisational Decision No. 07 of 2024, the technical service includes:
• the cleanliness and environment unit: cleaning streets, squares and gardens; collecting household waste, construction rubble and commercial/industrial waste; maintaining green spaces and wastewater networks;
• the works, roads and lighting unit: maintaining municipal roads, pavements and the public lighting network;
• the planning and urban-permit unit: processing building and subdivision permits and monitoring urban planning;
• the workshop and maintenance unit.
The municipality can be reached on 75.862.634 / 75.862.638; direct service lines and opening hours are not stated in the sources (${PLACEHOLDER_TATAOUINE}).`,
      },
      keywordsJson: {
        ar: 'المصلحة الفنية التنوير الطرقات النظافة المحيط مهام',
        fr: 'service technique éclairage voirie propreté environnement missions',
        en: 'technical service lighting roads cleanliness environment duties',
      },
      validationStatus: FaqValidationStatus.VALIDATED,
      isFeatured: false,
      sortOrder: 2,
      source: 'قرارا سنة 2024/قرار التنظيم الهيكلي قـــــرار عـدد07.docx ; ميزانية 2026/مؤيدات الميزانية.docx',
    },
    {
      slug: 'collecte-jour-horaire',
      categoryCode: 'PROPRETE',
      questionJson: {
        ar: 'ما هي أيام وساعات جمع الفضلات المنزلية في حيي؟',
        fr: 'Quels sont les jours et horaires de collecte des ordures ménagères dans mon quartier ?',
        en: 'What are the household waste collection days and times in my neighbourhood?',
      },
      answerJson: {
        ar: `لم يتم العثور في الوثائق المصدرية المتاحة على جدول تفصيلي لأيام وساعات جمع الفضلات حسب الأحياء. لذلك تعرض رزنامة الجمع الحالية الأحياء والقطاعات الواردة في وثائق البلدية مع الإشارة إلى أن الجدول في انتظار الاستكمال (${PLACEHOLDER_TATAOUINE}). يُرجى عدم الاعتماد على أي توقيت غير منشور، والاطلاع على صفحة رزنامة الجمع بعد تحيينها من المصلحة الفنية.`,
        fr: `Les documents sources disponibles ne contiennent pas de calendrier détaillé des jours et horaires de collecte par quartier. La rubrique calendrier présente donc les quartiers et secteurs cités dans les documents municipaux en signalant que le planning reste à compléter (${PLACEHOLDER_TATAOUINE}). Il est conseillé de ne pas se fier à un horaire non publié et de consulter la page du calendrier après sa mise à jour par le service technique.`,
        en: `The available source documents do not include a detailed collection-day and time schedule by neighbourhood. The calendar section therefore lists the neighbourhoods and sectors mentioned in municipal documents while clearly indicating that the schedule remains to be completed (${PLACEHOLDER_TATAOUINE}). Residents should not rely on unpublished times and should check the calendar page after it is updated by the technical service.`,
      },
      keywordsJson: {
        ar: 'جمع الفضلات أيام ساعات حي رزنامة',
        fr: 'collecte ordures jours horaires quartier calendrier',
        en: 'waste collection days times neighbourhood calendar',
      },
      validationStatus: FaqValidationStatus.TO_VALIDATE,
      isFeatured: false,
      sortOrder: 3,
      source: 'PLAN_COLLECTE_A_COMPLETER',
    },
  ];

  for (const item of faqItemSeeds) {
    const categoryId = categoryIdByCode.get(item.categoryCode);
    if (!categoryId) continue;
    await prisma.faqItem.upsert({
      where: { slug: item.slug },
      update: {
        categoryId,
        questionJson: item.questionJson,
        answerJson: item.answerJson,
        keywordsJson: item.keywordsJson,
        validationStatus: item.validationStatus,
        isFeatured: item.isFeatured,
        isActive: true,
        sortOrder: item.sortOrder,
        status: PublishStatus.PUBLISHED,
        translationStatus: TranslationStatus.TO_VALIDATE,
        source: item.source,
      },
      create: {
        slug: item.slug,
        categoryId,
        questionJson: item.questionJson,
        answerJson: item.answerJson,
        keywordsJson: item.keywordsJson,
        validationStatus: item.validationStatus,
        isFeatured: item.isFeatured,
        isActive: true,
        sortOrder: item.sortOrder,
        status: PublishStatus.PUBLISHED,
        translationStatus: TranslationStatus.TO_VALIDATE,
        source: item.source,
      },
    });
    stats.faqItemsUpserted++;
  }

  console.log('=== RAPPORT IMPORT DOC PNUD ===');
  console.log(JSON.stringify(stats, null, 2));
}

main()
  .catch((e) => {
    console.error('[import-doc-pnud] Erreur fatale:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
