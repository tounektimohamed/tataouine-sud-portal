'use client';

import { useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setMsg(res.message);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-4">
        <h1 className="text-xl font-extrabold text-[#02346D]">Récupération de mot de passe</h1>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            required
            placeholder="Votre adresse email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#02346D] text-white font-bold text-sm cursor-pointer">
            Envoyer le lien
          </button>
        </form>
        {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold">{msg}</div>}
      </div>
    </div>
  );
}
