import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Award, Calendar, AlertTriangle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { isPlaceholderLocalized, pendingLabel } from '@/lib/ter';

export default async function ExternalCompetitionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;

  let items: any[] = [];
  try {
    const res = await apiFetch<{ items: any[] }>('/competitions');
    items = res.items || [];
  } catch {
    items = [];
  }
  const hasPending = items.some(
    (c) => isPlaceholderLocalized(c.titleJson) || isPlaceholderLocalized(c.descJson)
  );
  const pending = pendingLabel(locale);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {locale === 'ar' ? 'المناظرات الخارجية' : locale === 'en' ? 'External Competitions' : 'Concours Externes'}
        </h1>
      </div>

      {hasPending && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {locale === 'ar'
              ? 'بعض معطيات هذه الصفحة في انتظار استكمالها من طرف البلدية.'
              : locale === 'en'
              ? 'Some information on this page is awaiting completion by the municipality.'
              : 'Certaines informations de cette page sont en attente de complétion par la municipalité.'}{' '}
            <span className="inline-flex items-center rounded-full bg-amber-200/70 px-2 py-0.5 text-[10px] font-extrabold">
              {pending}
            </span>
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#FFCE20] text-[#02346D] text-xs font-extrabold">
                {c.refCode}
              </span>
              <Award className="w-5 h-5 text-[#02346D]" />
            </div>
            <h2 className="font-bold text-lg text-[#02346D]">{pickLocalized(c.titleJson, locale)}</h2>
            <p className="text-sm text-slate-600">{pickLocalized(c.descJson, locale)}</p>
            <div className="text-xs text-slate-500 flex items-center gap-2 pt-2 border-t border-slate-100">
              <Calendar className="w-4 h-4" />
              <span>
                {new Date(c.openDate).toLocaleDateString()} → {new Date(c.closeDate).toLocaleDateString()}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
