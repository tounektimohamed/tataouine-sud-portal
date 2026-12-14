import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Calendar, MapPin } from 'lucide-react';
import { apiFetch } from '@/lib/api';

export default async function AgendaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;

  let items: any[] = [];
  try {
    const res = await apiFetch<{ items: any[] }>('/agenda');
    items = res.items || [];
  } catch {
    items = [];
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {locale === 'ar' ? 'الأجندة البلدية' : locale === 'en' ? 'Municipal Agenda' : 'Agenda Communal'}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((ev) => (
          <div key={ev.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex gap-5">
            <div className="w-24 rounded-2xl border border-slate-200 overflow-hidden text-center shrink-0 self-start">
              <div className="bg-[#0E57CC] text-white text-xs font-bold py-1">
                {new Date(ev.startDate).toLocaleDateString(locale === 'ar' ? 'ar-TN' : 'fr-FR', { month: 'short' })}
              </div>
              <div className="py-2">
                <div className="text-xl font-extrabold text-[#02346D]">{new Date(ev.startDate).getDate()}</div>
                <div className="text-[11px] text-slate-500">{new Date(ev.startDate).getFullYear()}</div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-bold text-lg text-[#02346D]">{pickLocalized(ev.titleJson, locale)}</h2>
              <p className="text-sm text-slate-600">{pickLocalized(ev.descJson, locale)}</p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#0E57CC]" />
                  {pickLocalized(ev.locationJson, locale)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(ev.startDate).toLocaleDateString()}
                </span>
                {ev.priceLabel && (
                  <span className="px-3 py-0.5 rounded-full bg-[#FFCE20] text-[#02346D] font-extrabold">
                    {ev.priceLabel}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
