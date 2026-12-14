'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import type { LocaleCode } from '@tataouine/shared';
import { LogOut, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { localizeHref } from '@/lib/i18n';

export default function CitizenDashboardPage() {
  const { locale: rawLocale } = useParams<{ locale: string }>();
  const locale = (rawLocale || 'fr') as LocaleCode;
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);

  useEffect(() => {
    const token = localStorage.getItem('tat_token') || undefined;
    Promise.all([
      apiFetch<{ user: any }>('/auth/me', { token }),
      apiFetch<{ items: any[] }>('/requests/mine', { token }),
    ])
      .then(([uRes, rRes]) => {
        setUser(uRes.user);
        setRequests(rRes.items || []);
      })
      .catch(() => router.push(`/${locale}/citizen/login`));
  }, [locale, router]);

  const handleLogout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' });
    localStorage.removeItem('tat_token');
    localStorage.removeItem('tat_user');
    router.push(`/${locale}`);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Espace Citoyen — {user?.fullName || '...'}</h1>
          <p className="text-xs text-blue-100">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Déconnexion</span>
        </button>
      </div>

      <div className="bg-gradient-to-br from-[#02346D] to-[#0E57CC] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-xl bg-white/15 text-[#FFCE20] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-extrabold text-lg">
              {locale === 'ar'
                ? 'فضاء المرأة المنتجة'
                : locale === 'en'
                  ? 'Women Entrepreneurs Space'
                  : 'Espace Femmes Entrepreneures'}
            </h2>
            <p className="text-xs text-blue-100 mt-1 max-w-xl leading-relaxed">
              {locale === 'ar'
                ? 'أنشئي صفحتك، أضيفي منتجاتك وصورك، وأرسليها للتحقق البلدي قبل النشر في الدليل.'
                : locale === 'en'
                  ? 'Create your page, add your products and photos, then submit it for municipal validation before publication.'
                  : 'Créez votre page, ajoutez vos produits et photos, puis soumettez-la à la validation municipale avant publication.'}
            </p>
          </div>
        </div>
        <Link
          href={localizeHref(locale, '/citizen/femmes')}
          className="px-4 py-2.5 rounded-xl bg-[#FFCE20] text-[#02346D] text-xs font-extrabold hover:bg-[#ffd84d] transition"
        >
          {locale === 'ar' ? 'إدارة صفحتي' : locale === 'en' ? 'Manage my page' : 'Gérer ma page'}
        </Link>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg text-[#02346D]">Mes demandes et signalements ({requests.length})</h2>
          <Link
            href={localizeHref(locale, '/services/complaints')}
            className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-bold"
          >
            + Nouvelle plainte
          </Link>
        </div>

        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="p-4 rounded-xl bg-[#EBF1FC] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-500">{r.trackingNumber} · {r.type}</div>
                <div className="font-bold text-[#02346D]">{r.subject}</div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FFCE20] text-[#02346D] text-xs font-extrabold">
                {r.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
