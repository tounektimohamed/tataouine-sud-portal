import type { BlockTypeCode, LocaleCode } from '@tataouine/shared';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export interface CmsBlockDraft {
  id?: string;
  type: BlockTypeCode;
  sectionKey: string;
  sortOrder: number;
  isVisible: boolean;
  contentJson: Record<string, any>;
  settingsJson?: Record<string, any>;
}

export type SelectionTarget =
  | { kind: 'block'; blockIndex: number }
  | { kind: 'cta'; blockIndex: number; ctaIndex: number }
  | { kind: 'quick_card'; blockIndex: number; cardIndex: number }
  | { kind: 'kpi'; blockIndex: number; kpiIndex: number }
  | { kind: 'service'; blockIndex: number; serviceIndex: number }
  | { kind: 'space'; blockIndex: number; spaceIndex: number }
  | { kind: 'image'; blockIndex: number; fieldPath: string };

export const BLOCK_CATALOG: Array<{
  type: BlockTypeCode;
  label: string;
  description: string;
  createDefault: () => CmsBlockDraft;
}> = [
  {
    type: 'HERO_BANNER',
    label: 'Bannière Hero',
    description: 'Image panoramique, titre bicolore, barre de recherche et CTA',
    createDefault: () => ({
      type: 'HERO_BANNER',
      sectionKey: `hero_${Date.now()}`,
      sortOrder: 1,
      isVisible: true,
      contentJson: {
        kicker: { ar: 'ولاية تطاوين', fr: 'Gouvernorat de Tataouine', en: 'Tataouine Governorate' },
        title: { ar: 'مرحباً بكم في', fr: 'Bienvenue sur le portail de', en: 'Welcome to the portal of' },
        highlightedText: { ar: 'تطاوين الجنوبية', fr: 'Tataouine Sud', en: 'Tataouine South' },
        subtitle: { ar: 'بلدية أقرب إليكم', fr: 'Une commune plus proche de vous', en: 'A municipality closer to you' },
        backgroundImageUrl: '/images/hero-tataouine.jpg',
        searchPlaceholder: { ar: 'بحث...', fr: 'Rechercher un service...', en: 'Search a service...' },
        searchButtonLabel: { ar: 'بحث', fr: 'Rechercher', en: 'Search' },
        ctas: [
          {
            label: { ar: 'خدمات على الخط', fr: 'Services en ligne', en: 'Online Services' },
            href: '/services/building-permits',
            variant: 'primary',
          },
        ],
        showGeometricFrieze: true,
      },
    }),
  },
  {
    type: 'QUICK_ACCESS_GRID',
    label: 'Cartes Accès Rapide',
    description: 'Grille de cartes colorées avec icônes et liens',
    createDefault: () => ({
      type: 'QUICK_ACCESS_GRID',
      sectionKey: `quick_access_${Date.now()}`,
      sortOrder: 2,
      isVisible: true,
      contentJson: {
        cards: [
          {
            id: `qc-${Date.now()}`,
            title: { ar: 'خدمة سريعة', fr: 'Nouvelle démarche', en: 'Quick action' },
            href: '/services/building-permits',
            icon: 'FileText',
            colorHex: '#0E57CC',
          },
        ],
      },
    }),
  },
  {
    type: 'KPI_PRESENTATION',
    label: 'Présentation & KPIs',
    description: 'Texte institutionnel avec 4 indicateurs chiffrés',
    createDefault: () => ({
      type: 'KPI_PRESENTATION',
      sectionKey: `kpis_${Date.now()}`,
      sortOrder: 3,
      isVisible: true,
      contentJson: {
        title: { ar: 'تقديم البلدية', fr: 'Présentation de la Commune', en: 'Municipality Overview' },
        description: {
          ar: '',
          fr: 'Texte de présentation administrable.',
          en: 'Editable municipality overview.',
        },
        ctaLabel: { ar: 'المزيد', fr: 'En savoir plus', en: 'Learn more' },
        ctaHref: '/municipality/presentation/history',
        kpis: [
          { key: 'kpi_1', label: { ar: 'مؤشر 1', fr: 'Indicateur 1', en: 'Indicator 1' }, value: '', icon: 'Landmark' },
          { key: 'kpi_2', label: { ar: 'مؤشر 2', fr: 'Indicateur 2', en: 'Indicator 2' }, value: '', icon: 'Users' },
        ],
      },
    }),
  },
  {
    type: 'RICH_TEXT',
    label: 'Section Texte Enrichi',
    description: 'Titre et contenu éditorial formatable (gras, italique, liens)',
    createDefault: () => ({
      type: 'RICH_TEXT',
      sectionKey: `rich_text_${Date.now()}`,
      sortOrder: 4,
      isVisible: true,
      contentJson: {
        title: { ar: 'عنوان الفقرة', fr: 'Titre de la section', en: 'Section Title' },
        body: {
          ar: 'انقر هنا لتعديل النص مباشرة.',
          fr: 'Cliquez directement ici pour modifier ce paragraphe en mode WYSIWYG.',
          en: 'Click directly here to edit this paragraph in WYSIWYG mode.',
        },
      },
    }),
  },
  {
    type: 'DATA_TABLE',
    label: 'Tableau Chiffré',
    description: 'Tableau structuré de données ou statistiques municipales',
    createDefault: () => ({
      type: 'DATA_TABLE',
      sectionKey: `table_${Date.now()}`,
      sortOrder: 5,
      isVisible: true,
      contentJson: {
        title: { ar: 'جدول بيانات', fr: 'Tableau récapitulatif', en: 'Summary Table' },
        columns: [
          { ar: 'البيان', fr: 'Libellé', en: 'Label' },
          { ar: 'القيمة', fr: 'Valeur', en: 'Value' },
        ],
        rows: [
          [
            { ar: 'بند 1', fr: 'Élément 1', en: 'Item 1' },
            { ar: '', fr: '', en: '' },
          ],
        ],
      },
    }),
  },
  {
    type: 'DOCS_SHOWCASE',
    label: 'Vitrine Documents PDF',
    description: 'Mise en avant de 4 catégories officielles (Budget, PIP, PAI, PV)',
    createDefault: () => ({
      type: 'DOCS_SHOWCASE',
      sectionKey: `docs_${Date.now()}`,
      sortOrder: 6,
      isVisible: true,
      contentJson: {
        title: { ar: 'الوثائق الرسمية', fr: 'Transparence & Documents officiels', en: 'Official Documents' },
        subtitle: { ar: 'وثائق قابلة للتحميل', fr: 'Consultez les documents PDF publiés', en: 'Browse published PDF documents' },
        viewAllLabel: { ar: 'كل الوثائق', fr: 'Tous les documents PDF', en: 'All PDF documents' },
        viewAllHref: '/municipality/finance/budget',
        categoryCodes: ['BUDGET', 'PIP', 'PAI', 'PV_GLOBAL'],
      },
    }),
  },
  {
    type: 'ONLINE_SERVICES',
    label: 'Services en Ligne',
    description: 'Bandeau bleu marine des téléservices citoyens',
    createDefault: () => ({
      type: 'ONLINE_SERVICES',
      sectionKey: `services_${Date.now()}`,
      sortOrder: 7,
      isVisible: true,
      contentJson: {
        title: { ar: 'الخدمات على الخط', fr: 'Services en Ligne', en: 'Online Services' },
        subtitle: { ar: 'دون تنقل', fr: 'Effectuez vos démarches sans déplacement', en: 'Complete procedures online' },
        helpLabel: { ar: 'مساعدة', fr: 'Aide / Contact', en: 'Help / Contact' },
        helpHref: '/contact',
        services: [
          {
            title: { ar: 'متابعة رخص البناء', fr: 'Suivi permis de bâtir', en: 'Building permits' },
            subtitle: { ar: 'متابعة مراحل الملف', fr: 'Suivez votre dossier en ligne', en: 'Track your application' },
            href: '/services/building-permits',
            icon: 'HardHat',
          },
        ],
      },
    }),
  },
];

export function setLocalizedField(
  localizedObj: Record<string, string> | undefined,
  locale: LocaleCode,
  nextValue: string
): { ar: string; fr: string; en: string } {
  const base = {
    ar: localizedObj?.ar || '',
    fr: localizedObj?.fr || '',
    en: localizedObj?.en || '',
  };
  base[locale] = nextValue;
  return base;
}
