'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { pickLocalized, PLACEHOLDER_TATAOUINE, type LocaleCode } from '@tataouine/shared';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  FileText,
  MapPin,
  Palette,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Utensils,
  UserRoundPlus,
  X,
} from 'lucide-react';
import { localizeHref } from '@/lib/i18n';

const CATEGORY_ICONS: Record<string, any> = {
  AGRICULTURE: Sprout,
  ARTISANAT: Palette,
  COUTURE_TISSAGE: Scissors,
  CUISINE: Utensils,
  AUTRE: Sparkles,
};

function isPending(value: unknown): boolean {
  return !value || String(value).trim() === '' || String(value).includes(PLACEHOLDER_TATAOUINE);
}

function localizedSearch(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const obj = value as Record<string, unknown>;
  return ['ar', 'fr', 'en']
    .map((key) => (typeof obj[key] === 'string' ? (obj[key] as string) : ''))
    .join(' ');
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function FemmesDirectory({
  locale,
  items,
  categories,
  quartiers,
  texts,
}: {
  locale: LocaleCode;
  items: any[];
  categories: any[];
  quartiers: any[];
  texts: Record<string, any>;
}) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeQuartier, setActiveQuartier] = useState('all');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [showRubric, setShowRubric] = useState(false);

  const labels = {
    ar: {
      spaceTitle: 'فضاء المرأة المنتجة',
      directory: 'دليل المنتجات والأنشطة النسائية',
      searchPlaceholder: 'ابحث باسم النشاط أو المنتج أو الكلمة المفتاحية...',
      allCategories: 'كل الأنشطة',
      allQuartiers: 'كل الأحياء',
      featuredOnly: 'الأنشطة المميزة',
      results: 'نشاط',
      noResults: 'لا توجد صفحات مطابقة. جرّب كلمات أخرى أو أعد ضبط التصفية.',
      reset: 'إعادة ضبط التصفية',
      featured: 'مميز',
      demo: 'دémonstration — DÉMO',
      products: 'منتجات',
      details: 'زيارة الصفحة',
      createTitle: 'هل أنت امرأة منتجة؟ أنشئ صفحتك',
      createText:
        'التسجيل يتم عبر فضاء المواطن. أضيفي نبذة، صوراً، منتجاتك ومعلومات الاتصال التي تختارين إظهارها، ثم أرسلي صفحتك للتحقق البلدي.',
      createCta: 'إنشاء صفحتي',
      loginCta: 'الدخول إلى فضاء المواطن',
      rubricTitle: 'الوثائق والنصوص المرجعية',
      rubricHint: 'يمكن للبلدية تعديل هذه النصوص (تقديم، شروط، ميثاق، نص الموافقة) من لوحة التحكم.',
      introTitle: 'ما هو هذا الفضاء؟',
      pending: 'قيمة محلية في انتظار الاستكمال',
      directoryCount: 'صفحة منشورة',
      searchLabel: 'البحث',
      filtersLabel: 'تصفية',
    },
    fr: {
      spaceTitle: 'Espace Femmes Entrepreneures',
      directory: 'Annuaire des produits et savoir-faire des femmes entrepreneures',
      searchPlaceholder: 'Rechercher un nom, un produit ou un mot-clé...',
      allCategories: 'Toutes les catégories',
      allQuartiers: 'Tous les quartiers',
      featuredOnly: 'Mises en avant',
      results: 'portfolio(s)',
      noResults: 'Aucun portfolio ne correspond. Essayez d’autres mots-clés ou réinitialisez les filtres.',
      reset: 'Réinitialiser les filtres',
      featured: 'Mis en avant',
      demo: 'DÉMO — donnée de démonstration',
      products: 'produits',
      details: 'Voir le portfolio',
      createTitle: 'Vous êtes une femme entrepreneure ? Créez votre page',
      createText:
        'L’inscription se fait via l’Espace Citoyen. Ajoutez une présentation, des photos, vos produits et les coordonnées que vous choisissez d’afficher, puis soumettez votre page à la validation municipale.',
      createCta: 'Créer ma page',
      loginCta: 'Accéder à l’Espace Citoyen',
      rubricTitle: 'Textes et documents de référence',
      rubricHint: 'Ces textes (présentation, conditions, charte, consentement) sont modifiables par la municipalité dans la console CMS.',
      introTitle: 'À quoi sert cet espace ?',
      pending: 'Valeur locale à compléter',
      directoryCount: 'page(s) publiée(s)',
      searchLabel: 'Recherche',
      filtersLabel: 'Filtres',
    },
    en: {
      spaceTitle: 'Women Entrepreneurs Space',
      directory: 'Directory of products and know-how from women entrepreneurs',
      searchPlaceholder: 'Search a name, product or keyword...',
      allCategories: 'All categories',
      allQuartiers: 'All neighbourhoods',
      featuredOnly: 'Featured',
      results: 'portfolio(s)',
      noResults: 'No portfolio matches. Try other keywords or reset the filters.',
      reset: 'Reset filters',
      featured: 'Featured',
      demo: 'DÉMO — demo data',
      products: 'products',
      details: 'View portfolio',
      createTitle: 'Are you a woman entrepreneur? Create your page',
      createText:
        'Registration uses the Citizen Space. Add a presentation, photos, your products and the contact details you choose to display, then submit your page for municipal validation.',
      createCta: 'Create my page',
      loginCta: 'Go to Citizen Space',
      rubricTitle: 'Reference texts',
      rubricHint: 'These texts (presentation, terms, charter, consent) can be edited by the municipality in the CMS console.',
      introTitle: 'What is this space for?',
      pending: 'Local value to be completed',
      directoryCount: 'published page(s)',
      searchLabel: 'Search',
      filtersLabel: 'Filters',
    },
  }[locale];

  const filtered = useMemo(() => {
    const tokens = normalize(query).split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      if (activeCategory !== 'all' && item.category?.code !== activeCategory) return false;
      if (activeQuartier !== 'all' && item.quartier?.code !== activeQuartier) return false;
      if (featuredOnly && !item.isFeatured) return false;
      if (tokens.length === 0) return true;
      const haystack = normalize(
        [
          item.publicName,
          localizedSearch(item.activityNameJson),
          localizedSearch(item.bioJson),
          localizedSearch(item.savoirFaireJson),
          localizedSearch(item.category?.nameJson),
          localizedSearch(item.quartier?.nameJson),
          item.zoneLabel || '',
          ...(Array.isArray(item.produits) ? item.produits.map((product: any) => localizedSearch(product.nameJson)) : []),
        ].join(' ')
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }, [items, query, activeCategory, activeQuartier, featuredOnly]);

  const intro = pickLocalized(texts['femmesSpace.intro'], locale);
  const terms = pickLocalized(texts['femmesSpace.terms'], locale);
  const charter = pickLocalized(texts['femmesSpace.charter'], locale);
  const consent = pickLocalized(texts['femmesSpace.consentText'], locale);

  const resetFilters = () => {
    setQuery('');
    setActiveCategory('all');
    setActiveQuartier('all');
    setFeaturedOnly(false);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <header className="relative overflow-hidden rounded-3xl bg-[#02346D] text-white p-6 sm:p-9 shadow-sm">
        <div className="absolute -top-20 -end-16 w-64 h-64 rounded-full bg-[#FFCE20]/15" aria-hidden />
        <div className="absolute -bottom-24 -start-10 w-72 h-72 rounded-full bg-white/5" aria-hidden />
        <div className="relative space-y-3 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[11px] font-extrabold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-[#FFCE20]" />
            <span>{labels.directory}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">{labels.spaceTitle}</h1>
          <p className="text-sm sm:text-base text-blue-100 leading-relaxed">{intro}</p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={localizeHref(locale, '/citizen/femmes')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFCE20] text-[#02346D] text-sm font-extrabold hover:bg-[#ffd84d] transition"
            >
              <UserRoundPlus className="w-4 h-4" />
              {labels.createCta}
            </Link>
            <Link
              href={localizeHref(locale, '/citizen/login')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold transition"
            >
              {labels.loginCta}
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </header>

      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6 relative">
            <label htmlFor="femmes-search" className="sr-only">
              {labels.searchPlaceholder}
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="femmes-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.searchPlaceholder}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 ps-10 pe-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E57CC]/25 focus:border-[#0E57CC]/40"
            />
          </div>
          <div className="lg:col-span-3">
            <label htmlFor="femmes-quartier" className="sr-only">
              {labels.allQuartiers}
            </label>
            <select
              id="femmes-quartier"
              value={activeQuartier}
              onChange={(event) => setActiveQuartier(event.target.value)}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0E57CC]/25"
            >
              <option value="all">{labels.allQuartiers}</option>
              {quartiers.map((quartier) => (
                <option key={quartier.id} value={quartier.code}>
                  {pickLocalized(quartier.nameJson, locale)}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-3 flex items-stretch">
            <button
              type="button"
              onClick={() => setFeaturedOnly((value) => !value)}
              aria-pressed={featuredOnly}
              className={`w-full h-11 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                featuredOnly
                  ? 'bg-[#FFCE20] border-[#FFCE20] text-[#02346D]'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-[#EBF1FC]'
              }`}
            >
              {labels.featuredOnly}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            aria-pressed={activeCategory === 'all'}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#02346D] text-white'
                : 'bg-[#F4F7FD] text-[#02346D] hover:bg-[#E4EBF9]'
            }`}
          >
            {labels.allCategories}
          </button>
          {categories.map((category) => {
            const Icon = CATEGORY_ICONS[category.code] || Sparkles;
            const active = activeCategory === category.code;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.code)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? 'bg-[#02346D] text-white'
                    : 'bg-[#F4F7FD] text-[#02346D] hover:bg-[#E4EBF9]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {pickLocalized(category.nameJson, locale)}
                {typeof category.publishedCount === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                      active ? 'bg-white/20' : 'bg-white'
                    }`}
                  >
                    {category.publishedCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="text-xs font-bold text-slate-500">
            {filtered.length} {labels.results}
            {query.trim() && <span className="text-slate-400"> · « {query.trim()} »</span>}
          </div>
          {(query || activeCategory !== 'all' || activeQuartier !== 'all' || featuredOnly) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0E57CC] hover:underline cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {labels.reset}
            </button>
          )}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <FileText className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-600 font-semibold">{labels.noResults}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold cursor-pointer"
          >
            {labels.reset}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const category = item.category || {};
            const Icon = CATEGORY_ICONS[category.code] || Sparkles;
            return (
              <article
                key={item.id}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-[#0E57CC]/30 transition flex flex-col"
              >
                <div className="relative h-40 bg-gradient-to-br from-[#02346D] via-[#0E57CC] to-[#148B5B]">
                  {item.coverUrl ? (
                    <img
                      src={item.coverUrl}
                      alt={pickLocalized(item.activityNameJson, locale) || item.publicName}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Icon className="w-14 h-14 text-white/45" />
                    </div>
                  )}
                  <div className="absolute top-3 start-3 flex flex-wrap gap-1.5">
                    {item.isFeatured && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFCE20] text-[#02346D] text-[10px] font-extrabold">
                        <BadgeCheck className="w-3 h-3" />
                        {labels.featured}
                      </span>
                    )}
                    {item.isDemo && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                        DÉMO
                      </span>
                    )}
                  </div>
                  {item.logoUrl && (
                    <img
                      src={item.logoUrl}
                      alt=""
                      className="absolute bottom-3 end-3 w-12 h-12 rounded-xl object-cover border-2 border-white shadow-md bg-white"
                    />
                  )}
                </div>

                <div className="p-4 sm:p-5 flex flex-col gap-2.5 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#0E57CC]">
                    <Icon className="w-3.5 h-3.5" />
                    <span>{pickLocalized(category.nameJson, locale) || category.code}</span>
                  </div>
                  <h2 className="text-base font-extrabold text-[#02346D] leading-snug">
                    {item.publicName}
                  </h2>
                  <p className="text-xs text-slate-500 font-semibold">
                    {pickLocalized(item.activityNameJson, locale)}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {pickLocalized(item.bioJson, locale)}
                  </p>

                  <div className="mt-auto pt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500">
                    {(item.quartier || item.zoneLabel) && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#148B5B]" />
                        {item.quartier
                          ? pickLocalized(item.quartier.nameJson, locale)
                          : labels.pending}
                      </span>
                    )}
                    {item.quartier && isPending(item.zoneLabel) && (
                      <span className="text-slate-400">· {labels.pending}</span>
                    )}
                    {Array.isArray(item.produits) && item.produits.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0E57CC]" />
                        {item.productCount ?? item.produits.length} {labels.products}
                      </span>
                    )}
                  </div>

                  <Link
                    href={localizeHref(locale, `/femmes/${item.slug}`)}
                    className="mt-2 inline-flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold hover:bg-[#E4EBF9] transition"
                  >
                    <span>{labels.details}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
          <h2 className="text-base sm:text-lg font-extrabold text-[#02346D] flex items-center gap-2">
            <UserRoundPlus className="w-5 h-5 text-[#0E57CC]" />
            {labels.createTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{labels.createText}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href={localizeHref(locale, '/citizen/femmes')}
              className="px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold hover:bg-[#012550] transition"
            >
              {labels.createCta}
            </Link>
            <Link
              href={localizeHref(locale, '/citizen/login')}
              className="px-4 py-2.5 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold hover:bg-[#E4EBF9] transition"
            >
              {labels.loginCta}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
          <button
            type="button"
            onClick={() => setShowRubric((value) => !value)}
            aria-expanded={showRubric}
            className="w-full flex items-center justify-between gap-3 text-start cursor-pointer"
          >
            <span className="text-base font-extrabold text-[#02346D] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#148B5B]" />
              {labels.rubricTitle}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#02346D] transition-transform ${showRubric ? 'rotate-180' : ''}`}
            />
          </button>
          <p className="text-[11px] text-slate-500 leading-relaxed">{labels.rubricHint}</p>
          {showRubric && (
            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div>
                <div className="font-extrabold text-[#02346D] mb-1">{labels.introTitle}</div>
                <p>{intro}</p>
              </div>
              {terms && (
                <div>
                  <div className="font-extrabold text-[#02346D] mb-1">
                    {locale === 'ar' ? 'شروط الاستخدام' : locale === 'en' ? 'Terms of use' : "Conditions d'utilisation"}
                  </div>
                  <p>{terms}</p>
                </div>
              )}
              {charter && (
                <div>
                  <div className="font-extrabold text-[#02346D] mb-1">
                    {locale === 'ar' ? 'الميثاق' : locale === 'en' ? 'Charter' : 'Charte'}
                  </div>
                  <p>{charter}</p>
                </div>
              )}
              {consent && (
                <div>
                  <div className="font-extrabold text-[#02346D] mb-1">
                    {locale === 'ar' ? 'الموافقة على نشر البيانات' : locale === 'en' ? 'Data publication consent' : 'Consentement à la publication'}
                  </div>
                  <p>{consent}</p>
                </div>
              )}
            </div>
          )}
          <div className="pt-2 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {locale === 'ar'
                ? `المعلومات المحلية غير المتوفرة بعد تحمل علامة ${PLACEHOLDER_TATAOUINE}.`
                : locale === 'en'
                  ? `Missing local information is marked ${PLACEHOLDER_TATAOUINE}.`
                  : `Les informations locales manquantes sont marquées ${PLACEHOLDER_TATAOUINE}.`}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
