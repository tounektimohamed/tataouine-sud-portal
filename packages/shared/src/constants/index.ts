export const LOCALES = ['ar', 'fr', 'en'] as const;
export type LocaleCode = (typeof LOCALES)[number];

export const PLACEHOLDER_TATAOUINE = '[À_COMPLÉTER_TATAOUINE_SUD]';

export const ROLES = [
  'SUPER_ADMIN',
  'MUNICIPAL_EDITOR',
  'TECHNICAL_AGENT',
  'PORTFOLIO_OWNER',
  'CITIZEN',
] as const;
export type RoleCode = (typeof ROLES)[number];

export const PUBLISH_STATUSES = ['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED'] as const;
export type PublishStatusCode = (typeof PUBLISH_STATUSES)[number];

export const MENU_LOCATIONS = [
  'TOP_BAR',
  'HEADER_MAIN',
  'HEADER_RUBRIQUES',
  'FOOTER_COL_1',
  'FOOTER_COL_2',
  'FOOTER_COL_3',
  'FOOTER_COL_4',
] as const;
export type MenuLocationCode = (typeof MENU_LOCATIONS)[number];

export const BLOCK_TYPES = [
  'HERO_BANNER',
  'QUICK_ACCESS_GRID',
  'NEWS_AGENDA_SPLIT',
  'KPI_PRESENTATION',
  'DOCS_SHOWCASE',
  'ONLINE_SERVICES',
  'SPACES_MOBILE_BANNER',
  'RICH_TEXT',
  'DATA_TABLE',
  'ORG_CHART',
  'COUNCIL_DIRECTORY',
  'PHOTO_ALBUM',
  'GIS_VIEWER',
  'COMPETITIONS_LIST',
  'CONTACT_SECTION',
] as const;
export type BlockTypeCode = (typeof BLOCK_TYPES)[number];

export const REQUEST_TYPES = [
  'BUILDING_PERMIT',
  'ELECTRICITY_PERMIT',
  'WATER_PERMIT',
  'COMPLAINT',
  'INFO_ACCESS',
  'CONTACT_INQUIRY',
] as const;
export type RequestTypeCode = (typeof REQUEST_TYPES)[number];

export const REQUEST_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ADDITIONAL_INFO_REQUIRED',
  'IN_PROGRESS',
  'RESOLVED',
  'APPROVED',
  'REJECTED',
] as const;
export type RequestStatusCode = (typeof REQUEST_STATUSES)[number];

export const PRIORITY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type PriorityLevelCode = (typeof PRIORITY_LEVELS)[number];

export const COMPLAINT_CATEGORIES = [
  'VOIRIE',
  'ECLAIRAGE_PUBLIC',
  'PROPRETE_ENVIRONNEMENT',
  'URBANISME',
  'EAU_ASSAINISSEMENT',
  'ESPACES_VERTS',
  'AUTRE',
] as const;
export type ComplaintCategoryCode = (typeof COMPLAINT_CATEGORIES)[number];

export const CRAFT_CATEGORIES = [
  'WEAVING_MARGOUM',
  'POTTERY_CERAMICS',
  'PALM_WEAVING',
  'TRADITIONAL_EMBROIDERY',
  'NATURAL_COSMETICS_HERBS',
  'TRADITIONAL_FOOD',
  'JEWELRY_SILVER',
  'OTHER',
] as const;
export type CraftCategoryCode = (typeof CRAFT_CATEGORIES)[number];

export const CRAFT_CATEGORY_META: Record<
  CraftCategoryCode,
  { ar: string; fr: string; en: string; colorHex: string }
