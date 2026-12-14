'use client';

import { useEffect, useState } from 'react';
import {
  ALERT_LEVELS,
  FAQ_VALIDATION_STATUSES,
  PLACEHOLDER_TATAOUINE,
  WASTE_TYPES,
  WASTE_TYPE_LABELS,
  pickLocalized,
  type LocaleCode,
} from '@tataouine/shared';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  HelpCircle,
  MapPin,
  Pencil,
  PhoneCall,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import {
  LocalizedFields,
  adminErrorMessage,
  emptyLocalized,
  hasLocalizedContent,
  localizedPayload,
  optionalLocalizedPayload,
  toDateTimeLocal,
  toLocalizedDraft,
  type LocalizedDraft,
} from './TerAdminFields';

const DAYS = [
  { value: 1, ar: 'الاثنين', fr: 'Lundi', en: 'Monday' },
  { value: 2, ar: 'الثلاثاء', fr: 'Mardi', en: 'Tuesday' },
  { value: 3, ar: 'الأربعاء', fr: 'Mercredi', en: 'Wednesday' },
  { value: 4, ar: 'الخميس', fr: 'Jeudi', en: 'Thursday' },
  { value: 5, ar: 'الجمعة', fr: 'Vendredi', en: 'Friday' },
  { value: 6, ar: 'السبت', fr: 'Samedi', en: 'Saturday' },
  { value: 7, ar: 'الأحد', fr: 'Dimanche', en: 'Sunday' },
];

const ALERT_LABELS: Record<string, { ar: string; fr: string; en: string }> = {
  INFO: { ar: 'إعلام', fr: 'Information', en: 'Information' },
  WARNING: { ar: 'تنبيه', fr: 'Avertissement', en: 'Warning' },
  URGENT: { ar: 'عاجل', fr: 'Urgent', en: 'Urgent' },
};

const PUBLISH_STATUSES = ['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED'] as const;

const URGENCY_ICONS = ['Zap', 'Droplets', 'Waves', 'Trash2', 'Wrench', 'PhoneCall'];

const inputClass =
  'w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0E57CC]/20 focus:border-[#0E57CC]/40';

function LocalizedRequiredHint() {
  return (
    <p className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
      Publication : les versions AR, FR et EN sont obligatoires. Un brouillon peut ne contenir qu’une langue.
    </p>
  );
}

function SubTabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (next: T) => void;
  options: Array<{ id: T; label: string; count?: number }>;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onChange(option.id)}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition inline-flex items-center gap-1.5 ${
            value === option.id
              ? 'bg-[#02346D] text-white'
              : 'bg-white border border-slate-200 text-[#02346D] hover:bg-[#EBF1FC]'
          }`}
        >
          <span>{option.label}</span>
          {typeof option.count === 'number' && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                value === option.id ? 'bg-white/20' : 'bg-[#EBF1FC]'
              }`}
            >
              {option.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const tone: Record<string, string> = {
    PUBLISHED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    DRAFT: 'bg-slate-100 text-slate-600 border-slate-200',
    IN_REVIEW: 'bg-amber-50 text-amber-900 border-amber-200',
    ARCHIVED: 'bg-slate-200 text-slate-600 border-slate-300',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${tone[status] || tone.DRAFT}`}>
      {status}
    </span>
  );
}

function ActivePill({ active }: { active: boolean }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${
        active
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
          : 'bg-rose-50 text-rose-700 border-rose-200'
      }`}
    >
      {active ? 'ACTIF' : 'INACTIF'}
    </span>
  );
}

function RowActions({
  onEdit,
  onToggle,
  onDelete,
}: {
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={onEdit}
        className="px-2.5 py-1.5 rounded-lg bg-[#EBF1FC] text-[#02346D] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
      >
        <Pencil className="w-3 h-3" /> Modifier
      </button>
      <button
        type="button"
        onClick={onToggle}
        className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer"
      >
        Activer / Désactiver
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
      >
        <Trash2 className="w-3 h-3" /> Supprimer
      </button>
    </div>
  );
}

// ============================================================
// CALENDRIER DE COLLECTE
// ============================================================

type QuartierForm = {
  code: string;
  name: LocalizedDraft;
  description: LocalizedDraft;
  sortOrder: string;
  isActive: boolean;
  source: string;
};

type CreneauForm = {
  quartierId: string;
  dayOfWeek: string;
  timeLabel: string;
  wasteType: string;
  remark: LocalizedDraft;
  sortOrder: string;
  isActive: boolean;
  source: string;
};

type AlerteForm = {
  title: LocalizedDraft;
  message: LocalizedDraft;
  level: string;
  startsAt: string;
  endsAt: string;
  status: string;
  isActive: boolean;
  source: string;
};

function emptyQuartierForm(): QuartierForm {
  return {
    code: '',
    name: emptyLocalized(),
    description: emptyLocalized(),
    sortOrder: '0',
    isActive: true,
    source: '',
  };
}

function emptyCreneauForm(): CreneauForm {
  return {
    quartierId: '',
    dayOfWeek: '',
    timeLabel: PLACEHOLDER_TATAOUINE,
    wasteType: 'NON_RENSEIGNE',
    remark: emptyLocalized(),
    sortOrder: '0',
    isActive: true,
    source: '',
  };
}

function emptyAlerteForm(): AlerteForm {
  return {
    title: emptyLocalized(),
    message: emptyLocalized(),
    level: 'WARNING',
    startsAt: '',
    endsAt: '',
    status: 'DRAFT',
    isActive: true,
    source: '',
  };
}

