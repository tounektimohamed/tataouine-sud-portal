'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { LocaleCode } from '@tataouine/shared';
import { ArrowRight, FileText, HelpCircle, Loader2, Newspaper, Search, Sparkles, Wrench } from 'lucide-react';
import { getApiBase } from '@/lib/api';
import { localizeHref } from '@/lib/i18n';

type Suggestion = {
  id: string;
  type: string;
  group: string;
  title: string;
  subtitle?: string;
  href: string;
};

const ICONS: Record<string, typeof Search> = {
  services: Wrench,
  femmes: Sparkles,
  faq: HelpCircle,
  news: Newspaper,
  documents: FileText,
};

export function HeaderSearch({ locale }: { locale: LocaleCode }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `${getApiBase()}/search/suggest?q=${encodeURIComponent(trimmed)}&locale=${locale}`,
          { signal: controller.signal, cache: 'no-store' }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { suggestions?: Suggestion[] };
        setSuggestions(data.suggestions || []);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, locale]);

  const labels = {
    ar: {
      placeholder: 'ابحث في الخدمات والأخبار والوثائق والأسئلة الشائعة...',
      search: 'بحث',
      all: 'عرض كل النتائج',
      none: 'لا توجد اقتراحات.',
      hint: 'بحث فوري في خدمات البلدية والأخبار وملفات PDF والأسئلة الشائعة.',
    },
    fr: {
      placeholder: 'Rechercher un service, une actualité, un PDF ou une question fréquente...',
      search: 'Rechercher',
      all: 'Voir tous les résultats',
      none: 'Aucune suggestion.',
      hint: 'Recherche instantanée dans les services, actualités, PDF et FAQ.',
    },
    en: {
      placeholder: 'Search services, news, PDF documents or frequently asked questions...',
      search: 'Search',
      all: 'View all results',
      none: 'No suggestions.',
      hint: 'Instant search across services, news, PDFs and FAQ.',
    },
  }[locale];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    router.push(`/${locale}/search${trimmed ? `?q=${encodeURIComponent(trimmed)}` : ''}`);
  };

  return (
    <div className="bg-[#F4F7FD] border-t border-slate-200/70 print:hidden">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2.5">
        <div ref={wrapperRef} className="relative max-w-3xl mx-auto">
          <form role="search" onSubmit={submit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setOpen(false);
                }}
                placeholder={labels.placeholder}
                aria-label={labels.placeholder}
                aria-autocomplete="list"
                aria-controls="header-search-suggestions"
                aria-expanded={open}
                className="w-full h-10 rounded-full border border-slate-300 bg-white ps-10 pe-4 text-sm text-slate-800 placeholder:text-slate-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#0E57CC]/25 focus:border-[#0E57CC]/40"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-5 rounded-full bg-[#02346D] text-white text-xs sm:text-sm font-extrabold hover:bg-[#012550] transition cursor-pointer"
            >
              {labels.search}
            </button>
          </form>

          {open && query.trim().length >= 2 && (
            <div
              id="header-search-suggestions"
              role="listbox"
              className="absolute z-50 mt-2 w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
            >
              {loading ? (
                <div className="p-4 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" /> {labels.hint}
                </div>
              ) : suggestions.length > 0 ? (
                <ul className="divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
                  {suggestions.map((item) => {
                    const Icon = ICONS[item.group] || Search;
                    const href = item.href.startsWith('/api/')
                      ? item.href
                      : localizeHref(locale, item.href);
                    return (
                      <li key={`${item.group}-${item.id}`} role="option" aria-selected="false">
                        <a
                          href={href}
                          target={item.href.startsWith('/api/') ? '_blank' : undefined}
                          rel={item.href.startsWith('/api/') ? 'noopener noreferrer' : undefined}
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-3 px-4 py-3 hover:bg-[#EBF1FC] transition"
                        >
                          <span className="w-8 h-8 rounded-lg bg-[#EBF1FC] text-[#02346D] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-bold text-[#02346D] line-clamp-1">
                              {item.title}
                            </span>
                            {item.subtitle && (
                              <span className="block text-xs text-slate-500 line-clamp-1 mt-0.5">
                                {item.subtitle}
                              </span>
                            )}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="p-4 text-xs text-slate-500">{labels.none}</div>
              )}

              <button
                type="button"
                onClick={submit}
                className="w-full px-4 py-3 bg-[#F8FAFE] border-t border-slate-100 text-xs font-extrabold text-[#02346D] hover:bg-[#EBF1FC] flex items-center justify-between cursor-pointer"
              >
                <span>{labels.all}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
