import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Calendar } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { localizeHref, tUi } from '@/lib/i18n';

export default async function NewsListPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;

  let items: any[] = [];
  try {
    const res = await apiFetch<{ items: any[] }>('/news?limit=30');
    items = res.items || [];
  } catch {
    items = [];
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {locale === 'ar' ? 'أخبار البلدية' : locale === 'en' ? 'Municipal News' : 'Actualités Municipales'}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((item) => (
          <Link
            key={item.id}
            href={localizeHref(locale, `/news/${item.slug}`)}
            className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-md transition flex flex-col justify-between"
          >
            <img
              src={
                item.coverMedia?.id
                  ? `/api/v1/media/${item.coverMedia.id}/file`
                  : '/images/hero-tataouine.jpg'
              }
              alt={pickLocalized(item.titleJson, locale)}
              className="w-full h-44 object-cover"
            />
            <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="inline-block px-3 py-0.5 rounded-full bg-[#FFCE20] text-[#02346D] text-[11px] font-extrabold">
                  {item.category}
                </span>
                <h2 className="font-bold text-[#02346D] text-base leading-snug">
                  {pickLocalized(item.titleJson, locale)}
                </h2>
                <p className="text-xs text-slate-600 line-clamp-3">
                  {pickLocalized(item.excerptJson, locale)}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : '—'}
                </span>
                <span className="font-bold text-[#02346D]">{tUi(locale, 'readMore')}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
