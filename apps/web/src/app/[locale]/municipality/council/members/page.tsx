import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { UserCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { isPlaceholderValue, pendingLabel } from '@/lib/ter';

export default async function CouncilMembersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;
  let members: any[] = [];
  try {
    const res = await apiFetch<{ members: any[] }>('/council/members');
    members = res.members || [];
  } catch {
    members = [];
  }
  const pending = pendingLabel(locale);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {locale === 'ar' ? 'أعضاء المجلس البلدي' : locale === 'en' ? 'Municipal Council Members' : 'Membres du Conseil Municipal'}
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {members.map((m) => (
          <div key={m.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#EBF1FC] text-[#02346D] flex items-center justify-center">
              <UserCheck className="w-7 h-7" />
            </div>
            <h2 className="font-extrabold text-[#02346D] text-lg">
              {isPlaceholderValue(pickLocalized(m.fullNameJson, locale)) ? (
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-900">
                  {pending}
                </span>
              ) : (
                pickLocalized(m.fullNameJson, locale)
              )}
            </h2>
            <div className="text-sm font-semibold text-[#0E57CC]">{pickLocalized(m.roleJson, locale)}</div>
            {m.commissionJson && (
              <div className="text-xs text-slate-600">{pickLocalized(m.commissionJson, locale)}</div>
            )}
            <div className="text-xs text-slate-400 pt-2 border-t border-slate-100">
              {locale === 'ar' ? 'النيابة' : locale === 'en' ? 'Mandate' : 'Mandat'} :{' '}
              {isPlaceholderValue(m.mandatePeriod) ? (
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                  {pending}
                </span>
              ) : (
                m.mandatePeriod
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