> = {
  WEAVING_MARGOUM: {
    ar: 'النسيج والمرقوم والكليم',
    fr: 'Tissage, Margoum & Klim',
    en: 'Weaving, Margoum & Klim',
    colorHex: '#0E57CC',
  },
  POTTERY_CERAMICS: {
    ar: 'الفخار والخزف التقليدي',
    fr: 'Poterie & Céramique',
    en: 'Pottery & Ceramics',
    colorHex: '#C2591A',
  },
  PALM_WEAVING: {
    ar: 'السعفيات والألياف النباتية',
    fr: 'Vannerie & Fibres de palmier',
    en: 'Palm & Reed Weaving',
    colorHex: '#148B5B',
  },
  TRADITIONAL_EMBROIDERY: {
    ar: 'التطريز واللباس التقليدي',
    fr: 'Broderie & Tenues traditionnelles',
    en: 'Embroidery & Traditional Attire',
    colorHex: '#7255B3',
  },
  NATURAL_COSMETICS_HERBS: {
    ar: 'المنتجات الطبيعية والأعشاب والزيوت',
    fr: 'Cosmétiques naturels & Plantes',
    en: 'Natural Cosmetics & Herbs',
    colorHex: '#16ABB5',
  },
  TRADITIONAL_FOOD: {
    ar: 'المنتجات الغذائية التقليدية والعولة',
    fr: 'Produits du terroir & Agro-alimentaire',
    en: 'Traditional Terroir Food',
    colorHex: '#D97706',
  },
  JEWELRY_SILVER: {
    ar: 'الحلي التقليدية والفضة',
    fr: 'Bijoux traditionnels & Argent',
    en: 'Traditional Jewelry & Silver',
    colorHex: '#02346D',
  },
  OTHER: {
    ar: 'صناعات تقليدية أخرى',
    fr: 'Autres métiers artisanaux',
    en: 'Other Traditional Crafts',
    colorHex: '#475569',
  },
};

export const PORTFOLIO_STATUSES = ['DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'SUSPENDED'] as const;
export type PortfolioStatusCode = (typeof PORTFOLIO_STATUSES)[number];

export const INQUIRY_TYPES = [
  'INVESTMENT',
  'PARTNERSHIP',
  'WHOLESALE_ORDER',
  'TRAINING_SUPPORT',
] as const;
export type InquiryTypeCode = (typeof INQUIRY_TYPES)[number];

// ============================================================
// PHASE 3 TER — Calendrier de collecte, Urgences, FAQ
// ============================================================

export const WASTE_TYPES = [
  'MENAGER',
  'RECYCLABLE',
  'ENCOMBRANTS',
  'VERTS',
  'AUTRE',
  'NON_RENSEIGNE',
] as const;
export type WasteTypeCode = (typeof WASTE_TYPES)[number];

export const WASTE_TYPE_LABELS: Record<WasteTypeCode, { ar: string; fr: string; en: string }> = {
  MENAGER: { ar: 'نفايات منزلية', fr: 'Ordures ménagères', en: 'Household waste' },
  RECYCLABLE: { ar: 'نفايات قابلة للرسكلة', fr: 'Recyclables', en: 'Recyclables' },
  ENCOMBRANTS: { ar: 'أثاث وأحجام كبيرة', fr: 'Encombrants', en: 'Bulky waste' },
  VERTS: { ar: 'فضلات نباتية', fr: 'Déchets verts', en: 'Green waste' },
  AUTRE: { ar: 'نوع آخر', fr: 'Autre', en: 'Other' },
  NON_RENSEIGNE: { ar: 'نوع الجمعية غير محدد', fr: 'Type de collecte à préciser', en: 'Collection type to be specified' },
};

export const ALERT_LEVELS = ['INFO', 'WARNING', 'URGENT'] as const;
export type AlertLevelCode = (typeof ALERT_LEVELS)[number];

export const FAQ_VALIDATION_STATUSES = ['VALIDATED', 'TO_VALIDATE'] as const;
export type FaqValidationStatusCode = (typeof FAQ_VALIDATION_STATUSES)[number];

// ============================================================
// PHASE 3 QUATER — Espace Femmes Entrepreneures
// ============================================================

export const FEMME_PORTFOLIO_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'VALIDATED',
  'PUBLISHED',
  'REJECTED',
  'SUSPENDED',
] as const;
export type FemmePortfolioStatusCode = (typeof FEMME_PORTFOLIO_STATUSES)[number];

export const FEMME_PORTFOLIO_STATUS_LABELS: Record<
  FemmePortfolioStatusCode,
  { ar: string; fr: string; en: string }
