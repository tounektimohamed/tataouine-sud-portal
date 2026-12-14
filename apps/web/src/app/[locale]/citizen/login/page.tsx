'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import type { LocaleCode } from '@tataouine/shared';
import { LogIn } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { localizeHref, tUi } from '@/lib/i18n';

export default function CitizenLoginPage() {
  const { locale: rawLocale } = useParams<{ locale: string }>();
  const locale = (rawLocale || 'fr') as LocaleCode;
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch<{ user: any; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      localStorage.setItem('tat_user', JSON.stringify(res.user));
      localStorage.setItem('tat_token', res.token);
      if (['SUPER_ADMIN', 'MUNICIPAL_EDITOR', 'TECHNICAL_AGENT'].includes(res.user.role)) {
        router.push(`/${locale}/admin`);
      } else {
        router.push(`/${locale}/citizen/dashboard`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#02346D] text-[#FFCE20] mx-auto flex items-center justify-center">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#02346D]">{tUi(locale, 'citizenSpace')}</h1>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="text"
            required
            placeholder={locale === 'ar' ? 'اسم المستخدم أو البريد' : "Identifiant ou email"}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="password"
            required
            placeholder={locale === 'ar' ? 'كلمة المرور' : 'Mot de passe'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold">{error}</div>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#02346D] text-white font-bold text-sm hover:bg-[#012550] cursor-pointer"
          >
            {tUi(locale, 'login')}
          </button>
        </form>

        <div className="text-xs text-center space-y-2 pt-4 border-t border-slate-100">
          <div className="flex justify-between">
            <Link href={localizeHref(locale, '/citizen/forgot-password')} className="text-[#0E57CC] hover:underline">
              {locale === 'ar' ? 'نسيت كلمة المرور؟' : 'Mot de passe oublié ?'}
            </Link>
            <Link href={localizeHref(locale, '/citizen/forgot-username')} className="text-[#0E57CC] hover:underline">
              {locale === 'ar' ? 'نسيت اسم المستخدم؟' : 'Identifiant oublié ?'}
            </Link>
          </div>
          <div>
            <Link href={localizeHref(locale, '/citizen/register')} className="font-bold text-[#02346D] hover:underline">
              {tUi(locale, 'register')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
