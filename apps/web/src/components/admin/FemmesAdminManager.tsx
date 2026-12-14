'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FEMME_PORTFOLIO_STATUSES,
  FEMME_PORTFOLIO_STATUS_LABELS,
  SIGNALEMENT_REASONS,
  SIGNALEMENT_STATUSES,
  pickLocalized,
  type FemmePortfolioStatusCode,
  type LocaleCode,
  type SignalementStatusCode,
} from '@tataouine/shared';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Flag,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  StarOff,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch, getApiBase } from '@/lib/api';
import {
  LocalizedFields,
  adminErrorMessage,
  emptyLocalized,
  hasLocalizedContent,
  localizedPayload,
  toLocalizedDraft,
  type LocalizedDraft,
} from './TerAdminFields';

type AdminTab = 'queue' | 'reports' | 'categories' | 'rubrics';

const REPORT_REASON_LABELS: Record<string, string> = {
  INCORRECT_INFORMATION: 'Information incorrecte',
  INAPPROPRIATE_CONTENT: 'Contenu inapproprié',
  CONTACT_ABUSE: 'Usage abusif des coordonnées',
  OTHER: 'Autre motif',
};

const REPORT_STATUS_LABELS: Record<string, string> = {
  NEW: 'Nouveau',
  REVIEWED: 'Traité',
  DISMISSED: 'Rejeté',
};

const RUBRIC_KEYS = [
  { key: 'femmesSpace.intro', label: 'Texte de présentation' },
  { key: 'femmesSpace.terms', label: "Conditions d'utilisation" },
  { key: 'femmesSpace.charter', label: 'Charte de l’espace' },
  { key: 'femmesSpace.consentText', label: 'Texte de consentement explicite' },
];

function localeLabel(status: string, locale: LocaleCode): string {
  return (
    FEMME_PORTFOLIO_STATUS_LABELS[status as FemmePortfolioStatusCode]?.[locale] ?? status
  );
}

