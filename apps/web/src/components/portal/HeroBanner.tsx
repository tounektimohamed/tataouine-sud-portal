'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Search } from 'lucide-react';
import { localizeHref } from '@/lib/i18n';

export function HeroBanner({
  locale,
  content,
}: {
  locale: LocaleCode;
  content: Record<string, any>;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length > 0) {
      router.push(`/${locale}/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const bgUrl = content?.backgroundImageUrl || '/images/hero-tataouine.jpg';

  return (
    <section className="relative overflow-hidden">
      <div
        className="relative min-h-[390px] sm:min-h-[430px] flex items-center bg-cover bg-center"
        style={{ backgroundImage: `url('${bgUrl}')` }}
      >
        {/* Dégradé adaptatif LTR/RTL */}
        <div
          className={`absolute inset-0 ${
            locale === 'ar'
              ? 'bg-gradient-to-l from-[#02346D]/85 via-[#02346D]/55 to-black/25'
              : 'bg-gradient-to-r from-[#02346D]/85 via-[#02346D]/55 to-black/25'
          }`}
        />

        <div className="relative z-10 max-w-[1360px] mx-auto w-full px-4 sm:px-6 pt-10 pb-20">
          <div className="max-w-3xl space-y-4 text-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs font-semibold text-[#FFE61E]">
              {pickLocalized(content?.kicker, locale)}
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight drop-shadow-sm">
              {pickLocalized(content?.title, locale)}{' '}
              <span className="text-[#FFE61E]">
                {pickLocalized(content?.highlightedText, locale)}
              </span>
            </h1>

            <p className="text-base sm:text-xl text-white/95 italic font-medium">
              {pickLocalized(content?.subtitle, locale)}
            </p>
            <div className="w-24 h-1 rounded-full bg-[#FFCE20]" />

            {/* Barre de recherche centrale fidèle à landing_page.png */}
            <form
              onSubmit={handleSearch}
              className="mt-6 max-w-2xl bg-white rounded-full p-1.5 shadow-xl flex items-center gap-2"
            >
              <div className="ps-4 text-slate-400">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={pickLocalized(content?.searchPlaceholder, locale)}
                className="flex-1 bg-transparent text-slate-800 placeholder:text-slate-400 text-sm sm:text-base focus:outline-none py-2"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#02346D] hover:bg-[#012550] text-white font-bold text-sm transition cursor-pointer shrink-0"
              >
                {pickLocalized(content?.searchButtonLabel, locale)}
              </button>
            </form>

            {/* Boutons CTA complémentaires */}
            {Array.isArray(content?.ctas) && content.ctas.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {content.ctas.map((cta: any, idx: number) => (
                  <Link
                    key={idx}
                    href={localizeHref(locale, cta.href)}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                      cta.variant === 'primary'
                        ? 'bg-[#FFCE20] text-[#02346D] hover:bg-[#ffd84d]'
                        : 'bg-white/15 text-white border border-white/30 hover:bg-white/25 backdrop-blur-sm'
                    }`}
                  >
                    {pickLocalized(cta.label, locale)}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {content?.showGeometricFrieze && <div className="geometric-frieze" />}
    </section>
  );
}
