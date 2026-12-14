'use client';

import { useState } from 'react';
import { pickLocalized, type LocaleCode, type RequestTypeCode } from '@tataouine/shared';
import { CheckCircle2, Clock, FileSearch, Send } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { tUi } from '@/lib/i18n';

export function DossierTrackerView({
  locale,
  requestType,
  title,
  requiresCin = true,
}: {
  locale: LocaleCode;
  requestType: RequestTypeCode;
  title: { ar: string; fr: string; en: string };
  requiresCin?: boolean;
}) {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [cin, setCin] = useState('');
  const [dossier, setDossier] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Formulaire de dépôt rapide
  const [applicantName, setApplicantName] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitCin, setSubmitCin] = useState('');
  const [createdTracking, setCreatedTracking] = useState('');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setDossier(null);
    setLoading(true);
    try {
      const qs = new URLSearchParams({ trackingNumber: trackingNumber.trim() });
      if (cin.trim()) qs.set('cin', cin.trim());
      const res = await apiFetch<{ dossier: any }>(`/requests/track?${qs.toString()}`);
      setDossier(res.dossier);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCreatedTracking('');
    try {
      const res = await apiFetch<{ trackingNumber: string }>('/requests', {
        method: 'POST',
        body: JSON.stringify({
          type: requestType,
          applicantName,
          cin: submitCin || undefined,
          subject,
          description,
        }),
      });
      setCreatedTracking(res.trackingNumber);
      setTrackingNumber(res.trackingNumber);
      if (submitCin) setCin(submitCin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du dépôt');
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">{pickLocalized(title, locale)}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Suivi */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
          <h2 className="font-bold text-lg text-[#02346D] flex items-center gap-2">
            <FileSearch className="w-5 h-5" />
            <span>{tUi(locale, 'trackFile')}</span>
          </h2>

          <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {tUi(locale, 'trackingLabel')}
              </label>
              <input
                type="text"
                required
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            {requiresCin && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {tUi(locale, 'cinLabel')}
                </label>
                <input
                  type="text"
                  value={cin}
                  onChange={(e) => setCin(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 rounded-xl bg-[#02346D] text-white text-sm font-bold hover:bg-[#012550] transition cursor-pointer"
              >
                {loading ? tUi(locale, 'loading') : tUi(locale, 'checkStatus')}
              </button>
            </div>
          </form>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}

          {dossier && (
            <div className="border-t border-slate-100 pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EBF1FC] p-4 rounded-xl">
                <div>
                  <div className="text-xs text-slate-500">N° {dossier.trackingNumber}</div>
                  <div className="font-bold text-[#02346D]">{dossier.subject}</div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FFCE20] text-[#02346D] text-xs font-extrabold">
                  {dossier.status}
                </span>
              </div>

              <div className="space-y-3">
                {(dossier.steps || []).map((step: any) => (
                  <div key={step.id} className="flex items-start gap-3 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-800">{step.toStatus}</div>
                      <div className="text-xs text-slate-600">
                        {pickLocalized(step.publicNoteJson, locale)}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {new Date(step.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Nouveau dépôt */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
          <h2 className="font-bold text-lg text-[#02346D]">
            {locale === 'ar' ? 'إيداع مطلب جديد' : locale === 'en' ? 'New Application' : 'Déposer une nouvelle demande'}
          </h2>
          <form onSubmit={handleSubmitNew} className="space-y-3">
            <input
              type="text"
              required
              placeholder={locale === 'ar' ? 'الاسم الكامل' : 'Nom complet'}
              value={applicantName}
              onChange={(e) => setApplicantName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            {requiresCin && (
              <input
                type="text"
                required
                pattern="\d{8}"
                placeholder={tUi(locale, 'cinLabel')}
                value={submitCin}
                onChange={(e) => setSubmitCin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            )}
            <input
              type="text"
              required
              placeholder={locale === 'ar' ? 'الموضوع' : 'Objet de la demande'}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder={locale === 'ar' ? 'تفاصيل الطلب...' : 'Description détaillée...'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#02346D] text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#012550] cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{tUi(locale, 'submit')}</span>
            </button>
          </form>

          {createdTracking && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              Dossier enregistré ! Numéro de suivi : <span className="underline">{createdTracking}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
