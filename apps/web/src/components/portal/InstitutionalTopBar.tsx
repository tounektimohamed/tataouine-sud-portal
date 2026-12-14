import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Globe, Search, ShieldCheck, UserPlus, LogIn } from 'lucide-react';
import { localizeHref, tUi } from '@/lib/i18n';

export function InstitutionalTopBar({
  locale,
  settings,
  translations,
}: {
  locale: LocaleCode;
  settings: Record<string, any>;
  translations?: Record<string, any>;
}) {
  const govText = pickLocalized(
    settings?.general?.governorateBanner,
    locale,
    "République Tunisienne · Ministère de l'Intérieur · Gouvernorat de Tataouine"
  );

  return (
    <div className="bg-[#012550] text-white/90 text-xs border-b border-white/10">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium truncate">
          <span className="inline-block w-2 h-2 rounded-full bg-[#FFCE20] shrink-0" />
          <span className="truncate">{govText}</span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href={localizeHref(locale, '/search')}
            className="hidden sm:inline-flex items-center gap-1 hover:text-[#FFCE20] transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{locale === 'ar' ? 'بحث' : locale === 'en' ? 'Search' : 'Recherche'}</span>
          </Link>

          <div className="flex items-center gap-1.5 border-s border-white/20 ps-3">
            <Globe className="w-3.5 h-3.5 text-[#FFCE20]" />
            {(['ar', 'fr', 'en'] as const).map((loc) => (
              <Link
                key={loc}
                href={`/${loc}`}
                className={`px-1.5 py-0.5 rounded text-[11px] font-semibold uppercase transition ${
                  loc === locale ? 'bg-[#FFCE20] text-[#02346D]' : 'hover:bg-white/15'
                }`}
              >
                {loc}
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3 border-s border-white/20 ps-3">
            <Link
              href={localizeHref(locale, '/citizen/login')}
              className="inline-flex items-center gap-1 hover:text-[#FFCE20] transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{tUi(locale, 'login', translations)}</span>
            </Link>
            <Link
              href={localizeHref(locale, '/citizen/register')}
              className="inline-flex items-center gap-1 hover:text-[#FFCE20] transition"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{tUi(locale, 'register', translations)}</span>
            </Link>
            <Link
              href={localizeHref(locale, '/admin')}
              className="inline-flex items-center gap-1 text-[#FFCE20] hover:underline font-semibold"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{tUi(locale, 'adminConsole', translations)}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
