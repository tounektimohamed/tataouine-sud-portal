import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { ChevronRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { CmsBlockRenderer } from '@/components/portal/CmsBlockRenderer';
import { localizeHref, tUi } from '@/lib/i18n';

export async function InstitutionalPageView({
  locale,
  slug,
  sidebarLinks,
}: {
  locale: LocaleCode;
  slug: string;
  sidebarLinks?: Array<{ href: string; label: { ar: string; fr: string; en: string } }>;
}) {
  let page: any = null;
  try {
    const res = await apiFetch<{ page: any }>(`/pages/${slug}`);
    page = res.page;
  } catch {
    page = null;
  }

  if (!page) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
          <h1 className="text-xl font-bold text-[#02346D]">{tUi(locale, 'pageDraftNotice')}</h1>
          <Link href={`/${locale}`} className="text-sm font-semibold text-[#0E57CC] hover:underline">
            {tUi(locale, 'backHome')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Fil d'Ariane */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href={`/${locale}`} className="hover:text-[#02346D]">
          {locale === 'ar' ? 'الاستقبال' : locale === 'en' ? 'Home' : 'Accueil'}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
        {page.breadcrumbParent && (
          <>
            <span>{page.breadcrumbParent}</span>
            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </>
        )}
        <span className="text-[#02346D]">{pickLocalized(page.titleJson, locale)}</span>
      </div>

      {/* En-tête de rubrique */}
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">{pickLocalized(page.titleJson, locale)}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {sidebarLinks && sidebarLinks.length > 0 && (
          <aside className="lg:col-span-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-1">
              {sidebarLinks.map((item) => {
                const active = item.href.endsWith(slug);
                return (
                  <Link
                    key={item.href}
                    href={localizeHref(locale, item.href)}
                    className={`block px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                      active
                        ? 'bg-[#02346D] text-white'
                        : 'text-slate-700 hover:bg-[#EBF1FC] hover:text-[#02346D]'
                    }`}
                  >
                    {pickLocalized(item.label, locale)}
                  </Link>
                );
              })}
            </div>
          </aside>
        )}

        <div className={sidebarLinks && sidebarLinks.length > 0 ? 'lg:col-span-9 space-y-6' : 'lg:col-span-12 space-y-6'}>
          <CmsBlockRenderer locale={locale} blocks={page.blocks || []} />
        </div>
      </div>
    </div>
  );
}
