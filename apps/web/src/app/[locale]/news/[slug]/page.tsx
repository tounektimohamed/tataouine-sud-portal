import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { ArrowLeft, Calendar } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { localizeHref } from '@/lib/i18n';

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as LocaleCode;

  let article: any = null;
  try {
    const res = await apiFetch<{ article: any }>(`/news/${slug}`);
    article = res.article;
  } catch {
    article = null;
  }

  if (!article) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12 text-center">
        <div className="bg-white rounded-2xl p-8 border border-slate-200">Article introuvable.</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href={localizeHref(locale, '/news')}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#02346D] hover:underline"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{locale === 'ar' ? 'كل الأخبار' : locale === 'en' ? 'All news' : 'Toutes les actualités'}</span>
      </Link>

      <article className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm">
        <img
          src={
            article.coverMedia?.id
              ? `/api/v1/media/${article.coverMedia.id}/file`
              : '/images/hero-tataouine.jpg'
          }
          alt={pickLocalized(article.titleJson, locale)}
          className="w-full h-72 object-cover"
        />
        <div className="p-6 sm:p-10 space-y-4">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-[#FFCE20] text-[#02346D] text-xs font-extrabold">
              {article.category}
            </span>
            <span className="text-xs text-slate-500 inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : '—'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#02346D]">
            {pickLocalized(article.titleJson, locale)}
          </h1>
          <p className="text-base font-semibold text-slate-600">
            {pickLocalized(article.excerptJson, locale)}
          </p>
          <div className="pt-4 border-t border-slate-100 whitespace-pre-line text-slate-700 leading-relaxed">
            {pickLocalized(article.bodyJson, locale)}
          </div>
        </div>
      </article>
    </div>
  );
}
