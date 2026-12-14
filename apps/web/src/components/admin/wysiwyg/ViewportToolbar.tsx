'use client';

import type { LocaleCode } from '@tataouine/shared';
import {
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  Laptop,
  Redo2,
  Save,
  Send,
  Smartphone,
  Tablet,
  Undo2,
} from 'lucide-react';
import type { ViewportMode } from './types';

export function ViewportToolbar({
  slug,
  pageStatus,
  editingLocale,
  onLocaleChange,
  viewport,
  onViewportChange,
  previewMode,
  onTogglePreview,
  showJsonMode,
  onToggleJsonMode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenRevisions,
  onOpenPreviewLink,
  autosaveLabel,
  saving,
  hasUnsavedChanges,
  onSave,
  onPublish,
}: {
  slug: string;
  pageStatus: string;
  editingLocale: LocaleCode;
  onLocaleChange: (loc: LocaleCode) => void;
  viewport: ViewportMode;
  onViewportChange: (v: ViewportMode) => void;
  previewMode: boolean;
  onTogglePreview: () => void;
  showJsonMode: boolean;
  onToggleJsonMode: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenRevisions: () => void;
  onOpenPreviewLink: () => void;
  autosaveLabel?: string;
  saving: boolean;
  hasUnsavedChanges: boolean;
  onSave: () => void;
  onPublish: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2">
        <span className="px-2.5 py-1 rounded-lg bg-[#EBF1FC] text-[#02346D] font-mono text-xs font-bold">
          /{slug}
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
            pageStatus === 'PUBLISHED'
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          {pageStatus}
        </span>
        {hasUnsavedChanges && (
          <span className="text-[11px] font-bold text-amber-600">• Modifié</span>
        )}
        {autosaveLabel && (
          <span className="hidden sm:inline text-[11px] text-slate-400">{autosaveLabel}</span>
        )}
      </div>

      {/* Undo / Redo */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          title="Annuler (Ctrl+Z)"
          className="p-1.5 rounded-lg text-slate-700 hover:bg-white disabled:opacity-30 cursor-pointer"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={!canRedo}
          onClick={onRedo}
          title="Rétablir (Ctrl+Y)"
          className="p-1.5 rounded-lg text-slate-700 hover:bg-white disabled:opacity-30 cursor-pointer"
        >
          <Redo2 className="w-4 h-4" />
        </button>
      </div>

      {/* Langue d'édition */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
        {(['fr', 'ar', 'en'] as const).map((loc) => (
          <button
            key={loc}
            type="button"
            onClick={() => onLocaleChange(loc)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase cursor-pointer transition ${
              editingLocale === loc ? 'bg-[#02346D] text-white' : 'text-slate-600 hover:text-[#02346D]'
            }`}
          >
            {loc}
          </button>
        ))}
      </div>

      {/* Contrôles Viewport */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => onViewportChange('desktop')}
          title="Desktop (100%)"
          className={`p-1.5 rounded-lg cursor-pointer transition ${
            viewport === 'desktop' ? 'bg-white text-[#02346D] shadow-xs' : 'text-slate-500'
          }`}
        >
          <Laptop className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onViewportChange('tablet')}
          title="Tablette (768px)"
          className={`p-1.5 rounded-lg cursor-pointer transition ${
            viewport === 'tablet' ? 'bg-white text-[#02346D] shadow-xs' : 'text-slate-500'
          }`}
        >
          <Tablet className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onViewportChange('mobile')}
          title="Mobile (375px)"
          className={`p-1.5 rounded-lg cursor-pointer transition ${
            viewport === 'mobile' ? 'bg-white text-[#02346D] shadow-xs' : 'text-slate-500'
          }`}
        >
          <Smartphone className="w-4 h-4" />
        </button>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenRevisions}
          title="Historique des révisions"
          className="px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <History className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Historique</span>
        </button>

        <button
          type="button"
          onClick={onOpenPreviewLink}
          title="Ouvrir l'aperçu pré-publication"
          className="px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Lien Aperçu</span>
        </button>

        <button
          type="button"
          onClick={onTogglePreview}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 border cursor-pointer transition ${
            previewMode
              ? 'bg-[#FFCE20] border-[#FFCE20] text-[#02346D]'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {previewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{previewMode ? 'Éditer' : 'Aperçu'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleJsonMode}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 border cursor-pointer transition ${
            showJsonMode
              ? 'bg-slate-800 border-slate-800 text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>JSON</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="px-3.5 py-1.5 rounded-xl bg-[#02346D] text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-[#012550] disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? '...' : 'Enregistrer'}</span>
        </button>

        <button
          type="button"
          onClick={onPublish}
          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-emerald-700 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Publier</span>
        </button>
      </div>
    </div>
  );
}
