'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Mail, MapPin, Phone, Printer, Send, Clock } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { extractPhones, isPlaceholderValue, pendingLabel, telHref } from '@/lib/ter';

export default function ContactPage() {
  const { locale: rawLocale } = useParams<{ locale: string }>();
  const locale = (rawLocale || 'fr') as LocaleCode;

  const [contactInfo, setContactInfo] = useState<any>({});
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sentTracking, setSentTracking] = useState('');

  useEffect(() => {
    apiFetch<{ settings: Record<string, any> }>('/settings')
      .then((res) => setContactInfo(res.settings?.contact || {}))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ trackingNumber: string }>('/requests', {
      method: 'POST',
      body: JSON.stringify({
        type: 'CONTACT_INQUIRY',
        applicantName: name,
        applicantEmail: email,
        subject,
        description: message,
      }),
    });
    setSentTracking(res.trackingNumber);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  const address = pickLocalized(contactInfo.address, locale);
  const phone = String(contactInfo.phone || '').trim();
  const phones = extractPhones(phone);
  const phonePending = isPlaceholderValue(phone);
  const fax = String(contactInfo.fax || '').trim();
  const contactEmail = String(contactInfo.email || '').trim();
  const emailPending = isPlaceholderValue(contactEmail);
  const workingHours = pickLocalized(contactInfo.workingHours, locale);
  const pending = pendingLabel(locale);
  const hasCoordinates = Boolean(address || phone || fax || contactEmail || workingHours);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {locale === 'ar' ? 'اتصل بنا' : locale === 'en' ? 'Contact Us' : 'Contactez-nous'}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
          <h2 className="font-bold text-lg text-[#02346D]">
            {locale === 'ar' ? 'البيانات الرسمية' : 'Coordonnées officielles'}
          </h2>
          {hasCoordinates ? (
            <div className="space-y-3 text-sm text-slate-700">
              {address && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-5 h-5 text-[#02346D] shrink-0" />
                  <span>{address}</span>
                </div>
              )}
              {phone && (
                <div className="flex items-start gap-2.5">
                  <Phone className="w-5 h-5 text-[#02346D] shrink-0 mt-0.5" />
                  {phonePending ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                      {pending}
                    </span>
                  ) : (
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1" dir="ltr">
                      {phones.map((number) => (
                        <a key={number} href={telHref(number) || undefined} className="hover:underline">
                          {number}
                        </a>
                      ))}
                    </span>
                  )}
                </div>
              )}
              {fax && (
                <div className="flex items-center gap-2.5">
                  <Printer className="w-5 h-5 text-[#02346D] shrink-0" />
                  <span dir="ltr">{fax}</span>
                </div>
              )}
              {contactEmail && (
                <div className="flex items-start gap-2.5">
                  <Mail className="w-5 h-5 text-[#02346D] shrink-0 mt-0.5" />
                  {emailPending ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                      {pending}
                    </span>
                  ) : (
                    <a href={`mailto:${contactEmail}`} className="hover:underline break-all">
                      {contactEmail}
                    </a>
                  )}
                </div>
              )}
              {workingHours && (
                <div className="flex items-start gap-2.5">
                  <Clock className="w-5 h-5 text-[#02346D] shrink-0" />
                  <span>{workingHours}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {locale === 'ar'
                ? 'يمكنكم استعمال استمارة الاتصال أدناه.'
                : locale === 'en'
                ? 'Please use the contact form below.'
                : 'Vous pouvez utiliser le formulaire de contact ci-dessous.'}
            </p>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder={locale === 'ar' ? 'الاسم الكامل' : 'Nom complet *'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <input
            type="text"
            required
            placeholder={locale === 'ar' ? 'الموضوع' : 'Sujet *'}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <textarea
            required
            rows={4}
            placeholder={locale === 'ar' ? 'الرسالة...' : 'Votre message *'}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          {sentTracking && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">
              Message transmis ! Référence : {sentTracking}
            </div>
          )}
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#02346D] text-white font-bold text-sm inline-flex items-center gap-2 hover:bg-[#012550] cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{locale === 'ar' ? 'إرسال' : 'Envoyer le message'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
