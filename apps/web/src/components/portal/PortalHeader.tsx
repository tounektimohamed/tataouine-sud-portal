'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import {
  ChevronDown,
  Globe,
  Home,
  Menu,
  User,
  X,
  FileSearch,
} from 'lucide-react';
import { localizeHref, tUi } from '@/lib/i18n';
import { HeaderSearch } from './HeaderSearch';

export function PortalHeader({
  locale,
  settings,
  mainMenu,
  rubriquesMenu,
  translations,
}: {
  locale: LocaleCode;
  settings: Record<string, any>;
  mainMenu: any[];
  rubriquesMenu: any[];
  translations?: Record<string, any>;
}) {
  const pathname = usePathname();
  const [rubriquesOpen, setRubriquesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const brandName = pickLocalized(
    settings?.general?.municipalityName,
    locale,
    locale === 'ar' ? 'بلدية تطاوين الجنوبية' : 'Commune de Tataouine Sud'
  );
  const portalSubtitle = pickLocalized(
    settings?.general?.portalSubtitle,
    locale,
    locale === 'ar' ? 'البوابة الرسمية' : 'Portail Officiel'
  );
  const logoUrl = settings?.general?.logoUrl || '/images/coat-of-arms-tataouine.png';

  const switchLocaleHref = (targetLoc: LocaleCode) => {
    if (!pathname) return `/${targetLoc}`;
    const segments = pathname.split('/');
    segments[1] = targetLoc;
    return segments.join('/') || `/${targetLoc}`;
  };

  const nextLocale: LocaleCode = locale === 'ar' ? 'fr' : 'ar';

  return (
    <header className="sticky top-0 z-40 bg-[#FDFDFE]/95 backdrop-blur border-b border-slate-200/80 shadow-xs">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-[82px] flex items-center justify-between gap-3">
        {/* Brand */}
        <Link href={`/${locale}`} className="flex items-center gap-3 shrink-0 group">
          <img
            src={logoUrl}
            alt={brandName}
            className="h-14 w-auto object-contain"
          />
          <div className="border-s border-slate-200 ps-3">
            <div className="text-[#003C7B] font-extrabold text-base sm:text-lg leading-tight group-hover:text-[#02346D]">
              {brandName}
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              {portalSubtitle} · {locale === 'ar' ? 'Commune de Tataouine Sud' : 'بلدية تطاوين الجنوبية'}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-1.5 text-[14px] font-semibold text-slate-700">
          <Link
            href={`/${locale}`}
            aria-label="Accueil"
            className="w-10 h-10 rounded-lg bg-[#02346D] text-white flex items-center justify-center hover:bg-[#012550] transition"
          >
            <Home className="w-4 h-4" />
          </Link>

          {mainMenu
            .filter((item) => item.href !== '/')
            .slice(0, 2)
            .map((item) => (
              <Link
                key={item.id}
                href={localizeHref(locale, item.href)}
                className="px-3 py-2 rounded-lg hover:bg-[#E4EBF9] hover:text-[#02346D] transition"
              >
                {pickLocalized(item.labelJson, locale)}
              </Link>
            ))}

          {/* Mega Menu Dropdown Rubriques */}
          <div
            className="relative"
            onMouseEnter={() => setRubriquesOpen(true)}
            onMouseLeave={() => setRubriquesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setRubriquesOpen((v) => !v)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-[#E4EBF9] text-[#02346D] inline-flex items-center gap-1.5 hover:bg-[#d7e3f7] transition"
            >
              <span>{tUi(locale, 'rubriques', translations)}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${rubriquesOpen ? 'rotate-180' : ''}`} />
            </button>

            {rubriquesOpen && (
              <div className="absolute top-full start-0 pt-2 w-[780px] max-w-[90vw] z-50">
                <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 grid grid-cols-3 gap-5">
                  {rubriquesMenu.map((group) => (
                    <div key={group.id} className="space-y-2">
                      <Link
                        href={localizeHref(locale, group.href)}
                        onClick={() => setRubriquesOpen(false)}
                        className="block font-bold text-[#02346D] text-sm border-b border-slate-100 pb-1.5 hover:underline"
                      >
                        {pickLocalized(group.labelJson, locale)}
                      </Link>
                      <ul className="space-y-1">
                        {(group.children || []).map((child: any) => (
                          <li key={child.id}>
                            <Link
                              href={localizeHref(locale, child.href)}
                              onClick={() => setRubriquesOpen(false)}
                              className="block text-xs text-slate-600 hover:text-[#02346D] hover:bg-[#EBF1FC] px-2 py-1 rounded transition"
                            >
                              {pickLocalized(child.labelJson, locale)}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {mainMenu
            .filter((item) => item.href !== '/')
            .slice(2, 5)
            .map((item) => (
              <Link
                key={item.id}
                href={localizeHref(locale, item.href)}
                className="px-3 py-2 rounded-lg hover:bg-[#E4EBF9] hover:text-[#02346D] transition"
              >
                {pickLocalized(item.labelJson, locale)}
              </Link>
            ))}
        </nav>

        {/* Actions droites */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={switchLocaleHref(nextLocale)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F0F3FC] border border-slate-200 text-xs font-bold text-[#02346D] hover:bg-[#E4EBF9] transition"
          >
            <Globe className="w-4 h-4" />
            <span>{nextLocale === 'ar' ? 'عربي' : 'FR'}</span>
          </Link>

          <Link
            href={localizeHref(locale, '/services/building-permits')}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#02346D]/25 text-[#02346D] bg-white hover:bg-[#EBF1FC] text-xs font-bold transition"
          >
            <FileSearch className="w-4 h-4" />
            <span>{tUi(locale, 'trackFile', translations)}</span>
          </Link>

          <Link
            href={localizeHref(locale, '/citizen/login')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#02346D] text-white text-xs sm:text-sm font-bold hover:bg-[#012550] shadow-sm transition"
          >
            <User className="w-4 h-4" />
            <span>{tUi(locale, 'citizenSpace', translations)}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="xl:hidden p-2 rounded-lg border border-slate-200 text-[#02346D]"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Barre de recherche globale, visible sur toutes les pages */}
      <HeaderSearch locale={locale} />

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="flex flex-wrap gap-2">
            {mainMenu.map((item) => (
              <Link
                key={item.id}
                href={localizeHref(locale, item.href)}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg bg-[#EBF1FC] text-[#02346D] text-sm font-semibold"
              >
                {pickLocalized(item.labelJson, locale)}
              </Link>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            {rubriquesMenu.map((group) => (
              <div key={group.id}>
                <div className="font-bold text-[#02346D] text-sm mb-1.5">
                  {pickLocalized(group.labelJson, locale)}
                </div>
                <ul className="space-y-1">
                  {(group.children || []).map((child: any) => (
                    <li key={child.id}>
                      <Link
                        href={localizeHref(locale, child.href)}
                        onClick={() => setMobileOpen(false)}
                        className="text-xs text-slate-600 hover:text-[#02346D]"
                      >
                        {pickLocalized(child.labelJson, locale)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
