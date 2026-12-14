'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type { LocaleCode } from '@tataouine/shared';
import { UserPlus } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { tUi } from '@/lib/i18n';

export default function CitizenRegisterPage() {
  const { locale: rawLocale } = useParams<{ locale: string }>();
  const locale = (rawLocale || 'fr') as LocaleCode;
  const router = useRouter();

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    cin: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch<{ user: any; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          cin: form.cin || undefined,
          phone: form.phone || undefined,
          preferredLocale: locale,
        }),
      });
      localStorage.setItem('tat_user', JSON.stringify(res.user));
      localStorage.setItem('tat_token', res.token);
      router.push(`/${locale}/citizen/dashboard`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inscription');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#02346D] text-[#FFCE20] mx-auto flex items-center justify-center">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#02346D]">{tUi(locale, 'register')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Nom complet"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Nom d'utilisateur (ex: ahmed_tat)"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="text"
            pattern="\d{8}"
            placeholder="N° CIN (8 chiffres, optionnel)"
            value={form.cin}
            onChange={(e) => setForm({ ...form, cin: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Mot de passe (8+ caractères)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold">{error}</div>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#02346D] text-white font-bold text-sm hover:bg-[#012550] cursor-pointer"
          >
            {tUi(locale, 'register')}
          </button>
        </form>
      </div>
    </div>
  );
}