function statusTone(status: string): string {
  switch (status) {
    case 'SUBMITTED':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    case 'VALIDATED':
      return 'bg-sky-100 text-sky-900 border-sky-200';
    case 'PUBLISHED':
      return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    case 'REJECTED':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'SUSPENDED':
      return 'bg-slate-200 text-slate-800 border-slate-300';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

function formatDate(value: unknown): string {
  if (!value) return '—';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function FemmesAdminManager({
  locale,
  token,
  onStatusMessage,
}: {
  locale: LocaleCode;
  token: string;
  onStatusMessage?: (message: string) => void;
}) {
  const [tab, setTab] = useState<AdminTab>('queue');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [stats, setStats] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [moderationReason, setModerationReason] = useState('');

  const [reports, setReports] = useState<any[]>([]);
  const [reportFilter, setReportFilter] = useState('all');
  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});

  const [categories, setCategories] = useState<any[]>([]);
  const [categoryForm, setCategoryForm] = useState<{
    id?: string;
    code: string;
    nameJson: LocalizedDraft;
    descriptionJson: LocalizedDraft;
    icon: string;
    sortOrder: number;
    isActive: boolean;
  } | null>(null);

  const [rubrics, setRubrics] = useState<Record<string, LocalizedDraft>>({});

  const notify = (value: string) => {
    setMessage(value);
    setError('');
    onStatusMessage?.(value);
    window.setTimeout(() => setMessage(''), 6000);
  };

  const fail = (value: unknown) => {
    setError(adminErrorMessage(value));
    setMessage('');
  };

  const loadStats = async () => {
    const res = await apiFetch<{ stats: any } & any>('/femmes/admin/stats', { token });
    setStats(res);
  };

  const loadQueue = async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (search.trim()) params.set('q', search.trim());
    const res = await apiFetch<{ items: any[] }>(
      `/femmes/admin/portfolios${params.toString() ? `?${params.toString()}` : ''}`,
      { token }
    );
    setItems(res.items || []);
  };

  const loadReports = async () => {
    const params = new URLSearchParams();
    if (reportFilter !== 'all') params.set('status', reportFilter);
    const res = await apiFetch<{ items: any[] }>(
      `/femmes/admin/signalements${params.toString() ? `?${params.toString()}` : ''}`,
      { token }
    );
    setReports(res.items || []);
  };

  const loadCategories = async () => {
    const res = await apiFetch<{ items: any[] }>('/femmes/admin/categories', { token });
    setCategories(res.items || []);
  };

  const loadRubrics = async () => {
    const res = await apiFetch<{ settings: Record<string, any> }>('/settings', { token });
    const next: Record<string, LocalizedDraft> = {};
    for (const entry of RUBRIC_KEYS) {
      next[entry.key] = toLocalizedDraft(res.settings?.[entry.key]);
    }
    setRubrics(next);
  };

  useEffect(() => {
    if (!token) return;
    Promise.all([loadStats(), loadQueue(), loadReports(), loadCategories(), loadRubrics()]).catch(
      (err) => fail(err)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!token) return;
    loadQueue().catch((err) => fail(err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  useEffect(() => {
    if (!token) return;
    loadReports().catch((err) => fail(err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportFilter]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    setModerationReason('');
    try {
      const res = await apiFetch<{ portfolio: any }>(`/femmes/admin/portfolios/${id}`, { token });
      setSelected(res.portfolio);
    } catch (err) {
      fail(err);
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshAll = async () => {
    try {
      await Promise.all([loadStats(), loadQueue(), loadReports(), loadCategories()]);
      if (selected) await openDetail(selected.id);
    } catch (err) {
      fail(err);
    }
  };

  const moderate = async (
    action: 'VALIDATE' | 'PUBLISH' | 'REJECT' | 'SUSPEND' | 'REPUBLISH' | 'FEATURE',
    extra?: { isFeatured?: boolean; reason?: string }
  ) => {
    if (!selected) return;
    if ((action === 'REJECT' || action === 'SUSPEND') && !(extra?.reason ?? moderationReason).trim()) {
      setError('Un motif est obligatoire pour cette action.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ portfolio: any }>(
        `/femmes/admin/portfolios/${selected.id}/moderate`,
        {
          method: 'PATCH',
          token,
          body: JSON.stringify({
            action,
            ...(extra?.reason ?? moderationReason
              ? { reason: (extra?.reason ?? moderationReason).trim() }
              : {}),
            ...(extra?.isFeatured !== undefined ? { isFeatured: extra.isFeatured } : {}),
          }),
        }
      );
      setSelected(res.portfolio);
      setModerationReason('');
      await Promise.all([loadStats(), loadQueue()]);
      notify(
        action === 'VALIDATE'
          ? 'Page validée. Elle peut être publiée.'
          : action === 'PUBLISH'
            ? 'Page publiée dans l’annuaire public.'
            : action === 'REJECT'
              ? 'Page refusée avec motif. La porteuse peut la corriger.'
              : action === 'SUSPEND'
                ? 'Page suspendue. Elle n’est plus visible publiquement.'
                : action === 'REPUBLISH'
                  ? 'Page republiée.'
                  : extra?.isFeatured
                    ? 'Page mise en avant.'
                    : 'Mise en avant retirée.'
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const removePortfolio = async () => {
    if (!selected) return;
    if (
      !window.confirm(
        `Supprimer définitivement « ${selected.publicName} » ? Photos, produits et consentements seront supprimés.`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/femmes/admin/portfolios/${selected.id}`, { method: 'DELETE', token });
      setSelected(null);
      await Promise.all([loadStats(), loadQueue()]);
      notify('Portfolio supprimé définitivement.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const cleanupDemo = async () => {
    if (!window.confirm('Supprimer tous les portfolios marqués DÉMO ? Cette action est irréversible.')) {
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ deleted: number }>('/femmes/admin/demo/cleanup', {
        method: 'POST',
        token,
      });
      setSelected(null);
      await Promise.all([loadStats(), loadQueue()]);
      notify(`${res.deleted} portfolio(s) de démonstration supprimé(s).`);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const updateReport = async (id: string, status: SignalementStatusCode) => {
    setBusy(true);
    try {
      await apiFetch(`/femmes/admin/signalements/${id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status, resolutionNote: reportNotes[id] || '' }),
      });
      await Promise.all([loadReports(), loadStats()]);
      notify('Signalement mis à jour.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const startCategoryCreate = () => {
    setCategoryForm({
      code: '',
      nameJson: emptyLocalized(),
      descriptionJson: emptyLocalized(),
      icon: '',
      sortOrder: categories.length,
      isActive: true,
    });
  };

  const startCategoryEdit = (category: any) => {
    setCategoryForm({
      id: category.id,
      code: category.code,
      nameJson: toLocalizedDraft(category.nameJson),
      descriptionJson: toLocalizedDraft(category.descriptionJson),
      icon: category.icon || '',
      sortOrder: category.sortOrder || 0,
      isActive: category.isActive !== false,
    });
  };

  const saveCategory = async () => {
    if (!categoryForm) return;
    if (!categoryForm.code.trim() || !hasLocalizedContent(categoryForm.nameJson)) {
      setError('Le code et au moins une langue du nom sont obligatoires.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        code: categoryForm.code.trim().toUpperCase(),
        nameJson: localizedPayload(categoryForm.nameJson),
        ...(hasLocalizedContent(categoryForm.descriptionJson)
          ? { descriptionJson: localizedPayload(categoryForm.descriptionJson) }
          : {}),
        icon: categoryForm.icon.trim(),
        sortOrder: Number(categoryForm.sortOrder) || 0,
        isActive: categoryForm.isActive,
      };
      if (categoryForm.id) {
        await apiFetch(`/femmes/admin/categories/${categoryForm.id}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        notify('Catégorie mise à jour.');
      } else {
        await apiFetch('/femmes/admin/categories', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        notify('Catégorie créée.');
      }
      setCategoryForm(null);
      await Promise.all([loadCategories(), loadStats()]);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const toggleCategory = async (category: any) => {
    setBusy(true);
    try {
      await apiFetch(`/femmes/admin/categories/${category.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ isActive: !category.isActive }),
      });
      await Promise.all([loadCategories(), loadStats()]);
      notify(category.isActive ? 'Catégorie désactivée.' : 'Catégorie activée.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const deleteCategory = async (category: any) => {
    if (!window.confirm(`Supprimer la catégorie « ${pickLocalized(category.nameJson, locale)} » ?`)) {
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/femmes/admin/categories/${category.id}`, { method: 'DELETE', token });
      await Promise.all([loadCategories(), loadStats()]);
      notify('Catégorie supprimée.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const saveRubrics = async () => {
    setBusy(true);
    try {
      for (const entry of RUBRIC_KEYS) {
        const value = rubrics[entry.key];
        if (!value) continue;
        await apiFetch(`/settings/${encodeURIComponent(entry.key)}`, {
          method: 'PUT',
          token,
          body: JSON.stringify({ valueJson: localizedPayload(value) }),
        });
      }
      notify('Textes de référence enregistrés (AR/FR/EN).');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    setBusy(true);
    try {
      const response = await fetch(`${getApiBase()}/femmes/admin/export`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (!response.ok) {
        let messageText = `Erreur HTTP ${response.status}`;
        try {
          const body = await response.json();
          messageText = body.error || messageText;
        } catch {
          // ignore
        }
        throw new Error(messageText);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `portfolios-femmes-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify('Export CSV généré.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const statusCounts = useMemo(() => {
    const source = (stats?.byStatus || {}) as Record<string, number>;
    return FEMME_PORTFOLIO_STATUSES.reduce<Record<string, number>>((acc, status) => {
      acc[status] = Number(source[status] || 0);
      return acc;
    }, {});
  }, [stats]);

  const statCards = [
    { label: 'Portfolios', value: stats?.total ?? '—', icon: Store, tone: 'bg-[#EBF1FC] text-[#02346D]' },
    {
      label: 'En attente de validation',
      value: statusCounts.SUBMITTED ?? 0,
      icon: ShieldCheck,
      tone: 'bg-amber-100 text-amber-900',
    },
    {
      label: 'Publiés',
      value: statusCounts.PUBLISHED ?? 0,
      icon: BadgeCheck,
      tone: 'bg-emerald-100 text-emerald-800',
    },
    { label: 'Vues cumulées', value: stats?.views ?? 0, icon: Eye, tone: 'bg-sky-100 text-sky-800' },
    {
      label: 'Signalements nouveaux',
      value: stats?.newReports ?? 0,
      icon: Flag,
      tone: 'bg-red-100 text-red-800',
    },
    { label: 'Données DÉMO', value: stats?.demos ?? 0, icon: AlertTriangle, tone: 'bg-amber-100 text-amber-900' },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-br from-[#02346D] to-[#0E57CC] text-white rounded-2xl p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FFCE20]" />
            Espace Femmes Entrepreneures — Modération
          </h2>
          <p className="text-xs text-blue-100 max-w-2xl leading-relaxed">
            Circuit obligatoire : brouillon → soumis → validation municipale → publié. Refus et
            suspension motivés, modifications sensibles revalidées, consentement explicite requis
            avant publication.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refreshAll}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            Rafraîchir
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFCE20] text-[#02346D] text-xs font-extrabold hover:bg-[#ffd84d] disabled:opacity-60 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-4 py-3 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-1.5">
              <span className={`inline-flex w-8 h-8 rounded-lg items-center justify-center ${card.tone}`}>
                <Icon className="w-4 h-4" />
              </span>
              <div className="text-xl font-extrabold text-[#02346D]">{card.value}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400 leading-tight">
                {card.label}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'queue', label: 'File de modération', icon: ShieldCheck },
          { key: 'reports', label: `Signalements${stats?.newReports ? ` (${stats.newReports})` : ''}`, icon: Flag },
          { key: 'categories', label: 'Catégories', icon: Store },
          { key: 'rubrics', label: 'Textes de référence', icon: FileText },
        ].map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.key}
              type="button"
              onClick={() => setTab(entry.key as AdminTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                tab === entry.key
                  ? 'bg-[#02346D] text-white'
                  : 'bg-white border border-slate-200 text-[#02346D] hover:bg-[#EBF1FC]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {entry.label}
            </button>
          );
        })}
      </div>

      {tab === 'queue' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') loadQueue().catch((err) => fail(err));
                }}
                placeholder="Rechercher un nom, une activité, une porteuse..."
                className="flex-1 min-w-[200px] h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold bg-white"
              >
                <option value="all">Tous les statuts</option>
                {FEMME_PORTFOLIO_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {localeLabel(status, locale)} ({statusCounts[status] ?? 0})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => loadQueue().catch((err) => fail(err))}
                className="h-10 px-3 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold cursor-pointer"
              >
                Filtrer
              </button>
            </div>

            {stats?.demos > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-amber-900 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {stats.demos} portfolio(s) clairement marqué(s) DÉMO. Suppression en un clic.
                </p>
                <button
                  type="button"
                  onClick={cleanupDemo}
                  disabled={busy}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-900 text-white text-[10px] font-extrabold disabled:opacity-60 cursor-pointer"
                >
                  Supprimer les DÉMO
                </button>
              </div>
            )}

            {items.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Aucun portfolio pour ces filtres.</p>
            ) : (
              <div className="space-y-2 max-h-[720px] overflow-y-auto pe-1">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openDetail(item.id)}
                    className={`w-full text-start rounded-xl border p-3 transition cursor-pointer ${
                      selected?.id === item.id
                        ? 'border-[#0E57CC] bg-[#F4F7FD]'
                        : 'border-slate-200 hover:border-[#0E57CC]/40 hover:bg-[#F8FAFE]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-extrabold text-[#02346D] line-clamp-1">
                            {item.publicName}
                          </span>
                          {item.isFeatured && (
                            <Star className="w-3 h-3 text-[#C2591A] fill-[#FFCE20]" />
                          )}
                          {item.isDemo && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-extrabold">
                              DÉMO
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                          {pickLocalized(item.activityNameJson, locale)}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 flex flex-wrap gap-2">
                          <span>{item.owner?.fullName || item.owner?.email}</span>
                          {item.category && <span>· {pickLocalized(item.category.nameJson, locale)}</span>}
                          {item.quartier && <span>· {pickLocalized(item.quartier.nameJson, locale)}</span>}
                        </div>
                      </div>
                      <div className="text-end shrink-0 space-y-1">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full border text-[9px] font-extrabold ${statusTone(
                            item.status
                          )}`}
                        >
                          {localeLabel(item.status, locale)}
                        </span>
                        <div className="text-[9px] text-slate-400">
                          {formatDate(item.submittedAt || item.updatedAt)}
                        </div>
                        {!item.consentActive && (
                          <div className="text-[9px] font-extrabold text-red-600">Sans consentement</div>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-4 xl:sticky xl:top-4">
            {detailLoading ? (
              <div className="py-16 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                Chargement...
              </div>
            ) : !selected ? (
              <div className="py-16 text-center space-y-2">
                <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-semibold">
                  Sélectionnez un portfolio pour l’examiner et le modérer.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#02346D]">{selected.publicName}</h3>
                    <p className="text-[11px] text-slate-500">{pickLocalized(selected.activityNameJson, locale)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                    aria-label="Fermer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${statusTone(
                      selected.status
                    )}`}
                  >
                    {localeLabel(selected.status, locale)}
                  </span>
                  {selected.isFeatured && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FFCE20] text-[#02346D] text-[10px] font-extrabold">
                      Mise en avant
                    </span>
                  )}
                  {selected.isDemo && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                      DÉMO
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      selected.consentActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {selected.consentActive ? 'Consentement actif' : 'Consentement absent'}
                  </span>
                </div>

                {selected.coverUrl && (
                  <img
                    src={selected.coverUrl}
                    alt=""
                    className="w-full h-36 object-cover rounded-xl border border-slate-200"
                  />
                )}

                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line line-clamp-6">
                  {pickLocalized(selected.bioJson, locale)}
                </p>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-[#F4F7FD] p-2.5">
                    <div className="text-slate-400 font-bold">Porteuse</div>
                    <div className="font-extrabold text-[#02346D] line-clamp-1">
                      {selected.owner?.fullName || selected.owner?.username || '—'}
                    </div>
                    <div className="text-slate-500 line-clamp-1">{selected.owner?.email}</div>
                  </div>
                  <div className="rounded-xl bg-[#F4F7FD] p-2.5">
                    <div className="text-slate-400 font-bold">Localisation</div>
                    <div className="font-extrabold text-[#02346D] flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {selected.quartier
                        ? pickLocalized(selected.quartier.nameJson, locale)
                        : 'Quartier non renseigné'}
                    </div>
                    <div className="text-slate-500 line-clamp-1">
                      {selected.zoneLabel && !selected.zoneLabel.includes('COMPL') ? selected.zoneLabel : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F4F7FD] p-2.5">
                    <div className="text-slate-400 font-bold">Médias / produits</div>
                    <div className="font-extrabold text-[#02346D] flex items-center gap-2">
                      <ImageIcon className="w-3 h-3" /> {selected.medias?.length || 0}
                      <Package className="w-3 h-3 ms-1" /> {selected.produits?.length || 0}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F4F7FD] p-2.5">
                    <div className="text-slate-400 font-bold">Vues / blocs</div>
                    <div className="font-extrabold text-[#02346D] flex items-center gap-2">
                      <Eye className="w-3 h-3" /> {selected.viewsCount || 0}
                      <FileText className="w-3 h-3 ms-1" /> {selected.blocs?.length || 0}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 space-y-0.5">
                  <div>
                    Soumis le : <strong>{formatDate(selected.submittedAt)}</strong> · Publié le :{' '}
                    <strong>{formatDate(selected.publishedAt)}</strong>
                  </div>
                  <div>
                    Contacts affichés :{' '}
                    {[
                      selected.showPhone ? 'téléphone' : null,
                      selected.showWhatsapp ? 'WhatsApp' : null,
                      selected.showEmail ? 'e-mail' : null,
                      selected.showSocial ? 'réseaux' : null,
                    ]
                      .filter(Boolean)
                      .join(', ') || 'aucun'}
                  </div>
                </div>

                {selected.moderationNote && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900 leading-relaxed">
                    <span className="font-extrabold block">Dernière note de modération</span>
                    {selected.moderationNote}
                  </div>
                )}

                {Array.isArray(selected.signalements) && selected.signalements.length > 0 && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-[11px] text-red-800">
                    {selected.signalements.length} signalement(s) —{' '}
                    {selected.signalements.filter((report: any) => report.status === 'NEW').length} nouveau(x)
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold text-slate-500">
                    Motif (obligatoire pour refus / suspension)
                  </label>
                  <textarea
                    value={moderationReason}
                    onChange={(event) => setModerationReason(event.target.value)}
                    rows={2}
                    maxLength={1000}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    placeholder="Expliquez la décision à la porteuse..."
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {selected.status === 'SUBMITTED' && (
                    <button
                      type="button"
                      onClick={() => moderate('VALIDATE')}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#148B5B] text-white text-xs font-extrabold disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Valider
                    </button>
                  )}
                  {selected.status === 'VALIDATED' && (
                    <button
                      type="button"
                      onClick={() => moderate('PUBLISH')}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold disabled:opacity-60 cursor-pointer"
                    >
                      <BadgeCheck className="w-4 h-4" />
                      Publier
                    </button>
                  )}
                  {['SUBMITTED', 'VALIDATED'].includes(selected.status) && (
                    <button
                      type="button"
                      onClick={() => moderate('REJECT')}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-extrabold disabled:opacity-60 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      Refuser
                    </button>
                  )}
                  {selected.status === 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={() => moderate('SUSPEND')}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-700 text-white text-xs font-extrabold disabled:opacity-60 cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      Suspendre
                    </button>
                  )}
                  {['SUSPENDED', 'REJECTED'].includes(selected.status) && (
                    <button
                      type="button"
                      onClick={() => moderate('REPUBLISH')}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0E57CC] text-white text-xs font-extrabold disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Republier
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => moderate('FEATURE', { isFeatured: !selected.isFeatured })}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFCE20] text-[#02346D] text-xs font-extrabold disabled:opacity-60 cursor-pointer"
                  >
                    {selected.isFeatured ? (
                      <StarOff className="w-4 h-4" />
                    ) : (
                      <Star className="w-4 h-4" />
                    )}
                    {selected.isFeatured ? 'Retirer la mise en avant' : 'Mettre en avant'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={`/${locale}/femmes/${selected.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0E57CC] hover:underline"
                  >
                    Voir la page publique
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </Link>
                  <button
                    type="button"
                    onClick={removePortfolio}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-red-600 hover:underline disabled:opacity-60 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Supprimer définitivement
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#02346D]">Signalements visiteurs</h3>
            <div className="flex gap-1.5">
              {['all', ...SIGNALEMENT_STATUSES].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setReportFilter(status)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                    reportFilter === status
                      ? 'bg-[#02346D] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {status === 'all' ? 'Tous' : REPORT_STATUS_LABELS[status] || status}
                </button>
              ))}
            </div>
          </div>

          {reports.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Aucun signalement.</p>
          ) : (
            <div className="space-y-2">
              {reports.map((report) => (
                <div key={report.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-[#02346D]">
                        {REPORT_REASON_LABELS[report.reason] || report.reason}
                        <span className="ms-2 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-extrabold">
                          {REPORT_STATUS_LABELS[report.status] || report.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Portfolio :{' '}
                        <Link
                          href={`/${locale}/femmes/${report.portfolio?.slug}`}
                          target="_blank"
                          className="font-bold text-[#0E57CC] hover:underline"
                        >
                          {report.portfolio?.publicName || report.portfolio?.slug}
                        </Link>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400">{formatDate(report.createdAt)}</div>
                  </div>
                  {report.details && (
                    <p className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-line">
                      {report.details}
                    </p>
                  )}
                  <div className="text-[10px] text-slate-400">
                    {report.reporterName || 'Anonyme'}
                    {report.reporterEmail ? ` · ${report.reporterEmail}` : ''}
                    {report.handledBy?.fullName ? ` · traité par ${report.handledBy.fullName}` : ''}
                  </div>
                  {report.status === 'NEW' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={reportNotes[report.id] || ''}
                        onChange={(event) =>
                          setReportNotes({ ...reportNotes, [report.id]: event.target.value })
                        }
                        placeholder="Note de traitement (optionnel)"
                        className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => updateReport(report.id, 'REVIEWED')}
                        disabled={busy}
                        className="px-2.5 py-1.5 rounded-lg bg-[#148B5B] text-white text-[10px] font-extrabold disabled:opacity-60 cursor-pointer"
                      >
                        Marquer traité
                      </button>
                      <button
                        type="button"
                        onClick={() => updateReport(report.id, 'DISMISSED')}
                        disabled={busy}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-[10px] font-extrabold disabled:opacity-60 cursor-pointer"
                      >
                        Rejeter
                      </button>
                    </div>
                  )}
                  {report.resolutionNote && (
                    <p className="text-[10px] text-slate-500 italic">{report.resolutionNote}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'categories' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#02346D]">Catégories d’activité</h3>
              <p className="text-[11px] text-slate-500">
                Libellés administrables AR/FR/EN. Les codes techniques restent stables pour les filtres publics.
              </p>
            </div>
            <button
              type="button"
              onClick={startCategoryCreate}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nouvelle catégorie
            </button>
          </div>

          {categoryForm && (
            <div className="rounded-2xl border border-[#0E57CC]/25 bg-[#F8FAFE] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold text-[#02346D]">
                  {categoryForm.id ? 'Modifier la catégorie' : 'Créer une catégorie'}
                </h4>
                <button
                  type="button"
                  onClick={() => setCategoryForm(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-extrabold text-slate-500">Code technique</span>
                  <input
                    value={categoryForm.code}
                    onChange={(event) =>
                      setCategoryForm({ ...categoryForm, code: event.target.value.toUpperCase() })
                    }
                    placeholder="ARTISANAT"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-extrabold text-slate-500">Icône (nom Lucide)</span>
                  <input
                    value={categoryForm.icon}
                    onChange={(event) => setCategoryForm({ ...categoryForm, icon: event.target.value })}
                    placeholder="Palette"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-extrabold text-slate-500">Ordre</span>
                  <input
                    type="number"
                    min={0}
                    value={categoryForm.sortOrder}
                    onChange={(event) =>
                      setCategoryForm({ ...categoryForm, sortOrder: Number(event.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </label>
              </div>
              <LocalizedFields
                label="Nom de la catégorie"
                value={categoryForm.nameJson}
                onChange={(value) => setCategoryForm({ ...categoryForm, nameJson: value })}
              />
              <LocalizedFields
                label="Description (optionnelle)"
                value={categoryForm.descriptionJson}
                onChange={(value) => setCategoryForm({ ...categoryForm, descriptionJson: value })}
                rows={2}
              />
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600">
                <input
                  type="checkbox"
                  checked={categoryForm.isActive}
                  onChange={(event) =>
                    setCategoryForm({ ...categoryForm, isActive: event.target.checked })
                  }
                  className="w-4 h-4"
                />
                Catégorie active (visible dans le formulaire et les filtres publics)
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryForm(null)}
                  className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={saveCategory}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Enregistrer
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {categories.map((category) => (
              <div
                key={category.id}
                className={`rounded-xl border p-3 flex items-start justify-between gap-2 ${
                  category.isActive ? 'border-slate-200' : 'border-slate-200 bg-slate-50 opacity-70'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#02346D]">
                    {pickLocalized(category.nameJson, locale) || category.code}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">{category.code}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {category.portfolioCount ?? 0} portfolio(s) ·{' '}
                    {category.isActive ? 'active' : 'désactivée'}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startCategoryEdit(category)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                    aria-label="Modifier"
                  >
                    <Pencil className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCategory(category)}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[9px] font-extrabold text-slate-600 cursor-pointer"
                  >
                    {category.isActive ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(category)}
                    className="p-1.5 rounded-lg hover:bg-red-50 cursor-pointer"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'rubrics' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#02346D]">Textes de référence modifiables</h3>
            <p className="text-[11px] text-slate-500">
              Ces textes sont affichés sur l’annuaire et le formulaire de la porteuse. Les langues
              non renseignées restent vides et ne sont pas publiées dans cette langue.
            </p>
          </div>
          {RUBRIC_KEYS.map((entry) => (
            <div key={entry.key} className="rounded-2xl border border-slate-200 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold text-[#02346D]">{entry.label}</h4>
                <code className="text-[10px] text-slate-400">{entry.key}</code>
              </div>
              <LocalizedFields
                label="Contenu AR / FR / EN"
                value={rubrics[entry.key] || emptyLocalized()}
                onChange={(value) => setRubrics({ ...rubrics, [entry.key]: value })}
                rows={4}
              />
            </div>
          ))}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={saveRubrics}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Enregistrer les textes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
