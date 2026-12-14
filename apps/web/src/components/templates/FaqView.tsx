'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import {
  AlertTriangle,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  HelpCircle,
  Info,
  MessageSquareWarning,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { localizeHref } from '@/lib/i18n';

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

function allLocalizedText(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const obj = value as Record<string, unknown>;
  return ['ar', 'fr', 'en']
    .map((locale) => (typeof obj[locale] === 'string' ? (obj[locale] as string) : ''))
    .join(' ');
}

export function FaqView({
  locale,
  categories,
  items,
}: {
  locale: LocaleCode;
  categories: any[];
  items: any[];
}) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const openFromHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#faq-')) return;
      const id = decodeURIComponent(hash.slice(1));
      const target = document.getElementById(id) as HTMLDetailsElement | null;
      if (target) {
        setActiveCategory('all');
        setQuery('');
        target.open = true;
        window.requestAnimationFrame(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  const labels = {
    ar: {
      title: 'الأسئلة الشائعة',
      subtitle:
        'أجوبة مستندة إلى الوثائق البلدية الرسمية حول الحالة المدنية والتعمير والشبكات والنظافة والأسواق والإدارة البلدية.',
      searchPlaceholder: 'ابحث في الأسئلة والأجوبة...',
      allCategories: 'كل الأصناف',
      categoriesTitle: 'الأصناف',
      results: 'سؤال',
      noResults: 'لا توجد أسئلة مطابقة للبحث أو للصنف المختار.',
      reset: 'إعادة تعيين البحث',
      validated: 'مصدر مؤكد',
      toValidate: 'في انتظار التأكيد',
      source: 'المصدر',
      info: 'الأجوبة الموسومة بـ «مصدر مؤكد» مستخرجة مباشرة من الوثائق البلدية الرسمية. الأجوبة الموسومة بـ «في انتظار التأكيد» تحتاج إلى مصادقة المصلحة المختصة.',
      expandAll: 'فتح الكل',
      collapseAll: 'طي الكل',
      relatedTitle: 'لم تجد جواباً؟',
      relatedText: 'يمكنك الاطلاع على أرقام الاتصال أو إيداع شكوى أو مطلب مباشرة عبر البوابة.',
      emergency: 'أرقام النجدة والاتصال',
      complaints: 'تقديم شكوى',
      calendar: 'رُزنامة جمع الفضلات',
      featured: 'الأكثر طلباً',
    },
    fr: {
      title: 'Questions fréquentes (FAQ)',
      subtitle:
        'Réponses fondées sur les documents officiels de la commune : état civil, urbanisme, réseaux, propreté, marchés et administration municipale.',
      searchPlaceholder: 'Rechercher dans les questions et réponses...',
      allCategories: 'Toutes les catégories',
      categoriesTitle: 'Catégories',
      results: 'question(s)',
      noResults: 'Aucune question ne correspond à votre recherche ou à la catégorie sélectionnée.',
      reset: 'Réinitialiser la recherche',
      validated: 'Source vérifiée',
      toValidate: 'À valider',
      source: 'Source',
      info: 'Les réponses marquées « Source vérifiée » sont directement issues des documents officiels de la commune. Celles marquées « À valider » nécessitent une confirmation du service compétent.',
      expandAll: 'Tout déplier',
      collapseAll: 'Tout replier',
      relatedTitle: 'Vous n’avez pas trouvé de réponse ?',
      relatedText: 'Consultez les numéros de contact ou déposez directement une plainte ou une demande via le portail.',
      emergency: "Numéros d'urgence et de contact",
      complaints: 'Déposer une plainte',
      calendar: 'Calendrier de collecte des déchets',
      featured: 'Fréquente',
    },
    en: {
      title: 'Frequently Asked Questions',
      subtitle:
        'Answers based on official municipal documents: civil status, planning, utilities, cleanliness, markets and municipal administration.',
      searchPlaceholder: 'Search questions and answers...',
      allCategories: 'All categories',
      categoriesTitle: 'Categories',
      results: 'question(s)',
      noResults: 'No question matches your search or the selected category.',
      reset: 'Reset search',
      validated: 'Verified source',
      toValidate: 'To be validated',
      source: 'Source',
      info: 'Answers marked “Verified source” come directly from official municipal documents. Those marked “To be validated” require confirmation by the competent department.',
      expandAll: 'Expand all',
      collapseAll: 'Collapse all',
      relatedTitle: 'Did not find an answer?',
      relatedText: 'Check contact numbers or directly submit a complaint or request through the portal.',
      emergency: 'Emergency & utility numbers',
      complaints: 'Submit a complaint',
      calendar: 'Waste collection calendar',
      featured: 'Frequent',
    },
  }[locale];

  const validationLabels: Record<string, string> = {
    VALIDATED: labels.validated,
    TO_VALIDATE: labels.toValidate,
  };

  const filteredItems = useMemo(() => {
    const tokens = normalize(query).split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      if (activeCategory !== 'all' && item.category?.code !== activeCategory) return false;
      if (tokens.length === 0) return true;
      const haystack = normalize(
        [
          allLocalizedText(item.questionJson),
          allLocalizedText(item.answerJson),
          allLocalizedText(item.keywordsJson),
          allLocalizedText(item.category?.nameJson),
        ].join(' ')
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }, [items, activeCategory, query]);

  const groupedItems = useMemo(() => {
    const groups: Array<{ category: any; entries: any[] }> = [];
    for (const category of categories) {
      const entries = filteredItems.filter((item) => item.categoryId === category.id);
      if (entries.length > 0) groups.push({ category, entries });
    }
    return groups;
  }, [categories, filteredItems]);

  const setAllDetails = (open: boolean) => {
    listRef.current?.querySelectorAll('details').forEach((detail) => {
      (detail as HTMLDetailsElement).open = open;
    });
  };

  const resetFilters = () => {
    setQuery('');
    setActiveCategory('all');
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <header className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
          <HelpCircle className="w-7 h-7 text-[#FFCE20]" />
          <span>{labels.title}</span>
        </h1>
        <p className="text-sm text-blue-100 leading-relaxed max-w-4xl">{labels.subtitle}</p>
      </header>

      <div className="rounded-2xl border border-blue-200 bg-[#EBF1FC] p-4 text-xs sm:text-sm text-[#02346D] leading-relaxed flex items-start gap-3">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#0E57CC]" />
        <p>{labels.info}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar catégories */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 lg:sticky lg:top-32">
          <label htmlFor="faq-search" className="sr-only">
            {labels.searchPlaceholder}
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="faq-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.searchPlaceholder}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 ps-10 pe-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E57CC]/25 focus:border-[#0E57CC]/40"
            />
          </div>

          <div className="pt-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-400 mb-2">
              {labels.categoriesTitle}
            </div>
            <div className="flex flex-wrap lg:flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                aria-pressed={activeCategory === 'all'}
                className={`w-full text-start px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-between gap-2 ${
                  activeCategory === 'all'
                    ? 'bg-[#02346D] text-white'
                    : 'bg-[#F4F7FD] text-[#02346D] hover:bg-[#E4EBF9]'
                }`}
              >
                <span>{labels.allCategories}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                    activeCategory === 'all' ? 'bg-white/20 text-white' : 'bg-white text-[#02346D]'
                  }`}
                >
                  {items.length}
                </span>
              </button>
              {categories.map((category) => {
                const count = items.filter((item) => item.categoryId === category.id).length;
                const isActive = activeCategory === category.code;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setActiveCategory(category.code)}
                    aria-pressed={isActive}
                    className={`w-full text-start px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-[#02346D] text-white'
                        : 'bg-[#F4F7FD] text-[#02346D] hover:bg-[#E4EBF9]'
                    }`}
                  >
                    <span>{pickLocalized(category.nameJson, locale)}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white text-[#02346D]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Liste des questions */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-slate-600">
              {filteredItems.length} {labels.results}
              {query.trim() && (
                <span className="text-slate-400 font-semibold"> · « {query.trim()} »</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAllDetails(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#02346D] hover:bg-[#EBF1FC] cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5" />
                {labels.expandAll}
              </button>
              <button
                type="button"
                onClick={() => setAllDetails(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#02346D] hover:bg-[#EBF1FC] cursor-pointer"
              >
                <ChevronsDownUp className="w-3.5 h-3.5" />
                {labels.collapseAll}
              </button>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
              <div className="text-sm text-slate-500">{labels.noResults}</div>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-bold cursor-pointer"
              >
                {labels.reset}
              </button>
            </div>
          ) : (
            <div ref={listRef} className="space-y-6">
              {groupedItems.map(({ category, entries }) => (
                <section key={category.id} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-[#02346D]">
                      {pickLocalized(category.nameJson, locale)}
                    </h2>
                    <span className="text-xs font-bold text-slate-400">({entries.length})</span>
                  </div>
                  {pickLocalized(category.descriptionJson, locale) && (
                    <p className="text-xs text-slate-500 -mt-1">
                      {pickLocalized(category.descriptionJson, locale)}
                    </p>
                  )}

                  <div className="space-y-2.5">
                    {entries.map((item) => {
                      const isValidated = item.validationStatus === 'VALIDATED';
                      const question = pickLocalized(item.questionJson, locale);
                      const answer = pickLocalized(item.answerJson, locale);
                      return (
                        <details
                          key={item.id}
                          id={`faq-${item.slug}`}
                          className="group bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden scroll-mt-36 open:border-[#0E57CC]/35"
                        >
                          <summary className="list-none cursor-pointer p-4 sm:p-5 flex items-start justify-between gap-3 hover:bg-[#F8FAFE] transition [&::-webkit-details-marker]:hidden">
                            <span className="flex items-start gap-2.5 min-w-0">
                              <span className="text-sm sm:text-base font-extrabold text-[#02346D] leading-snug">
                                {question}
                              </span>
                              {item.isFeatured && (
                                <span className="hidden sm:inline-flex shrink-0 px-2 py-0.5 rounded-full bg-[#FFCE20] text-[#02346D] text-[10px] font-extrabold">
                                  {labels.featured}
                                </span>
                              )}
                            </span>
                            <span className="flex items-center gap-2 shrink-0">
                              <span
                                className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                  isValidated
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-amber-50 text-amber-900 border-amber-200'
                                }`}
                              >
                                {isValidated ? (
                                  <ShieldCheck className="w-3 h-3" />
                                ) : (
                                  <AlertTriangle className="w-3 h-3" />
                                )}
                                {validationLabels[item.validationStatus] || labels.toValidate}
                              </span>
                              <ChevronDown className="w-4 h-4 text-[#02346D] transition-transform group-open:rotate-180" />
                            </span>
                          </summary>

                          <div className="px-4 pb-5 sm:px-5 sm:pb-5">
                            <div className="border-t border-slate-100 pt-4">
                              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                                {answer}
                              </div>
                              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px]">
                                <span
                                  className={`inline-flex sm:hidden items-center gap-1 px-2 py-0.5 rounded-full font-extrabold border ${
                                    isValidated
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-amber-50 text-amber-900 border-amber-200'
                                  }`}
                                >
                                  {isValidated ? (
                                    <ShieldCheck className="w-3 h-3" />
                                  ) : (
                                    <AlertTriangle className="w-3 h-3" />
                                  )}
                                  {validationLabels[item.validationStatus] || labels.toValidate}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-[#EBF1FC] text-[#02346D] font-bold">
                                  {pickLocalized(item.category?.nameJson, locale)}
                                </span>
                                {item.source && (
                                  <span className="text-slate-400 break-all" dir="auto">
                                    <span className="font-bold">{labels.source} : </span>
                                    {item.source}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </details>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#EBF1FC] text-[#0E57CC] flex items-center justify-center shrink-0">
            <MessageSquareWarning className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-extrabold text-[#02346D] text-sm sm:text-base">
              {labels.relatedTitle}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">{labels.relatedText}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={localizeHref(locale, '/services/emergency-numbers')}
            className="px-4 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold hover:bg-[#E4EBF9] transition"
          >
            {labels.emergency}
          </Link>
          <Link
            href={localizeHref(locale, '/services/waste-calendar')}
            className="px-4 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold hover:bg-[#E4EBF9] transition"
          >
            {labels.calendar}
          </Link>
          <Link
            href={localizeHref(locale, '/services/complaints')}
            className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold hover:bg-[#012550] transition"
          >
            {labels.complaints}
          </Link>
        </div>
      </section>
    </div>
  );
}
