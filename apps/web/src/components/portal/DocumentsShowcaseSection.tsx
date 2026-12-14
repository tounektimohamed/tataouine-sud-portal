import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { ArrowRight, Download, FileText } from 'lucide-react';
import { localizeHref, tUi } from '@/lib/i18n';

export function DocumentsShowcaseSection({
  locale,
  content,
  documents,
}: {
  locale: LocaleCode;
  content: Record<string, any>;
  documents: any[];
}) {
  const codes: string[] = Array.isArray(content?.categoryCodes) ? content.categoryCodes : [];
  const featuredDocs =
    codes.length > 0
      ? codes
          .map((code) => documents.find((d) => d.category?.code === code))
          .filter(Boolean)
      : documents.slice(0, 4);

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-[#02346D]">
            {pickLocalized(content?.title, locale)}
          </h2>
          {content?.subtitle && (
            <p className="text-sm text-slate-600 mt-1">
              {pickLocalized(content.subtitle, locale)}
            </p>
          )}
        </div>
        <Link
          href={localizeHref(locale, content?.viewAllHref || '/municipality/finance/budget')}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#02346D] hover:underline"
        >
          <span>{pickLocalized(content?.viewAllLabel, locale)}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {featuredDocs.map((doc: any) => (
          <div
            key={doc.id}
            className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-md bg-red-50 text-red-700 text-[11px] font-extrabold uppercase">
                  {(doc.media?.originalName?.split('.').pop() || 'PDF')} · {doc.fiscalYear}
                </span>
                <FileText className="w-5 h-5 text-[#02346D]" />
              </div>
              <div className="text-xs font-semibold text-[#0E57CC]">
                {pickLocalized(doc.category?.nameJson, locale)}
              </div>
              <h3 className="font-bold text-slate-900 text-sm leading-snug">
                {pickLocalized(doc.titleJson, locale)}
              </h3>
            </div>

            <a
              href={`/api/v1/documents/${doc.id}/download`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] hover:bg-[#02346D] hover:text-white text-xs font-bold transition"
            >
              <Download className="w-4 h-4" />
              <span>{tUi(locale, 'downloadPdf')}</span>
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
