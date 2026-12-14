import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { FileSpreadsheet, MessageSquarePlus, Smartphone, Sparkles, UsersRound } from 'lucide-react';
import { localizeHref } from '@/lib/i18n';
import { isPlaceholderValue, pendingLabel } from '@/lib/ter';

const SPACE_ICONS: Record<string, any> = {
  UsersRound,
  Sparkles,
  FileSpreadsheet,
  MessageSquarePlus,
};

export function SpacesAndMobileBanner({
  locale,
  content,
}: {
  locale: LocaleCode;
  content: Record<string, any>;
}) {
  const spaces = Array.isArray(content?.spaces) ? content.spaces : [];
  const mobile = content?.mobileApp || {};
  const downloadHref = mobile.downloadHref;
  const downloadPending =
    isPlaceholderValue(downloadHref) || !/^https?:\/\//i.test(String(downloadHref || '').trim());

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200/70 shadow-xs"
        >
          <h2 className="text-xl font-extrabold text-[#02346D] mb-5">
            {pickLocalized(content?.spacesTitle, locale)}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {spaces.map((sp: any, idx: number) => {
              const IconComp = SPACE_ICONS[sp.icon] || UsersRound;
              return (
                <Link
                  key={idx}
                  href={localizeHref(locale, sp.href)}
                  className="p-4 rounded-2xl bg-[#EBF1FC]/70 hover:bg-[#E4EBF9] border border-transparent hover:border-[#02346D]/20 transition flex items-start gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#02346D] text-white flex items-center justify-center shrink-0">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-[#02346D]">
                      {pickLocalized(sp.title, locale)}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {pickLocalized(sp.description, locale)}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-gradient-to-br from-[#FFCE20] to-[#f4b800] rounded-3xl p-6 text-[#02346D] flex flex-col justify-between shadow-sm">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#02346D] text-white flex items-center justify-center">
              <Smartphone className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-extrabold">{pickLocalized(mobile.title, locale)}</h3>
            <p className="text-xs font-medium text-[#02346D]/85 leading-relaxed">
              {pickLocalized(mobile.subtitle, locale)}
            </p>
          </div>

          <div className="pt-5">
            {downloadPending ? (
              <div className="inline-flex flex-col items-start gap-1.5">
                <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#02346D]/45 text-white text-xs font-bold cursor-not-allowed">
                  <Smartphone className="w-4 h-4" />
                  <span>{pickLocalized(mobile.badgeLabel, locale)}</span>
                </span>
                <span className="inline-flex items-center rounded-full bg-[#02346D]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#02346D]">
                  {pendingLabel(locale)}
                </span>
              </div>
            ) : (
              <a
                href={downloadHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-bold hover:bg-[#012550] transition"
              >
                <span>{pickLocalized(mobile.badgeLabel, locale)}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
