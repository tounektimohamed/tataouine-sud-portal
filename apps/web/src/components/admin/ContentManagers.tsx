'use client';

import { useEffect, useState } from 'react';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Calendar, Image as ImageIcon, Languages, Menu as MenuIcon, Newspaper, Plus, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { MediaPickerModal } from './wysiwyg/MediaPickerModal';

export function NewsAgendaManager({
  locale,
  token,
  onStatusMessage,
}: {
  locale: LocaleCode;
  token: string;
  onStatusMessage: (msg: string) => void;
}) {
  const [news, setNews] = useState<any[]>([]);
  const [agenda, setAgenda] = useState<any[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [newsForm, setNewsForm] = useState({
    slug: '',
    category: 'COMMUNE',
    titleFr: '',
    titleAr: '',
    titleEn: '',
    excerptFr: '',
    excerptAr: '',
    excerptEn: '',
    bodyFr: '',
    bodyAr: '',
    bodyEn: '',
    coverMediaUrl: '',
    status: 'PUBLISHED',
  });

  const [agendaForm, setAgendaForm] = useState({
    slug: '',
    titleFr: '',
    titleAr: '',
    titleEn: '',
    descFr: '',
    descAr: '',
    descEn: '',
    locationFr: 'Tataouine Sud',
    locationAr: 'تطاوين الجنوبية',
    locationEn: 'Tataouine South',
    startDate: '2026-12-24T09:00',
    priceLabel: '',
    category: 'COMMUNE',
    status: 'PUBLISHED',
  });

  const loadData = async () => {
    const [nRes, aRes] = await Promise.all([
      apiFetch<{ items: any[] }>('/news?limit=50', { token }),
      apiFetch<{ items: any[] }>('/agenda', { token }),
    ]);
    setNews(nRes.items || []);
    setAgenda(aRes.items || []);
  };

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = newsForm.slug.trim() || `news-${Date.now()}`;
    await apiFetch('/news', {
      method: 'POST',
      token,
      body: JSON.stringify({
        slug,
        category: newsForm.category,
        titleJson: {
          fr: newsForm.titleFr || newsForm.titleAr,
          ar: newsForm.titleAr || newsForm.titleFr,
          en: newsForm.titleEn || newsForm.titleFr || newsForm.titleAr,
        },
        excerptJson: {
          fr: newsForm.excerptFr || newsForm.titleFr,
          ar: newsForm.excerptAr || newsForm.titleAr || newsForm.excerptFr,
          en: newsForm.excerptEn || newsForm.titleEn || newsForm.excerptFr,
        },
        bodyJson: {
          fr: newsForm.bodyFr || newsForm.excerptFr || newsForm.titleFr,
          ar: newsForm.bodyAr || newsForm.excerptAr || newsForm.titleAr,
          en: newsForm.bodyEn || newsForm.excerptEn || newsForm.titleEn,
        },
        status: newsForm.status,
      }),
    });
    onStatusMessage('Actualité enregistrée et publiée sur le portail.');
    setNewsForm({
      slug: '',
      category: 'COMMUNE',
      titleFr: '',
      titleAr: '',
      titleEn: '',
      excerptFr: '',
      excerptAr: '',
      excerptEn: '',
      bodyFr: '',
      bodyAr: '',
      bodyEn: '',
      coverMediaUrl: '',
      status: 'PUBLISHED',
    });
    loadData();
  };

  const handleCreateAgenda = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = agendaForm.slug.trim() || `event-${Date.now()}`;
    await apiFetch('/agenda', {
      method: 'POST',
      token,
      body: JSON.stringify({
        slug,
        titleJson: {
          fr: agendaForm.titleFr || agendaForm.titleAr,
          ar: agendaForm.titleAr || agendaForm.titleFr,
          en: agendaForm.titleEn || agendaForm.titleFr,
        },
        descJson: {
          fr: agendaForm.descFr || agendaForm.titleFr,
          ar: agendaForm.descAr || agendaForm.titleAr,
          en: agendaForm.descEn || agendaForm.titleEn,
        },
        locationJson: {
          fr: agendaForm.locationFr,
          ar: agendaForm.locationAr,
          en: agendaForm.locationEn,
        },
        startDate: new Date(agendaForm.startDate).toISOString(),
        priceLabel: agendaForm.priceLabel || undefined,
        category: agendaForm.category,
        status: agendaForm.status,
      }),
    });
    onStatusMessage('Événement ajouté à l’Agenda Communal.');
    loadData();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Actualités */}
      <div className="space-y-4">
        <form onSubmit={handleCreateNews} className="bg-white rounded-2xl p-6 border border-slate-200 space-y-3 text-xs">
          <h2 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
            <Newspaper className="w-4 h-4" /> Publier une Actualité
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Slug (optionnel)"
              value={newsForm.slug}
              onChange={(e) => setNewsForm({ ...newsForm, slug: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 font-mono"
            />
            <select
              value={newsForm.category}
              onChange={(e) => setNewsForm({ ...newsForm, category: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200"
            >
              <option value="COMMUNE">COMMUNE</option>
              <option value="ENVIRONMENT">ENVIRONMENT</option>
              <option value="CULTURE">CULTURE</option>
              <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
            </select>
          </div>
          <input type="text" required placeholder="Titre FR *" value={newsForm.titleFr} onChange={(e) => setNewsForm({ ...newsForm, titleFr: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          <input type="text" dir="rtl" placeholder="العنوان AR" value={newsForm.titleAr} onChange={(e) => setNewsForm({ ...newsForm, titleAr: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          <input type="text" placeholder="Title EN" value={newsForm.titleEn} onChange={(e) => setNewsForm({ ...newsForm, titleEn: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          <textarea rows={2} placeholder="Résumé FR" value={newsForm.excerptFr} onChange={(e) => setNewsForm({ ...newsForm, excerptFr: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          <textarea rows={3} placeholder="Contenu détaillé FR" value={newsForm.bodyFr} onChange={(e) => setNewsForm({ ...newsForm, bodyFr: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="px-3 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" /> Image couverture
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#02346D] text-white font-bold inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Créer Actualité
            </button>
          </div>
        </form>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-2 max-h-80 overflow-y-auto">
          {news.map((n) => (
            <div key={n.id} className="p-3 rounded-xl bg-[#EBF1FC]/60 flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-[#02346D]">{pickLocalized(n.titleJson, locale)}</div>
                <div className="text-slate-500">{n.category} · {n.status}</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/news/${n.id}`, { method: 'DELETE', token });
                  loadData();
                }}
                className="p-1.5 rounded-lg bg-red-50 text-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Agenda */}
      <div className="space-y-4">
        <form onSubmit={handleCreateAgenda} className="bg-white rounded-2xl p-6 border border-slate-200 space-y-3 text-xs">
          <h2 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Ajouter un Événement Agenda
          </h2>
          <input type="text" required placeholder="Titre FR *" value={agendaForm.titleFr} onChange={(e) => setAgendaForm({ ...agendaForm, titleFr: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          <input type="text" dir="rtl" placeholder="العنوان AR" value={agendaForm.titleAr} onChange={(e) => setAgendaForm({ ...agendaForm, titleAr: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          <input type="text" placeholder="Title EN" value={agendaForm.titleEn} onChange={(e) => setAgendaForm({ ...agendaForm, titleEn: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
          <div className="grid grid-cols-2 gap-2">
            <input type="datetime-local" value={agendaForm.startDate} onChange={(e) => setAgendaForm({ ...agendaForm, startDate: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
            <input type="text" placeholder="Tarif (ex: Gratuit)" value={agendaForm.priceLabel} onChange={(e) => setAgendaForm({ ...agendaForm, priceLabel: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#02346D] text-white font-bold inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Créer Événement
          </button>
        </form>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-2 max-h-80 overflow-y-auto">
          {agenda.map((ev) => (
            <div key={ev.id} className="p-3 rounded-xl bg-[#EBF1FC]/60 flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-[#02346D]">{pickLocalized(ev.titleJson, locale)}</div>
                <div className="text-slate-500">{new Date(ev.startDate).toLocaleDateString()} · {ev.status}</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/agenda/${ev.id}`, { method: 'DELETE', token });
                  loadData();
                }}
                className="p-1.5 rounded-lg bg-red-50 text-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        token={token}
        onClose={() => setPickerOpen(false)}
        onSelect={(url) => setNewsForm((f) => ({ ...f, coverMediaUrl: url }))}
      />
    </div>
  );
}

export function MenusAndTranslationsManager({
  token,
  onStatusMessage,
}: {
  token: string;
  onStatusMessage: (msg: string) => void;
}) {
  const [menus, setMenus] = useState<any[]>([]);
  const [translations, setTranslations] = useState<any[]>([]);

  const loadAll = async () => {
    const [mRes, tRes] = await Promise.all([
      apiFetch<{ flat: any[] }>('/menus?includeHidden=true', { token }),
      apiFetch<{ items: any[] }>('/translations', { token }),
    ]);
    setMenus(mRes.flat || []);
    setTranslations(tRes.items || []);
  };

  useEffect(() => {
    if (token) loadAll();
  }, [token]);

  const saveTranslation = async (item: any) => {
    await apiFetch(`/translations/${item.key}`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ group: item.group, valueJson: item.valueJson }),
    });
    onStatusMessage(`Traduction '${item.key}' sauvegardée et publiée.`);
  };

  const toggleMenuVisibility = async (m: any) => {
    await apiFetch(`/menus/${m.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isVisible: !m.isVisible }),
    });
    onStatusMessage(`Menu mis à jour.`);
    loadAll();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-3">
        <h2 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
          <MenuIcon className="w-4 h-4" /> Menus dynamiques ({menus.length})
        </h2>
        <div className="space-y-2 max-h-[520px] overflow-y-auto text-xs">
          {menus.map((m) => (
            <div key={m.id} className="p-3 rounded-xl bg-[#EBF1FC]/60 flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#02346D]">
                  [{m.location}] {m.labelJson?.fr} / {m.labelJson?.ar}
                </div>
                <div className="text-slate-500 font-mono">{m.href}</div>
              </div>
              <button
                type="button"
                onClick={() => toggleMenuVisibility(m)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  m.isVisible ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {m.isVisible ? 'Visible' : 'Masqué'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-3">
        <h2 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
          <Languages className="w-4 h-4" /> Traductions UI en Base ({translations.length})
        </h2>
        <div className="space-y-3 max-h-[520px] overflow-y-auto text-xs">
          {translations.map((tr, idx) => (
            <div key={tr.key} className="p-3 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#02346D]">{tr.key}</span>
                <button
                  type="button"
                  onClick={() => saveTranslation(tr)}
                  className="px-2.5 py-1 rounded-lg bg-[#02346D] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3 h-3" /> Enregistrer
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['fr', 'ar', 'en'] as const).map((loc) => (
                  <input
                    key={loc}
                    type="text"
                    dir={loc === 'ar' ? 'rtl' : 'ltr'}
                    value={tr.valueJson?.[loc] || ''}
                    onChange={(e) => {
                      const copy = [...translations];
                      copy[idx] = {
                        ...tr,
                        valueJson: { ...tr.valueJson, [loc]: e.target.value },
                      };
                      setTranslations(copy);
                    }}
                    className="px-2 py-1 rounded-lg border border-slate-200"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