export function CollectionAdminManager({
  locale,
  token,
  onStatusMessage,
}: {
  locale: LocaleCode;
  token: string;
  onStatusMessage: (msg: string) => void;
}) {
  const [subtab, setSubtab] = useState<'quartiers' | 'creneaux' | 'alertes'>('quartiers');
  const [quartiers, setQuartiers] = useState<any[]>([]);
  const [creneaux, setCreneaux] = useState<any[]>([]);
  const [alertes, setAlertes] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const [quartierForm, setQuartierForm] = useState<QuartierForm>(emptyQuartierForm());
  const [creneauForm, setCreneauForm] = useState<CreneauForm>(emptyCreneauForm());
  const [alerteForm, setAlerteForm] = useState<AlerteForm>(emptyAlerteForm());

  const [editingQuartierId, setEditingQuartierId] = useState<string | null>(null);
  const [editingCreneauId, setEditingCreneauId] = useState<string | null>(null);
  const [editingAlerteId, setEditingAlerteId] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [qRes, cRes, aRes] = await Promise.all([
        apiFetch<{ items: any[] }>('/collecte/quartiers?all=true', { token }),
        apiFetch<{ items: any[] }>('/collecte/creneaux?all=true', { token }),
        apiFetch<{ items: any[] }>('/collecte/alertes?all=true', { token }),
      ]);
      setQuartiers(qRes.items || []);
      setCreneaux(cRes.items || []);
      setAlertes(aRes.items || []);
      setCreneauForm((form) =>
        form.quartierId || !qRes.items?.length ? form : { ...form, quartierId: qRes.items[0].id }
      );
    } catch (error) {
      onStatusMessage(`Erreur de chargement du calendrier : ${adminErrorMessage(error)}`);
    }
  };

  useEffect(() => {
    if (token) loadAll();
  }, [token]);

  const resetQuartier = () => {
    setEditingQuartierId(null);
    setQuartierForm(emptyQuartierForm());
  };

  const resetCreneau = () => {
    setEditingCreneauId(null);
    setCreneauForm({ ...emptyCreneauForm(), quartierId: quartiers[0]?.id || '' });
  };

  const resetAlerte = () => {
    setEditingAlerteId(null);
    setAlerteForm(emptyAlerteForm());
  };

  const submitQuartier = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasLocalizedContent(quartierForm.name)) {
      onStatusMessage('Au moins une langue doit être renseignée pour le nom du quartier.');
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        code: quartierForm.code.trim(),
        nameJson: localizedPayload(quartierForm.name),
        descriptionJson: optionalLocalizedPayload(quartierForm.description) ?? null,
        sortOrder: Number(quartierForm.sortOrder) || 0,
        isActive: quartierForm.isActive,
        source: quartierForm.source.trim() || null,
      };
      if (editingQuartierId) {
        await apiFetch(`/collecte/quartiers/${editingQuartierId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Quartier mis à jour.');
      } else {
        await apiFetch('/collecte/quartiers', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Quartier créé.');
      }
      resetQuartier();
      await loadAll();
    } catch (error) {
      onStatusMessage(`Erreur quartier : ${adminErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const submitCreneau = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!creneauForm.quartierId) {
      onStatusMessage('Sélectionnez un quartier.');
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        quartierId: creneauForm.quartierId,
        dayOfWeek: creneauForm.dayOfWeek === '' ? null : Number(creneauForm.dayOfWeek),
        timeLabel: creneauForm.timeLabel.trim() || PLACEHOLDER_TATAOUINE,
        wasteType: creneauForm.wasteType,
        remarkJson: optionalLocalizedPayload(creneauForm.remark) ?? null,
        sortOrder: Number(creneauForm.sortOrder) || 0,
        isActive: creneauForm.isActive,
        source: creneauForm.source.trim() || null,
      };
      if (editingCreneauId) {
        await apiFetch(`/collecte/creneaux/${editingCreneauId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Créneau de collecte mis à jour.');
      } else {
        await apiFetch('/collecte/creneaux', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Créneau de collecte créé.');
      }
      resetCreneau();
      await loadAll();
    } catch (error) {
      onStatusMessage(`Erreur créneau : ${adminErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const submitAlerte = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasLocalizedContent(alerteForm.title) || !hasLocalizedContent(alerteForm.message)) {
      onStatusMessage('Le titre et le message de l’alerte doivent contenir au moins une langue.');
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        titleJson: localizedPayload(alerteForm.title),
        messageJson: localizedPayload(alerteForm.message),
        level: alerteForm.level,
        startsAt: alerteForm.startsAt ? new Date(alerteForm.startsAt).toISOString() : null,
        endsAt: alerteForm.endsAt ? new Date(alerteForm.endsAt).toISOString() : null,
        isActive: alerteForm.isActive,
        status: alerteForm.status,
        source: alerteForm.source.trim() || null,
      };
      if (editingAlerteId) {
        await apiFetch(`/collecte/alertes/${editingAlerteId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Alerte de collecte mise à jour.');
      } else {
        await apiFetch('/collecte/alertes', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Alerte de collecte créée.');
      }
      resetAlerte();
      await loadAll();
    } catch (error) {
      onStatusMessage(`Erreur alerte : ${adminErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const toggleQuartier = async (item: any) => {
    await apiFetch(`/collecte/quartiers/${item.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await loadAll();
  };

  const toggleCreneau = async (item: any) => {
    await apiFetch(`/collecte/creneaux/${item.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await loadAll();
  };

  const toggleAlerte = async (item: any) => {
    await apiFetch(`/collecte/alertes/${item.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await loadAll();
  };

  const publishAlerte = async (item: any) => {
    try {
      await apiFetch(`/collecte/alertes/${item.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status: 'PUBLISHED' }),
      });
      onStatusMessage('Alerte publiée.');
      await loadAll();
    } catch (error) {
      onStatusMessage(`Publication impossible : ${adminErrorMessage(error)}`);
    }
  };

  const removeQuartier = async (item: any) => {
    if (!window.confirm(`Supprimer le quartier « ${pickLocalized(item.nameJson, locale)} » ?`)) return;
    try {
      await apiFetch(`/collecte/quartiers/${item.id}`, { method: 'DELETE', token });
      onStatusMessage('Quartier supprimé.');
      await loadAll();
    } catch (error) {
      onStatusMessage(`Suppression impossible : ${adminErrorMessage(error)}`);
    }
  };

  const removeCreneau = async (item: any) => {
    if (!window.confirm('Supprimer ce créneau de collecte ?')) return;
    try {
      await apiFetch(`/collecte/creneaux/${item.id}`, { method: 'DELETE', token });
      onStatusMessage('Créneau supprimé.');
      await loadAll();
    } catch (error) {
      onStatusMessage(`Suppression impossible : ${adminErrorMessage(error)}`);
    }
  };

  const removeAlerte = async (item: any) => {
    if (!window.confirm('Supprimer cette alerte de collecte ?')) return;
    try {
      await apiFetch(`/collecte/alertes/${item.id}`, { method: 'DELETE', token });
      onStatusMessage('Alerte supprimée.');
      await loadAll();
    } catch (error) {
      onStatusMessage(`Suppression impossible : ${adminErrorMessage(error)}`);
    }
  };

  const startEditQuartier = (item: any) => {
    setSubtab('quartiers');
    setEditingQuartierId(item.id);
    setQuartierForm({
      code: item.code,
      name: toLocalizedDraft(item.nameJson),
      description: toLocalizedDraft(item.descriptionJson),
      sortOrder: String(item.sortOrder ?? 0),
      isActive: item.isActive,
      source: item.source || '',
    });
  };

  const startEditCreneau = (item: any) => {
    setSubtab('creneaux');
    setEditingCreneauId(item.id);
    setCreneauForm({
      quartierId: item.quartierId,
      dayOfWeek: item.dayOfWeek ? String(item.dayOfWeek) : '',
      timeLabel: item.timeLabel || '',
      wasteType: item.wasteType || 'NON_RENSEIGNE',
      remark: toLocalizedDraft(item.remarkJson),
      sortOrder: String(item.sortOrder ?? 0),
      isActive: item.isActive,
      source: item.source || '',
    });
  };

  const startEditAlerte = (item: any) => {
    setSubtab('alertes');
    setEditingAlerteId(item.id);
    setAlerteForm({
      title: toLocalizedDraft(item.titleJson),
      message: toLocalizedDraft(item.messageJson),
      level: item.level || 'WARNING',
      startsAt: toDateTimeLocal(item.startsAt),
      endsAt: toDateTimeLocal(item.endsAt),
      status: item.status || 'DRAFT',
      isActive: item.isActive,
      source: item.source || '',
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-lg text-[#02346D] flex items-center gap-2">
            <CalendarDays className="w-5 h-5" /> Calendrier de collecte des déchets
          </h2>
          <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
            Les horaires et jours non confirmés doivent rester « {PLACEHOLDER_TATAOUINE} ».
          </span>
        </div>
        <SubTabs
          value={subtab}
          onChange={setSubtab}
          options={[
            { id: 'quartiers', label: 'Quartiers', count: quartiers.length },
            { id: 'creneaux', label: 'Créneaux', count: creneaux.length },
            { id: 'alertes', label: 'Alertes exceptionnelles', count: alertes.length },
          ]}
        />
      </div>

      {subtab === 'quartiers' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          <form
            onSubmit={submitQuartier}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
              {editingQuartierId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingQuartierId ? 'Modifier le quartier' : 'Ajouter un quartier'}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Code (ex: CENTRE)"
                value={quartierForm.code}
                onChange={(event) => setQuartierForm({ ...quartierForm, code: event.target.value })}
                className={`${inputClass} font-mono`}
              />
              <input
                type="number"
                placeholder="Ordre"
                value={quartierForm.sortOrder}
                onChange={(event) => setQuartierForm({ ...quartierForm, sortOrder: event.target.value })}
                className={inputClass}
              />
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 px-2">
                <input
                  type="checkbox"
                  checked={quartierForm.isActive}
                  onChange={(event) =>
                    setQuartierForm({ ...quartierForm, isActive: event.target.checked })
                  }
                  className="w-4 h-4 accent-[#02346D]"
                />
                Actif
              </label>
            </div>
            <LocalizedFields
              label="Nom du quartier *"
              value={quartierForm.name}
              onChange={(name) => setQuartierForm({ ...quartierForm, name })}
            />
            <LocalizedFields
              label="Description (optionnelle)"
              value={quartierForm.description}
              onChange={(description) => setQuartierForm({ ...quartierForm, description })}
              rows={2}
            />
            <input
              type="text"
              placeholder="Source / référence interne"
              value={quartierForm.source}
              onChange={(event) => setQuartierForm({ ...quartierForm, source: event.target.value })}
              className={inputClass}
            />
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {editingQuartierId ? 'Enregistrer' : 'Créer'}
              </button>
              {editingQuartierId && (
                <button
                  type="button"
                  onClick={resetQuartier}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Annuler
                </button>
              )}
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
            <h3 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
              <MapPin className="w-4 h-4" /> Quartiers ({quartiers.length})
            </h3>
            {quartiers.length === 0 ? (
              <p className="text-xs text-slate-500">Aucun quartier enregistré.</p>
            ) : (
              <div className="space-y-2 max-h-[32rem] overflow-y-auto pe-1">
                {quartiers.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#F8FAFE] border border-slate-100 flex flex-wrap items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-extrabold text-[#02346D] break-words">
                        {pickLocalized(item.nameJson, locale)}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {item.code} · ordre {item.sortOrder} · {item._count?.creneaux ?? 0} créneau(x)
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <ActivePill active={item.isActive} />
                      </div>
                    </div>
                    <RowActions
                      onEdit={() => startEditQuartier(item)}
                      onToggle={() => toggleQuartier(item).catch((error) => onStatusMessage(adminErrorMessage(error)))}
                      onDelete={() => removeQuartier(item)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subtab === 'creneaux' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          <form
            onSubmit={submitCreneau}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
              {editingCreneauId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingCreneauId ? 'Modifier le créneau' : 'Ajouter un créneau'}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={creneauForm.quartierId}
                onChange={(event) => setCreneauForm({ ...creneauForm, quartierId: event.target.value })}
                className={inputClass}
                required
              >
                <option value="">— Quartier —</option>
                {quartiers.map((quartier) => (
                  <option key={quartier.id} value={quartier.id}>
                    {pickLocalized(quartier.nameJson, locale)} ({quartier.code})
                  </option>
                ))}
              </select>
              <select
                value={creneauForm.dayOfWeek}
                onChange={(event) => setCreneauForm({ ...creneauForm, dayOfWeek: event.target.value })}
                className={inputClass}
              >
                <option value="">Jour à compléter</option>
                {DAYS.map((day) => (
                  <option key={day.value} value={day.value}>
                    {day[locale] || day.fr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Horaire (ex: 06:00–10:00)"
                value={creneauForm.timeLabel}
                onChange={(event) => setCreneauForm({ ...creneauForm, timeLabel: event.target.value })}
                className={inputClass}
              />
              <select
                value={creneauForm.wasteType}
                onChange={(event) => setCreneauForm({ ...creneauForm, wasteType: event.target.value })}
                className={inputClass}
              >
                {WASTE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {WASTE_TYPE_LABELS[type][locale] || WASTE_TYPE_LABELS[type].fr}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Ordre"
                value={creneauForm.sortOrder}
                onChange={(event) => setCreneauForm({ ...creneauForm, sortOrder: event.target.value })}
                className={inputClass}
              />
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 px-2">
                <input
                  type="checkbox"
                  checked={creneauForm.isActive}
                  onChange={(event) =>
                    setCreneauForm({ ...creneauForm, isActive: event.target.checked })
                  }
                  className="w-4 h-4 accent-[#02346D]"
                />
                Actif
              </label>
            </div>
            <LocalizedFields
              label="Remarque (optionnelle)"
              value={creneauForm.remark}
              onChange={(remark) => setCreneauForm({ ...creneauForm, remark })}
              rows={2}
            />
            <input
              type="text"
              placeholder="Source / référence interne"
              value={creneauForm.source}
              onChange={(event) => setCreneauForm({ ...creneauForm, source: event.target.value })}
              className={inputClass}
            />
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {editingCreneauId ? 'Enregistrer' : 'Créer'}
              </button>
              {editingCreneauId && (
                <button
                  type="button"
                  onClick={resetCreneau}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Annuler
                </button>
              )}
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
            <h3 className="font-extrabold text-sm text-[#02346D]">
              Créneaux ({creneaux.length})
            </h3>
            {creneaux.length === 0 ? (
              <p className="text-xs text-slate-500">Aucun créneau enregistré.</p>
            ) : (
              <div className="space-y-2 max-h-[32rem] overflow-y-auto pe-1">
                {creneaux.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#F8FAFE] border border-slate-100 flex flex-wrap items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-extrabold text-[#02346D]">
                        {pickLocalized(item.quartier?.nameJson, locale)}
                      </div>
                      <div className="text-[10px] font-bold text-slate-500">
                        {item.dayOfWeek
                          ? DAYS.find((day) => day.value === item.dayOfWeek)?.[locale] ||
                            DAYS.find((day) => day.value === item.dayOfWeek)?.fr
                          : 'Jour à compléter'}{' '}
                        · {item.timeLabel} ·{' '}
                        {WASTE_TYPE_LABELS[item.wasteType as keyof typeof WASTE_TYPE_LABELS]?.[locale] ||
                          item.wasteType}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <ActivePill active={item.isActive} />
                      </div>
                    </div>
                    <RowActions
                      onEdit={() => startEditCreneau(item)}
                      onToggle={() => toggleCreneau(item).catch((error) => onStatusMessage(adminErrorMessage(error)))}
                      onDelete={() => removeCreneau(item)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subtab === 'alertes' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          <form
            onSubmit={submitAlerte}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
              {editingAlerteId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingAlerteId ? 'Modifier l’alerte' : 'Créer une alerte'}</span>
            </h3>
            <LocalizedFields
              label="Titre *"
              value={alerteForm.title}
              onChange={(title) => setAlerteForm({ ...alerteForm, title })}
            />
            <LocalizedFields
              label="Message *"
              value={alerteForm.message}
              onChange={(message) => setAlerteForm({ ...alerteForm, message })}
              rows={3}
            />
            <LocalizedRequiredHint />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={alerteForm.level}
                onChange={(event) => setAlerteForm({ ...alerteForm, level: event.target.value })}
                className={inputClass}
              >
                {ALERT_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {ALERT_LABELS[level]?.[locale] || level}
                  </option>
                ))}
              </select>
              <select
                value={alerteForm.status}
                onChange={(event) => setAlerteForm({ ...alerteForm, status: event.target.value })}
                className={inputClass}
              >
                {PUBLISH_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <label className="text-[10px] font-bold text-slate-500 space-y-1">
                <span>Début</span>
                <input
                  type="datetime-local"
                  value={alerteForm.startsAt}
                  onChange={(event) => setAlerteForm({ ...alerteForm, startsAt: event.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="text-[10px] font-bold text-slate-500 space-y-1">
                <span>Fin</span>
                <input
                  type="datetime-local"
                  value={alerteForm.endsAt}
                  onChange={(event) => setAlerteForm({ ...alerteForm, endsAt: event.target.value })}
                  className={inputClass}
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 px-2">
                <input
                  type="checkbox"
                  checked={alerteForm.isActive}
                  onChange={(event) => setAlerteForm({ ...alerteForm, isActive: event.target.checked })}
                  className="w-4 h-4 accent-[#02346D]"
                />
                Alerte active
              </label>
              <input
                type="text"
                placeholder="Source"
                value={alerteForm.source}
                onChange={(event) => setAlerteForm({ ...alerteForm, source: event.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {editingAlerteId ? 'Enregistrer' : 'Créer'}
              </button>
              {editingAlerteId && (
                <button
                  type="button"
                  onClick={resetAlerte}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Annuler
                </button>
              )}
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
            <h3 className="font-extrabold text-sm text-[#02346D]">
              Alertes ({alertes.length})
            </h3>
            {alertes.length === 0 ? (
              <p className="text-xs text-slate-500">Aucune alerte enregistrée.</p>
            ) : (
              <div className="space-y-2 max-h-[32rem] overflow-y-auto pe-1">
                {alertes.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#F8FAFE] border border-slate-100 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-extrabold text-[#02346D]">
                          {pickLocalized(item.titleJson, locale)}
                        </div>
                        <div className="text-[11px] text-slate-600 leading-relaxed">
                          {pickLocalized(item.messageJson, locale)}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <StatusPill status={item.status} />
                          <ActivePill active={item.isActive} />
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-extrabold">
                            {ALERT_LABELS[item.level]?.[locale] || item.level}
                          </span>
                        </div>
                      </div>
                      <RowActions
                        onEdit={() => startEditAlerte(item)}
                        onToggle={() => toggleAlerte(item).catch((error) => onStatusMessage(adminErrorMessage(error)))}
                        onDelete={() => removeAlerte(item)}
                      />
                    </div>
                    {item.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => publishAlerte(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Publier
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// NUMÉROS D'URGENCE
// ============================================================

type UrgenceForm = {
  code: string;
  name: LocalizedDraft;
  phone: string;
  secondaryPhone: string;
  hours: LocalizedDraft;
  whenToCall: LocalizedDraft;
  notes: LocalizedDraft;
  icon: string;
  colorHex: string;
  sortOrder: string;
  isActive: boolean;
  status: string;
  source: string;
};

function emptyUrgenceForm(): UrgenceForm {
  return {
    code: '',
    name: emptyLocalized(),
    phone: PLACEHOLDER_TATAOUINE,
    secondaryPhone: '',
    hours: { ar: '', fr: '', en: '' },
    whenToCall: emptyLocalized(),
    notes: emptyLocalized(),
    icon: 'PhoneCall',
    colorHex: '#02346D',
    sortOrder: '0',
    isActive: true,
    status: 'DRAFT',
    source: '',
  };
}

export function EmergencyAdminManager({
  locale,
  token,
  onStatusMessage,
}: {
  locale: LocaleCode;
  token: string;
  onStatusMessage: (msg: string) => void;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<UrgenceForm>(emptyUrgenceForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await apiFetch<{ items: any[] }>('/urgences?all=true', { token });
      setItems(res.items || []);
    } catch (error) {
      onStatusMessage(`Erreur de chargement des numéros : ${adminErrorMessage(error)}`);
    }
  };

  useEffect(() => {
    if (token) load();
  }, [token]);

  const reset = () => {
    setEditingId(null);
    setForm(emptyUrgenceForm());
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasLocalizedContent(form.name) || !hasLocalizedContent(form.hours) || !hasLocalizedContent(form.whenToCall)) {
      onStatusMessage('Nom, horaires et « quand appeler » doivent contenir au moins une langue.');
      return;
    }
    if (!form.phone.trim()) {
      onStatusMessage('Le numéro principal est obligatoire (ou utilisez le placeholder).');
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        code: form.code.trim(),
        nameJson: localizedPayload(form.name),
        phone: form.phone.trim(),
        secondaryPhone: form.secondaryPhone.trim() || null,
        hoursJson: localizedPayload(form.hours),
        whenToCallJson: localizedPayload(form.whenToCall),
        notesJson: optionalLocalizedPayload(form.notes) ?? null,
        icon: form.icon || null,
        colorHex: form.colorHex || null,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive,
        status: form.status,
        source: form.source.trim() || null,
      };
      if (editingId) {
        await apiFetch(`/urgences/${editingId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Numéro d’urgence mis à jour.');
      } else {
        await apiFetch('/urgences', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Numéro d’urgence créé.');
      }
      reset();
      await load();
    } catch (error) {
      onStatusMessage(`Erreur numéro : ${adminErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item: any) => {
    setEditingId(item.id);
    setForm({
      code: item.code,
      name: toLocalizedDraft(item.nameJson),
      phone: item.phone || '',
      secondaryPhone: item.secondaryPhone || '',
      hours: toLocalizedDraft(item.hoursJson),
      whenToCall: toLocalizedDraft(item.whenToCallJson),
      notes: toLocalizedDraft(item.notesJson),
      icon: item.icon || 'PhoneCall',
      colorHex: item.colorHex || '#02346D',
      sortOrder: String(item.sortOrder ?? 0),
      isActive: item.isActive,
      status: item.status || 'DRAFT',
      source: item.source || '',
    });
  };

  const toggle = async (item: any) => {
    try {
      await apiFetch(`/urgences/${item.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      await load();
    } catch (error) {
      onStatusMessage(adminErrorMessage(error));
    }
  };

  const publish = async (item: any) => {
    try {
      await apiFetch(`/urgences/${item.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status: 'PUBLISHED' }),
      });
      onStatusMessage('Numéro publié.');
      await load();
    } catch (error) {
      onStatusMessage(`Publication impossible : ${adminErrorMessage(error)}`);
    }
  };

  const remove = async (item: any) => {
    if (!window.confirm('Supprimer ce numéro d’urgence ?')) return;
    try {
      await apiFetch(`/urgences/${item.id}`, { method: 'DELETE', token });
      onStatusMessage('Numéro supprimé.');
      await load();
    } catch (error) {
      onStatusMessage(`Suppression impossible : ${adminErrorMessage(error)}`);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
      <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
            <PhoneCall className="w-4 h-4" />
            <span>{editingId ? 'Modifier le numéro' : 'Ajouter un numéro'}</span>
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" /> Annuler
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            required
            placeholder="Code (ex: STEG_LOCAL)"
            value={form.code}
            onChange={(event) => setForm({ ...form, code: event.target.value })}
            className={`${inputClass} font-mono`}
          />
          <select
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value })}
            className={inputClass}
          >
            {PUBLISH_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <LocalizedFields
          label="Nom du service *"
          value={form.name}
          onChange={(name) => setForm({ ...form, name })}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            required
            placeholder="Numéro principal"
            dir="ltr"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            className={inputClass}
          />
          <input
            type="text"
            placeholder="Numéro secondaire"
            dir="ltr"
            value={form.secondaryPhone}
            onChange={(event) => setForm({ ...form, secondaryPhone: event.target.value })}
            className={inputClass}
          />
        </div>
        <LocalizedFields
          label="Horaires *"
          value={form.hours}
          onChange={(hours) => setForm({ ...form, hours })}
          rows={2}
          hint="Utilisez le placeholder si les horaires ne sont pas confirmés."
        />
        <LocalizedFields
          label="Quand appeler ? *"
          value={form.whenToCall}
          onChange={(whenToCall) => setForm({ ...form, whenToCall })}
          rows={2}
        />
        <LocalizedFields
          label="Remarques (optionnelles)"
          value={form.notes}
          onChange={(notes) => setForm({ ...form, notes })}
          rows={2}
        />
        <LocalizedRequiredHint />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select
            value={form.icon}
            onChange={(event) => setForm({ ...form, icon: event.target.value })}
            className={inputClass}
          >
            {URGENCY_ICONS.map((icon) => (
              <option key={icon} value={icon}>
                {icon}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="#02346D"
            value={form.colorHex}
            onChange={(event) => setForm({ ...form, colorHex: event.target.value })}
            className={`${inputClass} font-mono`}
          />
          <input
            type="number"
            placeholder="Ordre"
            value={form.sortOrder}
            onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
            className={inputClass}
          />
        </div>
        <input
          type="text"
          placeholder="Source / référence"
          value={form.source}
          onChange={(event) => setForm({ ...form, source: event.target.value })}
          className={inputClass}
        />
        <label className="flex items-center gap-2 text-xs font-bold text-slate-600 px-2">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
            className="w-4 h-4 accent-[#02346D]"
          />
          Actif sur le portail
        </label>
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4" />
          {editingId ? 'Enregistrer' : 'Créer'}
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
        <h2 className="font-extrabold text-sm text-[#02346D]">
          Numéros ({items.length})
        </h2>
        {items.length === 0 ? (
          <p className="text-xs text-slate-500">Aucun numéro enregistré.</p>
        ) : (
          <div className="space-y-2 max-h-[42rem] overflow-y-auto pe-1">
            {items.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-[#F8FAFE] border border-slate-100 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-extrabold text-[#02346D]">
                      {pickLocalized(item.nameJson, locale)}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">{item.code}</div>
                    <div className="text-[11px] font-bold text-slate-700" dir="ltr">
                      {item.phone}
                      {item.secondaryPhone ? ` · ${item.secondaryPhone}` : ''}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <StatusPill status={item.status} />
                      <ActivePill active={item.isActive} />
                    </div>
                  </div>
                  <RowActions
                    onEdit={() => startEdit(item)}
                    onToggle={() => toggle(item)}
                    onDelete={() => remove(item)}
                  />
                </div>
                {item.status !== 'PUBLISHED' && (
                  <button
                    type="button"
                    onClick={() => publish(item)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3 h-3" /> Publier
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// FAQ
// ============================================================

type FaqCategoryForm = {
  code: string;
  name: LocalizedDraft;
  description: LocalizedDraft;
  icon: string;
  sortOrder: string;
  isActive: boolean;
  source: string;
};

type FaqItemForm = {
  slug: string;
  categoryId: string;
  question: LocalizedDraft;
  answer: LocalizedDraft;
  keywords: LocalizedDraft;
  validationStatus: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: string;
  status: string;
  source: string;
};

function emptyFaqCategoryForm(): FaqCategoryForm {
  return {
    code: '',
    name: emptyLocalized(),
    description: emptyLocalized(),
    icon: 'HelpCircle',
    sortOrder: '0',
    isActive: true,
    source: '',
  };
}

function emptyFaqItemForm(): FaqItemForm {
  return {
    slug: '',
    categoryId: '',
    question: emptyLocalized(),
    answer: emptyLocalized(),
    keywords: emptyLocalized(),
    validationStatus: 'TO_VALIDATE',
    isFeatured: false,
    isActive: true,
    sortOrder: '0',
    status: 'DRAFT',
    source: '',
  };
}

export function FaqAdminManager({
  locale,
  token,
  onStatusMessage,
}: {
  locale: LocaleCode;
  token: string;
  onStatusMessage: (msg: string) => void;
}) {
  const [subtab, setSubtab] = useState<'items' | 'categories'>('items');
  const [categories, setCategories] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const [categoryForm, setCategoryForm] = useState<FaqCategoryForm>(emptyFaqCategoryForm());
  const [itemForm, setItemForm] = useState<FaqItemForm>(emptyFaqItemForm());
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  const load = async () => {
    try {
      const [catRes, itemRes] = await Promise.all([
        apiFetch<{ items: any[] }>('/faq/categories?all=true', { token }),
        apiFetch<{ items: any[] }>('/faq/items?all=true', { token }),
      ]);
      setCategories(catRes.items || []);
      setItems(itemRes.items || []);
      setItemForm((form) =>
        form.categoryId || !catRes.items?.length ? form : { ...form, categoryId: catRes.items[0].id }
      );
    } catch (error) {
      onStatusMessage(`Erreur de chargement FAQ : ${adminErrorMessage(error)}`);
    }
  };

  useEffect(() => {
    if (token) load();
  }, [token]);

  const resetCategory = () => {
    setEditingCategoryId(null);
    setCategoryForm(emptyFaqCategoryForm());
  };

  const resetItem = () => {
    setEditingItemId(null);
    setItemForm({ ...emptyFaqItemForm(), categoryId: categories[0]?.id || '' });
  };

  const submitCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasLocalizedContent(categoryForm.name)) {
      onStatusMessage('Le nom de la catégorie doit contenir au moins une langue.');
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        code: categoryForm.code.trim(),
        nameJson: localizedPayload(categoryForm.name),
        descriptionJson: optionalLocalizedPayload(categoryForm.description) ?? null,
        icon: categoryForm.icon || null,
        sortOrder: Number(categoryForm.sortOrder) || 0,
        isActive: categoryForm.isActive,
        source: categoryForm.source.trim() || null,
      };
      if (editingCategoryId) {
        await apiFetch(`/faq/categories/${editingCategoryId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Catégorie FAQ mise à jour.');
      } else {
        await apiFetch('/faq/categories', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Catégorie FAQ créée.');
      }
      resetCategory();
      await load();
    } catch (error) {
      onStatusMessage(`Erreur catégorie : ${adminErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const submitItem = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!itemForm.categoryId) {
      onStatusMessage('Sélectionnez une catégorie.');
      return;
    }
    if (!itemForm.slug.trim() || !/^[a-z0-9-]+$/.test(itemForm.slug.trim())) {
      onStatusMessage('Le slug doit contenir uniquement des minuscules, chiffres et tirets.');
      return;
    }
    if (!hasLocalizedContent(itemForm.question) || !hasLocalizedContent(itemForm.answer)) {
      onStatusMessage('Question et réponse doivent contenir au moins une langue.');
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        slug: itemForm.slug.trim(),
        categoryId: itemForm.categoryId,
        questionJson: localizedPayload(itemForm.question),
        answerJson: localizedPayload(itemForm.answer),
        keywordsJson: optionalLocalizedPayload(itemForm.keywords) ?? null,
        validationStatus: itemForm.validationStatus,
        isFeatured: itemForm.isFeatured,
        isActive: itemForm.isActive,
        sortOrder: Number(itemForm.sortOrder) || 0,
        status: itemForm.status,
        source: itemForm.source.trim() || null,
      };
      if (editingItemId) {
        await apiFetch(`/faq/items/${editingItemId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Question FAQ mise à jour.');
      } else {
        await apiFetch('/faq/items', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Question FAQ créée.');
      }
      resetItem();
      await load();
    } catch (error) {
      onStatusMessage(`Erreur question FAQ : ${adminErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const startEditCategory = (item: any) => {
    setSubtab('categories');
    setEditingCategoryId(item.id);
    setCategoryForm({
      code: item.code,
      name: toLocalizedDraft(item.nameJson),
      description: toLocalizedDraft(item.descriptionJson),
      icon: item.icon || 'HelpCircle',
      sortOrder: String(item.sortOrder ?? 0),
      isActive: item.isActive,
      source: item.source || '',
    });
  };

  const startEditItem = (item: any) => {
    setSubtab('items');
    setEditingItemId(item.id);
    setItemForm({
      slug: item.slug,
      categoryId: item.categoryId,
      question: toLocalizedDraft(item.questionJson),
      answer: toLocalizedDraft(item.answerJson),
      keywords: toLocalizedDraft(item.keywordsJson),
      validationStatus: item.validationStatus || 'TO_VALIDATE',
      isFeatured: Boolean(item.isFeatured),
      isActive: item.isActive,
      sortOrder: String(item.sortOrder ?? 0),
      status: item.status || 'DRAFT',
      source: item.source || '',
    });
  };

  const toggleCategory = async (item: any) => {
    try {
      await apiFetch(`/faq/categories/${item.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      await load();
    } catch (error) {
      onStatusMessage(adminErrorMessage(error));
    }
  };

  const toggleItem = async (item: any) => {
    try {
      await apiFetch(`/faq/items/${item.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      await load();
    } catch (error) {
      onStatusMessage(adminErrorMessage(error));
    }
  };

  const publishItem = async (item: any) => {
    try {
      await apiFetch(`/faq/items/${item.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status: 'PUBLISHED' }),
      });
      onStatusMessage('Question FAQ publiée.');
      await load();
    } catch (error) {
      onStatusMessage(`Publication impossible : ${adminErrorMessage(error)}`);
    }
  };

  const removeCategory = async (item: any) => {
    if (!window.confirm(`Supprimer la catégorie « ${pickLocalized(item.nameJson, locale)} » ?`)) return;
    try {
      await apiFetch(`/faq/categories/${item.id}`, { method: 'DELETE', token });
      onStatusMessage('Catégorie FAQ supprimée.');
      await load();
    } catch (error) {
      onStatusMessage(`Suppression impossible : ${adminErrorMessage(error)}`);
    }
  };

  const removeItem = async (item: any) => {
    if (!window.confirm(`Supprimer la question « ${pickLocalized(item.questionJson, locale)} » ?`)) return;
    try {
      await apiFetch(`/faq/items/${item.id}`, { method: 'DELETE', token });
      onStatusMessage('Question FAQ supprimée.');
      await load();
    } catch (error) {
      onStatusMessage(`Suppression impossible : ${adminErrorMessage(error)}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-extrabold text-lg text-[#02346D] flex items-center gap-2">
          <HelpCircle className="w-5 h-5" /> Questions fréquentes (FAQ)
        </h2>
        <SubTabs
          value={subtab}
          onChange={setSubtab}
          options={[
            { id: 'items', label: 'Questions', count: items.length },
            { id: 'categories', label: 'Catégories', count: categories.length },
          ]}
        />
      </div>

      {subtab === 'categories' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          <form
            onSubmit={submitCategory}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
              {editingCategoryId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingCategoryId ? 'Modifier la catégorie' : 'Ajouter une catégorie'}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Code (ex: ETAT_CIVIL)"
                value={categoryForm.code}
                onChange={(event) => setCategoryForm({ ...categoryForm, code: event.target.value })}
                className={`${inputClass} font-mono`}
              />
              <input
                type="number"
                placeholder="Ordre"
                value={categoryForm.sortOrder}
                onChange={(event) => setCategoryForm({ ...categoryForm, sortOrder: event.target.value })}
                className={inputClass}
              />
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 px-2">
                <input
                  type="checkbox"
                  checked={categoryForm.isActive}
                  onChange={(event) =>
                    setCategoryForm({ ...categoryForm, isActive: event.target.checked })
                  }
                  className="w-4 h-4 accent-[#02346D]"
                />
                Active
              </label>
            </div>
            <LocalizedFields
              label="Nom de la catégorie *"
              value={categoryForm.name}
              onChange={(name) => setCategoryForm({ ...categoryForm, name })}
            />
            <LocalizedFields
              label="Description (optionnelle)"
              value={categoryForm.description}
              onChange={(description) => setCategoryForm({ ...categoryForm, description })}
              rows={2}
            />
            <input
              type="text"
              placeholder="Source / référence"
              value={categoryForm.source}
              onChange={(event) => setCategoryForm({ ...categoryForm, source: event.target.value })}
              className={inputClass}
            />
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {editingCategoryId ? 'Enregistrer' : 'Créer'}
              </button>
              {editingCategoryId && (
                <button
                  type="button"
                  onClick={resetCategory}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Annuler
                </button>
              )}
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
            <h3 className="font-extrabold text-sm text-[#02346D]">
              Catégories ({categories.length})
            </h3>
            {categories.length === 0 ? (
              <p className="text-xs text-slate-500">Aucune catégorie enregistrée.</p>
            ) : (
              <div className="space-y-2 max-h-[32rem] overflow-y-auto pe-1">
                {categories.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#F8FAFE] border border-slate-100 flex flex-wrap items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-extrabold text-[#02346D]">
                        {pickLocalized(item.nameJson, locale)}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {item.code} · {item._count?.items ?? 0} question(s)
                      </div>
                      <ActivePill active={item.isActive} />
                    </div>
                    <RowActions
                      onEdit={() => startEditCategory(item)}
                      onToggle={() => toggleCategory(item)}
                      onDelete={() => removeCategory(item)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subtab === 'items' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          <form onSubmit={submitItem} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-extrabold text-sm text-[#02346D] flex items-center gap-2">
              {editingItemId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingItemId ? 'Modifier la question' : 'Ajouter une question'}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Slug (ex: mariage-documents)"
                value={itemForm.slug}
                onChange={(event) => setItemForm({ ...itemForm, slug: event.target.value })}
                className={`${inputClass} font-mono`}
              />
              <select
                value={itemForm.categoryId}
                onChange={(event) => setItemForm({ ...itemForm, categoryId: event.target.value })}
                className={inputClass}
                required
              >
                <option value="">— Catégorie —</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {pickLocalized(category.nameJson, locale)}
                  </option>
                ))}
              </select>
            </div>
            <LocalizedFields
              label="Question *"
              value={itemForm.question}
              onChange={(question) => setItemForm({ ...itemForm, question })}
              rows={2}
            />
            <LocalizedFields
              label="Réponse *"
              value={itemForm.answer}
              onChange={(answer) => setItemForm({ ...itemForm, answer })}
              rows={5}
            />
            <LocalizedFields
              label="Mots-clés de recherche (optionnels)"
              value={itemForm.keywords}
              onChange={(keywords) => setItemForm({ ...itemForm, keywords })}
              rows={2}
            />
            <LocalizedRequiredHint />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={itemForm.validationStatus}
                onChange={(event) =>
                  setItemForm({ ...itemForm, validationStatus: event.target.value })
                }
                className={inputClass}
              >
                {FAQ_VALIDATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status === 'VALIDATED' ? 'VALIDATED — source vérifiée' : 'TO_VALIDATE — à valider'}
                  </option>
                ))}
              </select>
              <select
                value={itemForm.status}
                onChange={(event) => setItemForm({ ...itemForm, status: event.target.value })}
                className={inputClass}
              >
                {PUBLISH_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Ordre"
                value={itemForm.sortOrder}
                onChange={(event) => setItemForm({ ...itemForm, sortOrder: event.target.value })}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Source / référence du document"
                value={itemForm.source}
                onChange={(event) => setItemForm({ ...itemForm, source: event.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <input
                  type="checkbox"
                  checked={itemForm.isFeatured}
                  onChange={(event) =>
                    setItemForm({ ...itemForm, isFeatured: event.target.checked })
                  }
                  className="w-4 h-4 accent-[#02346D]"
                />
                Mise en avant
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <input
                  type="checkbox"
                  checked={itemForm.isActive}
                  onChange={(event) => setItemForm({ ...itemForm, isActive: event.target.checked })}
                  className="w-4 h-4 accent-[#02346D]"
                />
                Active
              </label>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {editingItemId ? 'Enregistrer' : 'Créer'}
              </button>
              {editingItemId && (
                <button
                  type="button"
                  onClick={resetItem}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Annuler
                </button>
              )}
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
            <h3 className="font-extrabold text-sm text-[#02346D]">Questions ({items.length})</h3>
            {items.length === 0 ? (
              <p className="text-xs text-slate-500">Aucune question enregistrée.</p>
            ) : (
              <div className="space-y-2 max-h-[42rem] overflow-y-auto pe-1">
                {items.map((item) => (
                  <div key={item.id} className="p-3 rounded-xl bg-[#F8FAFE] border border-slate-100 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-extrabold text-[#02346D] leading-snug">
                          {pickLocalized(item.questionJson, locale)}
                        </div>
                        <div className="text-[10px] font-bold text-slate-500">
                          {pickLocalized(item.category?.nameJson, locale)} · {item.slug}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <StatusPill status={item.status} />
                          <ActivePill active={item.isActive} />
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${
                              item.validationStatus === 'VALIDATED'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 text-amber-900 border-amber-200'
                            }`}
                          >
                            {item.validationStatus}
                          </span>
                          {item.isFeatured && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FFCE20] text-[#02346D] text-[10px] font-extrabold">
                              À LA UNE
                            </span>
                          )}
                        </div>
                      </div>
                      <RowActions
                        onEdit={() => startEditItem(item)}
                        onToggle={() => toggleItem(item)}
                        onDelete={() => removeItem(item)}
                      />
                    </div>
                    {item.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => publishItem(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Publier
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
