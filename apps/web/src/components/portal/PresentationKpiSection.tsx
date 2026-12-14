import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { ArrowRight, BarChart3, Building2, Landmark, Map, Users } from 'lucide-react';
import { localizeHref } from '@/lib/i18n';
import { isPlaceholderValue, pendingLabel } from '@/lib/ter';

const KPI_ICONS: Record<string, any> = {
  Landmark,
  Map,
  Building2,
  Users,
  BarChart3,
};

export function PresentationKpiSection({
  locale,
  content,
}: {
  locale: LocaleCode;
  content: Record<string, any>;
}) {
  const kpis = Array.isArray(content?.kpis) ? content.kpis : [];

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-12">
      <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/70 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#02346D] leading-snug">
            {pickLocalized(content?.title, locale)}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {pickLocalized(content?.description, locale)}
          </p>
          <Link
            href={localizeHref(locale, content?.ctaHref || '/municipality/presentation/history')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#02346D] text-white text-sm font-bold hover:bg-[#012550] transition"
          >
            <span>{pickLocalized(content?.ctaLabel, locale)}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 gap-4">
          {kpis.map((kpi: any) => {
            const IconComp = KPI_ICONS[kpi.icon] || BarChart3;
            return (
              <div
                key={kpi.key}
                className="rounded-2xl bg-[#EBF1FC]/80 border border-[#02346D]/10 p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">
                    {pickLocalized(kpi.label, locale)}
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-[#02346D] text-[#FFCE20] flex items-center justify-center">
                    <IconComp className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-base sm:text-lg font-extrabold text-[#02346D] break-words">
                  {isPlaceholderValue(kpi.value) ? (
                    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-900">
                      {pendingLabel(locale)}
                    </span>
                  ) : (
                    kpi.value
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
