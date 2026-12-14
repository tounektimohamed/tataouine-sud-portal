'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import {
  Bot,
  CalendarDays,
  CheckCircle2,
  FileText,
  HelpCircle,
  Languages,
  LayoutDashboard,
  Layers,
  MapPin,
  MessageSquareWarning,
  Newspaper,
  PhoneCall,
  Settings,
  Sparkles,
  Store,
  Upload,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { WysiwygPageBuilder } from '@/components/admin/wysiwyg/WysiwygPageBuilder';
import type { CmsBlockDraft } from '@/components/admin/wysiwyg/types';
import { GisAdminManager } from '@/components/admin/GisAdminManager';
import { MenusAndTranslationsManager, NewsAgendaManager } from '@/components/admin/ContentManagers';
import {
  CollectionAdminManager,
  EmergencyAdminManager,
  FaqAdminManager,
} from '@/components/admin/TerManagers';
import { FemmesAdminManager } from '@/components/admin/FemmesAdminManager';

type AdminTab =
  | 'dashboard'
  | 'pages'
  | 'news_agenda'
  | 'documents'
  | 'requests'
  | 'collecte'
  | 'urgences'
  | 'faq'
  | 'femmes'
  | 'gis'
  | 'menus_i18n'
  | 'ai_settings';

