'use client';

import { useState } from 'react';
import type { LocaleCode } from '@tataouine/shared';
import { AlertCircle, MapPin, Send } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { tUi } from '@/lib/i18n';

export function ComplaintFormView({ locale }: { locale: LocaleCode }) {
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState(32.9297);
  const [longitude, setLongitude] = useState(10.4518);
  const [tracking, setTracking] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setTracking('');
    try {
      const res = await apiFetch<{ trackingNumber: string }>('/requests', {
        method: 'POST',
        body: JSON.stringify({
          type: 'COMPLAINT',
          applicantName,
          applicantPhone: applicantPhone || undefined,
          applicantEmail: applicantEmail || undefined,
          subject,
          address: address || undefined,
          description,
          latitude: Number(latitude),
          longitude: Number(longitude),
        }),
      });
      setTracking(res.trackingNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du dépôt');
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {locale === 'ar'
            ? 'تقديم ومتابعة شكوى مواطن'
            : locale === 'en'
            ? 'Submit & Track a Citizen Complaint'
            : 'Déposer une plainte / Signalement citoyen'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        <input
          type="text"
          required
          placeholder={locale === 'ar' ? 'الاسم الكامل' : 'Nom complet *'}
          value={applicantName}
          onChange={(e) => setApplicantName(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
        />
        <input
          type="text"
          placeholder={locale === 'ar' ? 'رقم الهاتف' : 'Téléphone'}
          value={applicantPhone}
          onChange={(e) => setApplicantPhone(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
        />
        <input
          type="email"
          placeholder={locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}
          value={applicantEmail}
          onChange={(e) => setApplicantEmail(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
        />
        <input
          type="text"
          placeholder={locale === 'ar' ? 'العنوان / الحي' : 'Adresse / Quartier'}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
        />
        <input
          type="text"
          required
          placeholder={locale === 'ar' ? 'موضوع الشكوى' : 'Objet du signalement *'}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="md:col-span-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
        />
        <textarea
          required
          rows={4}
          placeholder={locale === 'ar' ? 'وصف الإشكال...' : 'Description détaillée de l’incident *'}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="md:col-span-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
        />

        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#EBF1FC] p-4 rounded-xl">
          <div>
            <label className="text-xs font-bold text-[#02346D] flex items-center gap-1 mb-1">
              <MapPin className="w-3.5 h-3.5" /> Latitude (GPS)
            </label>
            <input
              type="number"
              step="0.0001"
              value={latitude}
              onChange={(e) => setLatitude(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#02346D] flex items-center gap-1 mb-1">
              <MapPin className="w-3.5 h-3.5" /> Longitude (GPS)
            </label>
            <input
              type="number"
              step="0.0001"
              value={longitude}
              onChange={(e) => setLongitude(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm"
            />
          </div>
        </div>

        {error && (
          <div className="md:col-span-2 p-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {tracking && (
          <div className="md:col-span-2 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
            Plainte enregistrée ! Numéro de suivi : <span className="underline">{tracking}</span>
          </div>
        )}

        <div className="md:col-span-2">
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-[#02346D] text-white font-bold text-sm inline-flex items-center gap-2 hover:bg-[#012550] cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{tUi(locale, 'submit')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
