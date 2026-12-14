import { pickLocalized, type LocaleCode } from '@tataouine/shared';

export const SUPPORTED_LOCALES: LocaleCode[] = ['ar', 'fr', 'en'];

export function isValidLocale(val: string): val is LocaleCode {
  return SUPPORTED_LOCALES.includes(val as LocaleCode);
}

export function getDirection(locale: LocaleCode): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

// Fallback minimal uniquement si l'API /translations est inaccessible au build statique
export const UI_LABELS: Record<LocaleCode, Record<string, string>> = {
  fr: {
    citizenSpace: 'Espace Citoyen',
    trackFile: 'Suivre mon dossier',
    rubriques: 'Rubriques',
    login: 'Connexion',
    register: 'Inscription',
    logout: 'Déconnexion',
    adminConsole: 'Console CMS',
    loading: 'Chargement...',
    noResults: 'Aucun résultat trouvé.',
    downloadPdf: 'Télécharger PDF',
    year: 'Année',
    allYears: 'Toutes les années',
    searchDocs: 'Rechercher un document...',
    submit: 'Envoyer',
    cinLabel: 'Numéro CIN (8 chiffres)',
    trackingLabel: 'Numéro de dossier',
    checkStatus: 'Vérifier le statut',
    readMore: 'Lire la suite',
    noNews: 'Aucune actualité publiée pour le moment.',
    noEvents: 'Aucun événement programmé.',
    noPhotos: 'Aucune photo publiée pour le moment.',
    pageDraftNotice: 'Contenu en cours de rédaction CMS',
    municipalityCol: 'La Municipalité',
    servicesCol: 'Services Municipaux',
    usefulLinksCol: 'Liens Utiles',
    contactCol: 'Coordonnées',
    backHome: "Retour à l'accueil",
  },
  ar: {
    citizenSpace: 'فضاء المواطن',
    trackFile: 'متابعة ملفي',
    rubriques: 'الأقسام',
    login: 'الدخول',
    register: 'إشتراك',
    logout: 'تسجيل الخروج',
    adminConsole: 'لوحة التحكم CMS',
    loading: 'جاري التحميل...',
    noResults: 'لا توجد نتائج.',
    downloadPdf: 'تحميل PDF',
    year: 'السنة',
    allYears: 'كل السنوات',
    searchDocs: 'البحث عن وثيقة...',
    submit: 'إرسال',
    cinLabel: 'رقم بطاقة التعريف (8 أرقام)',
    trackingLabel: 'رقم الملف',
    checkStatus: 'متابعة الحالة',
    readMore: 'إقرأ المزيد',
    noNews: 'لا توجد أخبار منشورة حالياً.',
    noEvents: 'لا توجد تظاهرات مبرمجة حالياً.',
    noPhotos: 'لا توجد صور منشورة حالياً.',
    pageDraftNotice: 'المحتوى قيد التحرير في نظام إدارة المحتوى',
    municipalityCol: 'البلدية',
    servicesCol: 'الخدمات البلدية',
    usefulLinksCol: 'روابط مفيدة',
    contactCol: 'بيانات الاتصال',
    backHome: 'العودة إلى الاستقبال',
  },
  en: {
    citizenSpace: 'Citizen Space',
    trackFile: 'Track My File',
    rubriques: 'Sections',
    login: 'Log in',
    register: 'Register',
    logout: 'Sign out',
    adminConsole: 'CMS Console',
    loading: 'Loading...',
    noResults: 'No results found.',
    downloadPdf: 'Download PDF',
    year: 'Year',
    allYears: 'All years',
    searchDocs: 'Search documents...',
    submit: 'Submit',
    cinLabel: 'National ID (8 digits)',
    trackingLabel: 'Tracking Number',
    checkStatus: 'Check Status',
    readMore: 'Read more',
    noNews: 'No news published yet.',
    noEvents: 'No upcoming events.',
    noPhotos: 'No photos published yet.',
    pageDraftNotice: 'Content being drafted in CMS',
    municipalityCol: 'Municipality',
    servicesCol: 'Municipal Services',
    usefulLinksCol: 'Useful Links',
    contactCol: 'Contact Info',
    backHome: 'Back to home',
  },
};

export function tUi(
  locale: LocaleCode,
  key: string,
  dbTranslations?: Record<string, any>
): string {
  if (dbTranslations && dbTranslations[key]) {
    const fromDb = pickLocalized(dbTranslations[key], locale);
    if (fromDb) return fromDb;
  }
  return UI_LABELS[locale]?.[key] ?? UI_LABELS.fr[key] ?? key;
}

export function localizeHref(locale: LocaleCode, href: string): string {
  if (!href) return `/${locale}`;
  if (href.startsWith('http://') || href.startsWith('https://')) return href;
  if (href === '/') return `/${locale}`;
  if (href.startsWith(`/${locale}/`) || href === `/${locale}`) return href;
  return `/${locale}${href.startsWith('/') ? href : `/${href}`}`;
}