export default function AdminCmsPage() {
  const { locale: rawLocale } = useParams<{ locale: string }>();
  const locale = (rawLocale || 'fr') as LocaleCode;
  const router = useRouter();

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<any>(null);
  const [statusMsg, setStatusMsg] = useState('');

  // Data states
  const [pages, setPages] = useState<any[]>([]);
  const [selectedPage, setSelectedPage] = useState<any>(null);

  const [categories, setCategories] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [uploadCat, setUploadCat] = useState('BUDGET');
  const [uploadYear, setUploadYear] = useState('2026');
  const [uploadTitleFr, setUploadTitleFr] = useState('');
  const [uploadTitleAr, setUploadTitleAr] = useState('');
  const [uploadTitleEn, setUploadTitleEn] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const [requests, setRequests] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [aiNotes, setAiNotes] = useState('');
  const [aiResult, setAiResult] = useState<any>(null);
  const [contactSettingText, setContactSettingText] = useState('');
  const [a11yConfig, setA11yConfig] = useState<{
    enabled: boolean;
    enableSpeech: boolean;
    enableReadingGuide: boolean;
    defaultContrast: 'normal' | 'high' | 'yellow-black' | 'dark' | 'grayscale';
  }>({
    enabled: true,
    enableSpeech: true,
    enableReadingGuide: true,
    defaultContrast: 'normal',
  });

  const loadAll = async (tok: string) => {
    try {
      const [pRes, cRes, dRes, rRes, aRes, sRes] = await Promise.all([
        apiFetch<{ pages: any[] }>('/pages', { token: tok }),
        apiFetch<{ categories: any[] }>('/document-categories', { token: tok }),
        apiFetch<{ items: any[] }>('/documents?limit=50', { token: tok }),
        apiFetch<{ items: any[] }>('/requests', { token: tok }).catch(() => ({ items: [] })),
        apiFetch<{ logs: any[] }>('/audit-logs?limit=30', { token: tok }).catch(() => ({ logs: [] })),
        apiFetch<{ settings: Record<string, any> }>('/settings', { token: tok }),
      ]);
      setPages(pRes.pages || []);
      setCategories(cRes.categories || []);
      setDocuments(dRes.items || []);
      setRequests(rRes.items || []);
      setAuditLogs(aRes.logs || []);
      setContactSettingText(JSON.stringify(sRes.settings?.contact || {}, null, 2));
      if (sRes.settings?.accessibility) {
        setA11yConfig({
          enabled: sRes.settings.accessibility.enabled !== false,
          enableSpeech: sRes.settings.accessibility.enableSpeech !== false,
          enableReadingGuide: sRes.settings.accessibility.enableReadingGuide !== false,
          defaultContrast: sRes.settings.accessibility.defaultContrast || 'normal',
        });
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const tok = localStorage.getItem('tat_token') || '';
    const rawUser = localStorage.getItem('tat_user');
    if (!tok || !rawUser) {
      router.push(`/${locale}/citizen/login`);
      return;
    }
    const parsedUser = JSON.parse(rawUser);
    if (!['SUPER_ADMIN', 'MUNICIPAL_EDITOR', 'TECHNICAL_AGENT'].includes(parsedUser.role)) {
      router.push(`/${locale}/citizen/dashboard`);
      return;
    }
    setToken(tok);
    setUser(parsedUser);
    loadAll(tok);
  }, [locale, router]);

  const openPageEditor = async (slug: string) => {
    const res = await apiFetch<{ page: any }>(`/pages/${slug}`, { token });
    setSelectedPage(res.page);
  };

  const savePageBlocks = async (blocks: CmsBlockDraft[], titleJson?: Record<string, string>) => {
    if (!selectedPage) return;
    setStatusMsg('');
    try {
      const payload = {
        ...(titleJson ? { titleJson } : {}),
        blocks: blocks.map((b, i) => ({
          type: b.type,
          sectionKey: b.sectionKey,
          sortOrder: b.sortOrder ?? i + 1,
          isVisible: b.isVisible ?? true,
          contentJson: b.contentJson,
          settingsJson: b.settingsJson,
        })),
      };
      const updated = await apiFetch<{ page: any }>(`/pages/${selectedPage.id}/blocks`, {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      });
      setSelectedPage(updated.page);
      setStatusMsg(`Blocs de "${selectedPage.slug}" sauvegardés avec succès.`);
      loadAll(token);
    } catch (err) {
      setStatusMsg(`Erreur : ${err instanceof Error ? err.message : 'Erreur sauvegarde'}`);
    }
  };

  const changePageStatus = async (pageId: string, status: string) => {
    try {
      await apiFetch(`/pages/${pageId}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      if (selectedPage?.id === pageId) {
        setSelectedPage({ ...selectedPage, status });
      }
      setStatusMsg(`Statut de la page mis à jour -> ${status}`);
      loadAll(token);
    } catch (err) {
      setStatusMsg(`Erreur publication : ${err instanceof Error ? err.message : 'Erreur'}`);
    }
  };

  const handleUploadPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;
    const fd = new FormData();
    fd.append('file', uploadFile);
    fd.append('categoryCode', uploadCat);
    fd.append('fiscalYear', uploadYear);
    fd.append('status', 'PUBLISHED');
    fd.append(
      'titleJson',
      JSON.stringify({
        fr: uploadTitleFr || uploadFile.name,
        ar: uploadTitleAr || uploadTitleFr || uploadFile.name,
        en: uploadTitleEn || uploadTitleFr || uploadFile.name,
      })
    );
    await apiFetch('/documents', { method: 'POST', token, body: fd });
    setStatusMsg('Document PDF importé avec succès.');
    setUploadFile(null);
    loadAll(token);
  };

  const runPdfExtractor = async (docId: string) => {
    const res = await apiFetch<{ provider: string }>(`/ai/extract-pdf/${docId}`, {
      method: 'POST',
      token,
    });
    setStatusMsg(`Extraction IA PDF terminée (${res.provider}).`);
    loadAll(token);
  };

  const runComplaintTriage = async (reqId: string) => {
    const res = await apiFetch<{ provider: string; triage: any }>(`/ai/triage-complaint/${reqId}`, {
      method: 'POST',
      token,
    });
    setStatusMsg(`Triage IA effectué (${res.triage.aiCategory} / ${res.triage.aiPriority}).`);
    loadAll(token);
  };

  const updateRequestStatus = async (reqId: string, toStatus: string) => {
    await apiFetch(`/requests/${reqId}/status`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({
        toStatus,
        publicNoteJson: {
          ar: `تم تحديث حالة الملف إلى: ${toStatus}`,
          fr: `Statut du dossier mis à jour : ${toStatus}`,
          en: `Application status updated: ${toStatus}`,
        },
      }),
    });
    setStatusMsg(`Demande mise à jour -> ${toStatus}`);
    loadAll(token);
  };

  const runAiWriter = async () => {
    const res = await apiFetch('/ai/writer-translate', {
      method: 'POST',
      token,
      body: JSON.stringify({ notes: aiNotes, category: 'COMMUNE', saveAsDraft: true }),
    });
    setAiResult(res);
    setStatusMsg('Brouillon trilingue créé via MCP (statut DRAFT).');
    loadAll(token);
  };

  const saveContactSettings = async () => {
    const parsed = JSON.parse(contactSettingText);
    await apiFetch('/settings/contact', {
      method: 'PUT',
      token,
      body: JSON.stringify({ valueJson: parsed }),
    });
    setStatusMsg('Paramètres de contact mis à jour.');
    loadAll(token);
  };

  const saveA11ySettings = async () => {
    await apiFetch('/settings/accessibility', {
      method: 'PUT',
      token,
      body: JSON.stringify({
        valueJson: a11yConfig,
        description: 'Configuration du widget d’accessibilité public (Phase 3 Bis)',
      }),
    });
    setStatusMsg('Paramètres Accessibilité sauvegardés (SiteSetting).');
    loadAll(token);
  };

  if (!user) return null;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Console d'Administration CMS — Tataouine Sud</h1>
          <p className="text-xs text-blue-100">
            Connecté : {user.fullName} ({user.role})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
            { id: 'pages', label: 'Pages WYSIWYG', icon: Layers },
            { id: 'news_agenda', label: 'Actualités & Agenda', icon: Newspaper },
            { id: 'documents', label: 'Documents PDF', icon: FileText },
            { id: 'requests', label: 'Plaintes & Dossiers', icon: MessageSquareWarning },
            { id: 'collecte', label: 'Collecte des déchets', icon: CalendarDays },
            { id: 'urgences', label: 'Numéros d’urgence', icon: PhoneCall },
            { id: 'faq', label: 'FAQ', icon: HelpCircle },
            { id: 'femmes', label: 'Femmes Entrepreneures', icon: Store },
            { id: 'gis', label: 'SIG / Carte', icon: MapPin },
            { id: 'menus_i18n', label: 'Menus & Traductions', icon: Languages },
            { id: 'ai_settings', label: 'Agents IA & Config', icon: Bot },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as AdminTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  tab === t.id
                    ? 'bg-[#FFCE20] text-[#02346D]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* TAB 1: DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200">
              <div className="text-xs font-bold text-slate-500">Pages CMS</div>
              <div className="text-3xl font-extrabold text-[#02346D] mt-1">{pages.length}</div>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200">
              <div className="text-xs font-bold text-slate-500">Documents PDF</div>
              <div className="text-3xl font-extrabold text-[#02346D] mt-1">{documents.length}</div>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200">
              <div className="text-xs font-bold text-slate-500">Demandes & Plaintes</div>
              <div className="text-3xl font-extrabold text-[#02346D] mt-1">{requests.length}</div>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200">
              <div className="text-xs font-bold text-slate-500">Actions Audit & MCP</div>
              <div className="text-3xl font-extrabold text-[#02346D] mt-1">{auditLogs.length}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-3">
            <h2 className="font-bold text-[#02346D]">Journal d'Audit récent (Web & MCP)</h2>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-[#EBF1FC]/60 text-xs flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-[#02346D]">[{log.source}]</span>{' '}
                    <span className="font-bold">{log.action}</span> — {log.entityType} ({log.entityId})
                  </div>
                  <div className="text-slate-500">{new Date(log.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAGES & PAGE BUILDER WYSIWYG */}
      {tab === 'pages' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-extrabold text-[#02346D] shrink-0">
              Pages CMS ({pages.length}) :
            </span>
            {pages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => openPageEditor(p.slug)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 cursor-pointer transition ${
                  selectedPage?.id === p.id
                    ? 'bg-[#02346D] border-[#02346D] text-white'
                    : 'bg-[#EBF1FC]/60 border-slate-200 text-[#02346D] hover:bg-[#E4EBF9]'
                }`}
              >
                {p.slug === 'home' ? 'Accueil (home)' : p.slug}
              </button>
            ))}
          </div>

          {selectedPage ? (
            <WysiwygPageBuilder
              page={selectedPage}
              token={token}
              initialLocale={locale}
              onSaveBlocks={savePageBlocks}
              onPublishPage={(pageId) => changePageStatus(pageId, 'PUBLISHED')}
              onPageReplaced={(restored) => {
                setSelectedPage(restored);
                setStatusMsg('Révision restaurée avec succès.');
                loadAll(token);
              }}
            />
          ) : (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center text-sm text-slate-500">
              Sélectionnez une page ci-dessus (ex. <strong>Accueil (home)</strong>) pour lancer l'éditeur visuel WYSIWYG.
            </div>
          )}
        </div>
      )}

      {/* TAB 2b: ACTUALITES & AGENDA */}
      {tab === 'news_agenda' && (
        <NewsAgendaManager
          locale={locale}
          token={token}
          onStatusMessage={(msg) => setStatusMsg(msg)}
        />
      )}

      {/* TAB 3: DOCUMENTS PDF */}
      {tab === 'documents' && (
        <div className="space-y-6">
          <form onSubmit={handleUploadPdf} className="bg-white rounded-2xl p-6 border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
            <h2 className="md:col-span-3 font-bold text-[#02346D] flex items-center gap-2">
              <Upload className="w-4 h-4" /> Importer un document officiel PDF
            </h2>
            <select
              value={uploadCat}
              onChange={(e) => setUploadCat(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            >
              {categories.map((c) => (
                <option key={c.code} value={c.code}>
                  {pickLocalized(c.nameJson, locale)} ({c.code})
                </option>
              ))}
            </select>
            <input
              type="number"
              value={uploadYear}
              onChange={(e) => setUploadYear(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="file"
              accept="application/pdf"
              required
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Titre FR"
              value={uploadTitleFr}
              onChange={(e) => setUploadTitleFr(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              placeholder="Titre AR"
              value={uploadTitleAr}
              onChange={(e) => setUploadTitleAr(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              placeholder="Titre EN"
              value={uploadTitleEn}
              onChange={(e) => setUploadTitleEn(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="md:col-span-3 px-5 py-2.5 rounded-xl bg-[#02346D] text-white text-sm font-bold w-fit cursor-pointer"
            >
              Importer & Publier
            </button>
          </form>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-3">
            {documents.map((d) => (
              <div key={d.id} className="p-4 rounded-xl bg-[#EBF1FC]/60 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#0E57CC]">
                    {pickLocalized(d.category?.nameJson, locale)} · {d.fiscalYear}
                  </div>
                  <div className="font-bold text-[#02346D] text-sm">{pickLocalized(d.titleJson, locale)}</div>
                  {d.summaryJson && (
                    <div className="text-xs text-slate-600 mt-1">{pickLocalized(d.summaryJson, locale)}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => runPdfExtractor(d.id)}
                  className="px-3.5 py-2 rounded-xl bg-[#02346D] text-[#FFCE20] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Extraire IA (MCP)</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: REQUESTS & COMPLAINTS */}
      {tab === 'requests' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
          <h2 className="font-bold text-lg text-[#02346D]">Console de Modération & Triage ({requests.length})</h2>
          {requests.map((r) => (
            <div key={r.id} className="p-4 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-500">{r.trackingNumber} · {r.type}</span>
                  <h3 className="font-bold text-[#02346D]">{r.subject}</h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FFCE20] text-[#02346D] text-xs font-extrabold">
                  {r.status}
                </span>
              </div>
              <p className="text-xs text-slate-600">{r.description}</p>
              {r.aiCategory && (
                <div className="p-3 rounded-xl bg-[#E4EBF9] text-xs space-y-1">
                  <div className="font-bold text-[#02346D]">
                    Suggestion IA (MCP) : {r.aiCategory} · Priorité {r.aiPriority}
                  </div>
                  <div>{r.aiSummary}</div>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => runComplaintTriage(r.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#02346D] text-[#FFCE20] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Triage IA (MCP)
                </button>
                {['UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'APPROVED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateRequestStatus(r.id, st)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                  >
                    → {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4a: PHASE 3 TER — COLLECTE / URGENCES / FAQ */}
      {tab === 'collecte' && (
        <CollectionAdminManager
          locale={locale}
          token={token}
          onStatusMessage={(msg) => setStatusMsg(msg)}
        />
      )}

      {tab === 'urgences' && (
        <EmergencyAdminManager
          locale={locale}
          token={token}
          onStatusMessage={(msg) => setStatusMsg(msg)}
        />
      )}

      {tab === 'faq' && (
        <FaqAdminManager
          locale={locale}
          token={token}
          onStatusMessage={(msg) => setStatusMsg(msg)}
        />
      )}

      {/* TAB 4a-bis: PHASE 3 QUATER — FEMMES ENTREPRENEURES */}
      {tab === 'femmes' && (
        <FemmesAdminManager
          locale={locale}
          token={token}
          onStatusMessage={(msg) => setStatusMsg(msg)}
        />
      )}

      {/* TAB 4b: SIG / CARTE GIS */}
      {tab === 'gis' && (
        <GisAdminManager
          locale={locale}
          token={token}
          onStatusMessage={(msg) => setStatusMsg(msg)}
        />
      )}

      {/* TAB 4c: MENUS & TRADUCTIONS */}
      {tab === 'menus_i18n' && (
        <MenusAndTranslationsManager
          token={token}
          onStatusMessage={(msg) => setStatusMsg(msg)}
        />
      )}

      {/* TAB 5: AI WRITER & SETTINGS */}
      {tab === 'ai_settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
            <h2 className="font-bold text-lg text-[#02346D] flex items-center gap-2">
              <Bot className="w-5 h-5" /> Agent Rédacteur & Traducteur (AR / FR / EN via MCP)
            </h2>
            <textarea
              rows={5}
              placeholder="Saisissez vos notes brutes (ex: Campagne de propreté quartier X...)..."
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="button"
              onClick={runAiWriter}
              className="px-5 py-2.5 rounded-xl bg-[#02346D] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#FFCE20]" />
              <span>Générer Brouillon Trilingue (DRAFT)</span>
            </button>
            {aiResult && (
              <pre className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs overflow-x-auto max-h-64">
                {JSON.stringify(aiResult.generated, null, 2)}
              </pre>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
            <h2 className="font-bold text-lg text-[#02346D] flex items-center gap-2">
              <Settings className="w-5 h-5" /> Paramètres Globaux Contact (`SiteSetting`)
            </h2>
            <textarea
              rows={10}
              value={contactSettingText}
              onChange={(e) => setContactSettingText(e.target.value)}
              className="w-full font-mono text-xs p-3.5 rounded-xl border border-slate-200 bg-slate-50"
            />
            <button
              type="button"
              onClick={saveContactSettings}
              className="px-5 py-2.5 rounded-xl bg-[#02346D] text-white text-sm font-bold cursor-pointer"
            >
              Sauvegarder SiteSetting
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4 lg:col-span-2">
            <h2 className="font-bold text-lg text-[#02346D] flex items-center gap-2">
              <Settings className="w-5 h-5" /> Widget d’Accessibilité Public (Seniors & WCAG 2.1 AA)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={a11yConfig.enabled}
                  onChange={(e) => setA11yConfig((c) => ({ ...c, enabled: e.target.checked }))}
                  className="w-4 h-4 accent-[#02346D]"
                />
                <span>Activer sur le portail public</span>
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={a11yConfig.enableSpeech}
                  onChange={(e) => setA11yConfig((c) => ({ ...c, enableSpeech: e.target.checked }))}
                  className="w-4 h-4 accent-[#02346D]"
                />
                <span>Lecture vocale (AR/FR/EN)</span>
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={a11yConfig.enableReadingGuide}
                  onChange={(e) => setA11yConfig((c) => ({ ...c, enableReadingGuide: e.target.checked }))}
                  className="w-4 h-4 accent-[#02346D]"
                />
                <span>Règle de lecture</span>
              </label>
              <select
                value={a11yConfig.defaultContrast}
                onChange={(e) =>
                  setA11yConfig((c) => ({
                    ...c,
                    defaultContrast: e.target.value as typeof a11yConfig.defaultContrast,
                  }))
                }
                className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                <option value="normal">Contraste par défaut : Normal</option>
                <option value="high">Contraste élevé (N/B)</option>
                <option value="yellow-black">Jaune sur Noir</option>
                <option value="dark">Mode Sombre</option>
                <option value="grayscale">Niveaux de gris</option>
              </select>
            </div>
            <button
              type="button"
              onClick={saveA11ySettings}
              className="px-5 py-2.5 rounded-xl bg-[#02346D] text-white text-sm font-bold cursor-pointer"
            >
              Sauvegarder Accessibilité (`SiteSetting`)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
