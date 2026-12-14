'use client';

import { useEffect, useState } from 'react';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Download, FileText, Search, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { tUi } from '@/lib/i18n';

export function DocumentsLibraryView({
  locale,
  categoryCode,
  title,
}: {
  locale: LocaleCode;
  categoryCode?: string;
  title: { ar: string; fr: string; en: string };
}) {
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [fiscalYear, setFiscalYear] = useState('');

  const loadDocs = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (categoryCode) qs.set('categoryCode', categoryCode);
      if (fiscalYear) qs.set('fiscalYear', fiscalYear);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiFetch<{ items: any[] }>(`/documents?${qs.toString()}`);
      setDocs(res.items || []);
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, [categoryCode, fiscalYear]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">{pickLocalized(title, locale)}</h1>
        <p className="text-xs sm:text-sm text-blue-100 mt-1">
          {locale === 'ar'
            ? 'أرشيف الوثائق الرسمية القابلة للتحميل بصيغة PDF'
            : locale === 'en'
            ? 'Official municipal PDF documents archive'
            : 'Archives documentaires officielles téléchargeables au format PDF'}
        </p>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 bg-[#EBF1FC] rounded-xl px-3.5 py-2">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadDocs()}
            placeholder={tUi(locale, 'searchDocs')}
            className="bg-transparent w-full text-sm focus:outline-none"
          />
        </div>

        <select
          value={fiscalYear}
          onChange={(e) => setFiscalYear(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white font-medium"
        >
          <option value="">{tUi(locale, 'allYears')}</option>
          {[2026, 2025, 2024, 2023, 2022].map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={loadDocs}
          className="px-5 py-2 rounded-xl bg-[#02346D] text-white text-sm font-bold hover:bg-[#012550] transition cursor-pointer"
        >
          {locale === 'ar' ? 'تصفية' : locale === 'en' ? 'Filter' : 'Filtrer'}
        </button>
      </div>

      {/* Liste */}
      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500">
          {tUi(locale, 'loading')}
        </div>
      ) : docs.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500">
          {tUi(locale, 'noResults')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-red-50 text-red-700 text-xs font-extrabold uppercase">
                    {(doc.media?.originalName?.split('.').pop() || doc.referenceCode || 'PDF')} · {doc.fiscalYear}
                  </span>
                  {doc.aiExtracted && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E4EBF9] text-[#02346D] text-[11px] font-bold">
                      <Sparkles className="w-3 h-3" /> IA Résumé
                    </span>
                  )}
                </div>
                <h2 className="font-bold text-[#02346D] text-base">
                  {pickLocalized(doc.titleJson, locale)}
                </h2>
                {doc.summaryJson && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {pickLocalized(doc.summaryJson, locale)}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                <span>
                  {doc.media?.sizeBytes ? `${Math.max(1, Math.round(doc.media.sizeBytes / 1024))} Ko` : 'PDF'} ·{' '}
                  {doc.downloadCount} {locale === 'ar' ? 'تحميل' : 'téléchargements'}
                </span>
                <a
                  href={`/api/v1/documents/${doc.id}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#02346D] text-white font-bold hover:bg-[#012550] transition"
                >
                  <Download className="w-4 h-4" />
                  <span>{tUi(locale, 'downloadPdf')}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