> = {
  DRAFT: { ar: 'مسودة', fr: 'Brouillon', en: 'Draft' },
  SUBMITTED: { ar: 'قيد المراجعة', fr: 'Soumis à validation', en: 'Submitted for review' },
  VALIDATED: { ar: 'تمت الموافقة', fr: 'Validé', en: 'Validated' },
  PUBLISHED: { ar: 'منشور', fr: 'Publié', en: 'Published' },
  REJECTED: { ar: 'مرفوض', fr: 'Refusé', en: 'Rejected' },
  SUSPENDED: { ar: 'معلّق', fr: 'Suspendu', en: 'Suspended' },
};

export const FEMME_MEDIA_KINDS = ['LOGO', 'COVER', 'GALLERY', 'PRODUCT'] as const;
export type FemmeMediaKindCode = (typeof FEMME_MEDIA_KINDS)[number];

export const FEMME_BLOCK_TYPES = ['TEXT', 'IMAGE', 'GALLERY', 'CONTACT'] as const;
export type FemmeBlockTypeCode = (typeof FEMME_BLOCK_TYPES)[number];

export const SIGNALEMENT_STATUSES = ['NEW', 'REVIEWED', 'DISMISSED'] as const;
export type SignalementStatusCode = (typeof SIGNALEMENT_STATUSES)[number];

export const SIGNALEMENT_REASONS = [
  'INCORRECT_INFORMATION',
  'INAPPROPRIATE_CONTENT',
  'CONTACT_ABUSE',
  'OTHER',
] as const;
export type SignalementReasonCode = (typeof SIGNALEMENT_REASONS)[number];

export const CONSENTEMENT_SCOPES = ['PUBLICATION', 'CONTACTS', 'IMAGE_RIGHTS'] as const;
export type ConsentementScopeCode = (typeof CONSENTEMENT_SCOPES)[number];

/**
 * Taxonomie structurelle de laPhase 3 QUATER (cahier des charges).
 * Les libellés restent administrables dans le CMS (CategorieActivite).
 */
export const FEMME_ACTIVITY_CATEGORY_SEEDS = [
  {
    code: 'AGRICULTURE',
    nameJson: { ar: 'الفلاحة والمنتجات الفلاحية', fr: 'Agriculture et produits agricoles', en: 'Agriculture and farm produce' },
    descriptionJson: {
      ar: 'الخضر والغلال والمنتجات الفلاحية المحلية.',
      fr: 'Légumes, fruits et productions agricoles locales.',
      en: 'Vegetables, fruit and local farm produce.',
    },
    icon: 'Sprout',
    sortOrder: 1,
  },
  {
    code: 'ARTISANAT',
    nameJson: { ar: 'الصناعات التقليدية', fr: 'Artisanat traditionnel', en: 'Traditional crafts' },
    descriptionJson: {
      ar: 'الصناعات اليدوية التقليدية والمنتجات الحرفية.',
      fr: 'Objets faits main et savoir-faire artisanaux.',
      en: 'Handmade objects and traditional crafts.',
    },
    icon: 'Palette',
    sortOrder: 2,
  },
  {
    code: 'COUTURE_TISSAGE',
    nameJson: { ar: 'الخياطة والنسيج', fr: 'Couture et tissage', en: 'Sewing and weaving' },
    descriptionJson: {
      ar: 'الخياطة والنسيج والتطريز والمرقوم.',
      fr: 'Couture, tissage, broderie et margoum.',
      en: 'Sewing, weaving, embroidery and margoum.',
    },
    icon: 'Scissors',
    sortOrder: 3,
  },
  {
    code: 'CUISINE',
    nameJson: { ar: 'الطبخ ومنتجات الأرض', fr: 'Cuisine et produits du terroir', en: 'Cooking and local terroir products' },
    descriptionJson: {
      ar: 'الأطباق التقليدية والمنتجات الغذائية المحلية.',
      fr: 'Plats traditionnels et produits alimentaires du terroir.',
      en: 'Traditional dishes and local food products.',
    },
    icon: 'CookingPot',
    sortOrder: 4,
  },
  {
    code: 'AUTRE',
    nameJson: { ar: 'أنشطة أخرى', fr: 'Autre', en: 'Other' },
    descriptionJson: {
      ar: 'أي نشاط اقتصادي آخر تقوم به المرأة المنتجة.',
      fr: 'Toute autre activité économique portée par une femme productrice.',
      en: 'Any other economic activity run by a woman entrepreneur.',
    },
    icon: 'Sparkles',
    sortOrder: 5,
  },
] as const;
