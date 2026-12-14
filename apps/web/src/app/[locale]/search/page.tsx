import Link from 'next/link';
import type { LocaleCode } from '@tataouine/shared';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  FileText,
  HelpCircle,
  Layers,
  Newspaper,
  Search as SearchIcon,
  ShieldCheck,
  Sparkles,
  Store,
  Wrench,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { localizeHref } from '@/lib/i18n';

const EMPTY_RESULTS = {
  services: [] as any[],
  pages: [] as any[],
  news: [] as any[],
  documents: [] as any[],
  faq: [] as any[],
  agenda: [] as any[],
  portfolios: [] as any[],
  femmes: [] as any[],
};

function isExternalOrApi(href: string): boolean {
  return href.startsWith('/api/') || href.startsWith('http://') || href.startsWith('https://');
}

function groupHref(locale: LocaleCode, href: string): string {
  return isExternalOrApi(href) ? href : localizeHref(locale, href);
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const { q = '' } = await searchParams;
  const locale = rawLocale as LocaleCode;
  const trimmed = q.trim();

  let results: typeof EMPTY_RESULTS = EMPTY_RESULTS;
  let total = 0;

  if (trimmed.length >= 2) {
    try {
      const res = await apiFetch<{ results: typeof EMPTY_RESULTS; total?: number }>(
        `/search?q=${encodeURIComponent(trimmed)}&locale=${locale}`
      );
      results = { ...EMPTY_RESULTS, ...(res.results || {}) };
      total =
        res.total ??
        Object.values(results).reduce((sum, items) => sum + (items?.length || 0), 0);
    } catch {
      results = EMPTY_RESULTS;
    }
  }

  const labels = {
    ar: {
      title: 'البحث الشامل',
      subtitle:
        'ابحث في خدمات البلدية والأخبار والوثائق والمسائل الشائعة. يتعامل المحرك مع الأخطاء المطبعية البسيطة ويوحّد الحروف العربية والفرنسية.',
      placeholder: 'اكتب خدمة، خبراً، وثيقة أو سؤالاً...',
      submit: 'بحث',
      queryPrefix: 'نتائج البحث عن',
      results: 'نتيجة',
      noQuery: 'أدخل كلمتين على الأقل لبدء البحث.',
      noResults: 'لم نجد نتائج مطابقة. جرّب كلمات أخرى أو تحقق من الإملاء.',
      typoHint:
        'تم تفعيل البحث الذكي: الأخطاء المطبعية البسيطة، الحركات والتشكيل، واختلافات الحروف (أ/ا، ة/ه، ى/ي) لا تمنع العثور على النتيجة.',
      quickTitle: 'وصول سريع',
      quickLinks: [
        { href: '/services/waste-calendar', label: 'رُزنامة جمع الفضلات' },
        { href: '/services/emergency-numbers', label: 'أرقام النجدة والاتصال' },
        { href: '/faq', label: 'الأسئلة الشائعة' },
        { href: '/services/complaints', label: 'تقديم شكوى' },
      ],
      groups: {
        services: 'الخدمات',
        faq: 'الأسئلة الشائعة',
        news: 'الأخبار',
        documents: 'ملفات PDF',
        agenda: 'الأجندة',
        pages: 'الصفحات',
        portfolios: 'الحرفيون',
        femmes: 'النساء المنتجات',
      },
      validated: 'مصدر مؤكد',
      toValidate: 'في انتظار التأكيد',
      openPdf: 'فتح PDF',
      viewAllFaq: 'كل الأسئلة الشائعة',
    },
    fr: {
      title: 'Recherche globale',
      subtitle:
        'Recherchez dans les services, actualités, documents PDF et questions fréquentes. Le moteur tolère les petites fautes de frappe et normalise l’arabe et le français.',
      placeholder: 'Rechercher un service, une actualité, un PDF ou une question...',
      submit: 'Rechercher',
      queryPrefix: 'Résultats pour',
      results: 'résultat(s)',
      noQuery: 'Saisissez au moins deux caractères pour lancer la recherche.',
      noResults: 'Aucun résultat trouvé. Essayez d’autres mots-clés ou vérifiez l’orthographe.',
      typoHint:
        'Recherche intelligente : les petites fautes de frappe, les accents, les diacritiques et les variantes de lettres arabes (أ/ا، ة/ه، ى/ي) sont tolérés.',
      quickTitle: 'Accès rapide',
      quickLinks: [
        { href: '/services/waste-calendar', label: 'Calendrier de collecte des déchets' },
        { href: '/services/emergency-numbers', label: "Numéros d'urgence et de contact" },
        { href: '/faq', label: 'Questions fréquentes (FAQ)' },
        { href: '/services/complaints', label: 'Déposer une plainte' },
      ],
      groups: {
        services: 'Services',
        faq: 'Questions fréquentes',
        news: 'Actualités',
        documents: 'Documents PDF',
        agenda: 'Agenda',
        pages: 'Pages',
        portfolios: 'Artisans',
        femmes: 'Femmes entrepreneures',
      },
      validated: 'Source vérifiée',
      toValidate: 'À valider',
      openPdf: 'Ouvrir le PDF',
      viewAllFaq: 'Toutes les FAQ',
    },
    en: {
      title: 'Global search',
      subtitle:
        'Search services, news, PDF documents and frequently asked questions. The engine tolerates minor typos and normalises Arabic and French text.',
      placeholder: 'Search a service, news item, PDF or question...',
      submit: 'Search',
      queryPrefix: 'Results for',
      results: 'result(s)',
      noQuery: 'Enter at least two characters to start searching.',
      noResults: 'No results found. Try other keywords or check the spelling.',
      typoHint:
        'Smart search: minor typos, accents, diacritics and Arabic letter variants (أ/ا، ة/ه، ى/ي) are tolerated.',
      quickTitle: 'Quick access',
      quickLinks: [
        { href: '/services/waste-calendar', label: 'Waste collection calendar' },
        { href: '/services/emergency-numbers', label: 'Emergency & utility numbers' },
        { href: '/faq', label: 'Frequently asked questions' },
        { href: '/services/complaints', label: 'Submit a complaint' },
      ],
      groups: {
        services: 'Services',
        faq: 'Frequently asked questions',
        news: 'News',
        documents: 'PDF documents',
        agenda: 'Agenda',
        pages: 'Pages',
        portfolios: 'Artisans',
        femmes: 'Women entrepreneurs',
      },
      validated: 'Verified source',
      toValidate: 'To be validated',
      openPdf: 'Open PDF',
      viewAllFaq: 'All FAQs',
    },
  }[locale];

  const validationLabels: Record<string, string> = {
    VALIDATED: labels.validated,
    TO_VALIDATE: labels.toValidate,
  };

  const groupDefinitions = [
    { key: 'services', items: results.services, icon: Wrench, tone: 'text-[#0E57CC] bg-[#EBF1FC]' },
    { key: 'femmes', items: results.femmes, icon: Sparkles, tone: 'text-[#C2591A] bg-orange-50' },
    { key: 'faq', items: results.faq, icon: HelpCircle, tone: 'text-[#148B5B] bg-emerald-50' },
    { key: 'news', items: results.news, icon: Newspaper, tone: 'text-[#D97706] bg-amber-50' },
    { key: 'documents', items: results.documents, icon: FileText, tone: 'text-[#7255B3] bg-violet-50' },
    { key: 'agenda', items: results.agenda, icon: CalendarDays, tone: 'text-[#0E57CC] bg-[#EBF1FC]' },
    { key: 'pages', items: results.pages, icon: Layers, tone: 'text-slate-600 bg-slate-100' },
    { key: 'portfolios', items: results.portfolios, icon: Store, tone: 'text-[#C2591A] bg-orange-50' },
  ] as const;

  const activeGroups = groupDefinitions.filter((group) => group.items.length > 0);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <header className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
            <SearchIcon className="w-7 h-7 text-[#FFCE20]" />
            <span>{labels.title}</span>
          </h1>
          <p className="text-sm text-blue-100 leading-relaxed max-w-4xl">{labels.subtitle}</p>
        </div>

        <form action={`/${locale}/search`} method="GET" role="search" className="flex flex-col sm:flex-row gap-2 max-w-3xl">
          <label htmlFor="global-search-input" className="sr-only">
            {labels.placeholder}
          </label>
          <input
            id="global-search-input"
            type="search"
            name="q"
            defaultValue={q}
            placeholder={labels.placeholder}
            className="flex-1 h-12 px-4 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#FFCE20]/60"
          />
          <button
            type="submit"
            className="h-12 px-6 rounded-xl bg-[#FFCE20] text-[#02346D] font-extrabold text-sm hover:bg-[#ffd84d] transition cursor-pointer"
          >
            {labels.submit}
          </button>
        </form>

        {trimmed.length >= 2 && total > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-bold text-blue-50">
              {labels.queryPrefix} <span className="text-[#FFCE20]">« {trimmed} »</span> · {total}{' '}
              {labels.results}
            </div>
            <div className="flex flex-wrap gap-2">
              {activeGroups.map((group) => {
                const Icon = group.icon;
                return (
                  <a
                    key={group.key}
                    href={`#results-${group.key}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{labels.groups[group.key]}</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-[#FFCE20] text-[#02346D] text-[10px] font-extrabold">
                      {group.items.length}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </header>

      <div className="rounded-2xl border border-blue-200 bg-[#EBF1FC] p-4 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-[#0E57CC] shrink-0 mt-0.5" />
        <p>{labels.typoHint}</p>
      </div>

      {trimmed.length < 2 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
          <p className="text-sm text-slate-600 font-semibold">{labels.noQuery}</p>
          <div className="space-y-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-slate-400">
              {labels.quickTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {labels.quickLinks.map((link) => (
                <Link
                  key={link.href}
                  href={localizeHref(locale, link.href)}
                  className="flex items-center justify-between gap-2 p-4 rounded-xl bg-[#F4F7FD] hover:bg-[#E4EBF9] text-sm font-bold text-[#02346D] transition"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 rtl:rotate-180" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {trimmed.length >= 2 && total === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <p className="text-sm text-slate-600 font-semibold">{labels.noResults}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {labels.quickLinks.map((link) => (
              <Link
                key={link.href}
                href={localizeHref(locale, link.href)}
                className="px-4 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-bold hover:bg-[#E4EBF9] transition"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {trimmed.length >= 2 && total > 0 && (
        <div className="space-y-5">
          {activeGroups.map((group) => {
            const Icon = group.icon;
            return (
              <section
                key={group.key}
                id={`results-${group.key}`}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4 scroll-mt-36"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#02346D] flex items-center gap-2">
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${group.tone}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span>{labels.groups[group.key]}</span>
                    <span className="text-xs font-bold text-slate-400">({group.items.length})</span>
                  </h2>
                  {group.key === 'faq' && (
                    <Link
                      href={localizeHref(locale, '/faq')}
                      className="text-xs font-extrabold text-[#0E57CC] hover:underline shrink-0"
                    >
                      {labels.viewAllFaq}
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {group.key === 'services' &&
                    results.services.map((item) => (
                      <Link
                        key={item.id}
                        href={groupHref(locale, item.href)}
                        className="group p-4 rounded-xl bg-[#F4F7FD] border border-slate-100 hover:border-[#0E57CC]/30 hover:bg-[#EBF1FC] transition flex flex-col gap-1.5"
                      >
                        <span className="font-extrabold text-[#02346D] text-sm group-hover:text-[#0E57CC]">
                          {item.title}
                        </span>
                        {item.subtitle && (
                          <span className="text-xs text-slate-600 leading-relaxed">{item.subtitle}</span>
                        )}
                      </Link>
                    ))}

                  {group.key === 'faq' &&
                    results.faq.map((item) => {
                      const isValidated = item.validationStatus === 'VALIDATED';
                      return (
                        <Link
                          key={item.id}
                          href={groupHref(locale, item.href)}
                          className="group p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 hover:border-emerald-300 transition flex flex-col gap-2"
                        >
                          <span className="flex items-start justify-between gap-2">
                            <span className="font-extrabold text-[#02346D] text-sm group-hover:text-[#0E57CC] leading-snug">
                              {item.question || item.title}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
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
                          </span>
                          {item.answer && (
                            <span className="text-xs text-slate-600 leading-relaxed line-clamp-3 whitespace-pre-line">
                              {item.answer}
                            </span>
                          )}
                          {item.category && (
                            <span className="text-[11px] font-bold text-emerald-800">{item.category}</span>
                          )}
                        </Link>
                      );
                    })}

                  {group.key === 'news' &&
                    results.news.map((item) => (
                      <Link
                        key={item.id}
                        href={groupHref(locale, item.href)}
                        className="group p-4 rounded-xl bg-amber-50/40 border border-amber-100 hover:border-amber-300 transition flex flex-col gap-1.5"
                      >
                        <span className="font-extrabold text-[#02346D] text-sm group-hover:text-[#0E57CC]">
                          {item.title}
                        </span>
                        {item.excerpt && (
                          <span className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                            {item.excerpt}
                          </span>
                        )}
                      </Link>
                    ))}

                  {group.key === 'documents' &&
                    results.documents.map((item) => (
                      <a
                        key={item.id}
                        href={item.downloadUrl || item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group p-4 rounded-xl bg-violet-50/40 border border-violet-100 hover:border-violet-300 transition flex items-start justify-between gap-3"
                      >
                        <span className="flex flex-col gap-1 min-w-0">
                          <span className="font-extrabold text-[#02346D] text-sm group-hover:text-[#0E57CC]">
                            {item.title}
                          </span>
                          <span className="text-[11px] font-bold text-violet-700">
                            {[item.category, item.fiscalYear, item.referenceCode]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          {item.summary && (
                            <span className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                              {item.summary}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-violet-200 text-[11px] font-extrabold text-violet-700">
                          <FileText className="w-3.5 h-3.5" />
                          {labels.openPdf}
                        </span>
                      </a>
                    ))}

                  {group.key === 'agenda' &&
                    results.agenda.map((item) => (
                      <Link
                        key={item.id}
                        href={groupHref(locale, item.href)}
                        className="group p-4 rounded-xl bg-[#F4F7FD] border border-slate-100 hover:border-[#0E57CC]/30 transition flex items-center justify-between gap-3"
                      >
                        <span className="font-extrabold text-[#02346D] text-sm group-hover:text-[#0E57CC]">
                          {item.title}
                        </span>
                        {item.startDate && (
                          <span className="text-[11px] font-bold text-slate-500 shrink-0">
                            {new Date(item.startDate).toLocaleDateString(
                              locale === 'ar' ? 'ar-TN' : locale === 'en' ? 'en-GB' : 'fr-TN'
                            )}
                          </span>
                        )}
                      </Link>
                    ))}

                  {group.key === 'pages' &&
                    results.pages.map((item) => (
                      <Link
                        key={item.id}
                        href={groupHref(locale, item.href)}
                        className="group p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-[#0E57CC]/30 transition flex items-center justify-between gap-3"
                      >
                        <span className="font-extrabold text-[#02346D] text-sm group-hover:text-[#0E57CC]">
                          {item.title}
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 rtl:rotate-180" />
                      </Link>
                    ))}

                  {group.key === 'portfolios' &&
                    results.portfolios.map((item) => (
                      <Link
                        key={item.id}
                        href={groupHref(locale, item.href)}
                        className="group p-4 rounded-xl bg-orange-50/40 border border-orange-100 hover:border-orange-300 transition flex flex-col gap-1"
                      >
                        <span className="font-extrabold text-[#02346D] text-sm group-hover:text-[#0E57CC]">
                          {item.title}
                        </span>
                        {item.ownerName && (
                          <span className="text-xs text-slate-600">{item.ownerName}</span>
                        )}
                      </Link>
                    ))}

                  {group.key === 'femmes' &&
                    results.femmes.map((item) => (
                      <Link
                        key={item.id}
                        href={groupHref(locale, item.href)}
                        className="group p-4 rounded-xl bg-orange-50/40 border border-orange-100 hover:border-orange-300 transition flex flex-col gap-1.5"
                      >
                        <span className="font-extrabold text-[#02346D] text-sm group-hover:text-[#0E57CC]">
                          {item.title}
                        </span>
                        <span className="text-xs text-slate-600">
                          {[item.activityName, item.category, item.quartier]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                        {item.isDemo && (
                          <span className="self-start px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                            DÉMO
                          </span>
                        )}
                      </Link>
                    ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
