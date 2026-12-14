import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { ArrowRight, Calendar, MapPin, Megaphone, Tent } from 'lucide-react';
import { localizeHref, tUi } from '@/lib/i18n';

export function NewsAndAgendaSplit({
  locale,
  content,
  news,
  agenda,
}: {
  locale: LocaleCode;
  content: Record<string, any>;
  news: any[];
  agenda: any[];
}) {
  const featuredNews = news.slice(0, content?.maxNewsItems || 3);
  const firstNews = featuredNews[0];
  const otherNews = featuredNews.slice(1);
  const nextEvent = agenda[0];

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bloc Actualités */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/70 overflow-hidden flex flex-col">
          <div className="bg-[#02346E] text-white px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5 font-bold text-base">
              <Megaphone className="w-5 h-5 text-[#FFCE20]" />
              <span>{pickLocalized(content?.newsHeader, locale)}</span>
            </div>
            <Link
              href={localizeHref(locale, content?.newsViewAllHref || '/news')}
              className="text-xs font-semibold text-blue-100 hover:text-[#FFCE20] inline-flex items-center gap-1"
            >
              <span>{pickLocalized(content?.newsViewAllLabel, locale)}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </Link>
          </div>

          <div className="p-5 space-y-4 flex-1">
            {firstNews ? (
              <Link
                href={localizeHref(locale, `/news/${firstNews.slug}`)}
                className="flex flex-col sm:flex-row gap-4 group"
              >
                <div className="sm:w-44 h-32 rounded-xl overflow-hidden bg-slate-100 shrink-0 relative">
                  <img
                    src={
                      firstNews.coverMedia?.id
                        ? `/api/v1/media/${firstNews.coverMedia.id}/file`
                        : '/images/hero-tataouine.jpg'
                    }
                    alt={pickLocalized(firstNews.titleJson, locale)}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <h3 className="font-bold text-[#02346D] text-base leading-snug group-hover:underline">
                      {pickLocalized(firstNews.titleJson, locale)}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                      {pickLocalized(firstNews.excerptJson, locale)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {firstNews.publishedAt
                        ? new Date(firstNews.publishedAt).toLocaleDateString(
                            locale === 'ar' ? 'ar-TN' : locale === 'en' ? 'en-GB' : 'fr-FR'
                          )
                        : '—'}
                    </span>
                    <span className="px-3 py-0.5 rounded-full bg-[#FFCE20] text-[#02346D] text-[11px] font-bold">
                      {firstNews.category}
                    </span>
                  </div>
                </div>
              </Link>
            ) : (
              <p className="text-sm text-slate-500">{tUi(locale, 'noNews')}</p>
            )}

            {otherNews.length > 0 && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {otherNews.map((item) => (
                  <Link
                    key={item.id}
                    href={localizeHref(locale, `/news/${item.slug}`)}
                    className="p-3 rounded-xl bg-[#EBF1FC]/60 hover:bg-[#E4EBF9] transition"
                  >
                    <div className="text-xs font-bold text-[#02346D] line-clamp-2">
                      {pickLocalized(item.titleJson, locale)}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bloc Agenda Communal */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/70 overflow-hidden flex flex-col">
          <div className="bg-[#02346E] text-white px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5 font-bold text-base">
              <Calendar className="w-5 h-5 text-[#FFCE20]" />
              <span>{pickLocalized(content?.agendaHeader, locale)}</span>
            </div>
            <Link
              href={localizeHref(locale, content?.agendaViewAllHref || '/agenda')}
              className="text-xs font-semibold text-blue-100 hover:text-[#FFCE20] inline-flex items-center gap-1"
            >
              <span>{pickLocalized(content?.agendaViewAllLabel, locale)}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </Link>
          </div>

          <div className="p-5 flex-1 flex items-center justify-between gap-4">
            {nextEvent ? (
              <>
                <div className="flex items-center gap-5">
                  <div className="w-28 rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-center shrink-0">
                    <div className="bg-[#0E57CC] text-white text-xs font-bold py-1.5">
                      {new Date(nextEvent.startDate).toLocaleDateString(
                        locale === 'ar' ? 'ar-TN' : locale === 'en' ? 'en-US' : 'fr-FR',
                        { month: 'long' }
                      )}
                    </div>
                    <div className="py-2.5 bg-white">
                      <div className="text-2xl font-extrabold text-[#02346D]">
                        {new Date(nextEvent.startDate).getDate()}
                        {nextEvent.endDate
                          ? `-${new Date(nextEvent.endDate).getDate()}`
                          : ''}
                      </div>
                      <div className="text-xs font-bold text-slate-500">
                        {new Date(nextEvent.startDate).getFullYear()}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-bold text-[#02346D] text-base sm:text-lg leading-snug">
                      {pickLocalized(nextEvent.titleJson, locale)}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#0E57CC]" />
                      <span>{pickLocalized(nextEvent.locationJson, locale)}</span>
                    </div>
                    {nextEvent.priceLabel && (
                      <span className="inline-block px-3.5 py-1 rounded-full bg-[#FFCE20] text-[#02346D] text-xs font-extrabold">
                        {nextEvent.priceLabel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="hidden sm:flex items-center justify-center w-28 h-24 rounded-2xl bg-[#EBF1FC] text-[#0E57CC] shrink-0">
                  <Tent className="w-14 h-14 stroke-[1.5]" />
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">{tUi(locale, 'noEvents')}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
