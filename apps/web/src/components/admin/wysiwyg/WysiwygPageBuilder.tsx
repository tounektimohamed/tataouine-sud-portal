'use client';

import { useCallback, useEffect, useState } from 'react';
import type { LocaleCode } from '@tataouine/shared';
import { apiFetch } from '@/lib/api';
import { BlockWrapper } from './BlockWrapper';
import { FloatingToolbar, type FloatingToolbarState } from './FloatingToolbar';
import { LiveCanvasBlock } from './LiveCanvasBlock';
import { MediaPickerModal } from './MediaPickerModal';
import { PropertyInspector } from './PropertyInspector';
import { QuickInsertDivider } from './QuickInsertDivider';
import { RevisionHistoryModal } from './RevisionHistoryModal';
import type { CmsBlockDraft, SelectionTarget, ViewportMode } from './types';
import { ViewportToolbar } from './ViewportToolbar';

export function WysiwygPageBuilder({
  page,
  token,
  initialLocale,
  onSaveBlocks,
  onPublishPage,
  onPageReplaced,
}: {
  page: any;
  token: string;
  initialLocale: LocaleCode;
  onSaveBlocks: (blocks: CmsBlockDraft[], titleJson?: Record<string, string>) => Promise<void>;
  onPublishPage: (pageId: string) => Promise<void>;
  onPageReplaced?: (nextPage: any) => void;
}) {
  const [blocks, setBlocks] = useState<CmsBlockDraft[]>([]);
  const [past, setPast] = useState<CmsBlockDraft[][]>([]);
  const [future, setFuture] = useState<CmsBlockDraft[][]>([]);
  const [titleJson, setTitleJson] = useState<Record<string, string>>({});
  const [editingLocale, setEditingLocale] = useState<LocaleCode>(initialLocale);
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [previewMode, setPreviewMode] = useState(false);
  const [showJsonMode, setShowJsonMode] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [selection, setSelection] = useState<SelectionTarget | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [autosaveLabel, setAutosaveLabel] = useState('');
  const [localDraftAvailable, setLocalDraftAvailable] = useState<any>(null);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [toolbarState, setToolbarState] = useState<FloatingToolbarState | null>(null);
  const [mediaTarget, setMediaTarget] = useState<{ blockIndex: number; fieldPath: string } | null>(null);

  const [liveNews, setLiveNews] = useState<any[]>([]);
  const [liveAgenda, setLiveAgenda] = useState<any[]>([]);
  const [liveDocs, setLiveDocs] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      apiFetch<{ items: any[] }>('/news?limit=3').catch(() => ({ items: [] })),
      apiFetch<{ items: any[] }>('/agenda').catch(() => ({ items: [] })),
      apiFetch<{ items: any[] }>('/documents?limit=10').catch(() => ({ items: [] })),
    ]).then(([n, a, d]) => {
      setLiveNews(n.items || []);
      setLiveAgenda(a.items || []);
      setLiveDocs(d.items || []);
    });
  }, []);

  useEffect(() => {
    if (!page) return;
    const mapped: CmsBlockDraft[] = (page.blocks || []).map((b: any, i: number) => ({
      id: b.id,
      type: b.type,
      sectionKey: b.sectionKey,
      sortOrder: b.sortOrder ?? i + 1,
      isVisible: b.isVisible ?? true,
      contentJson: b.contentJson || {},
      settingsJson: b.settingsJson || {},
    }));
    setBlocks(mapped);
    setPast([]);
    setFuture([]);
    setTitleJson(page.titleJson || { ar: '', fr: '', en: '' });
    setJsonText(JSON.stringify(mapped, null, 2));
    setSelection(null);
    setHasUnsaved(false);
    setAutosaveLabel('');

    const draftKey = `tat_wysiwyg_draft_${page.id}`;
    const rawDraft = localStorage.getItem(draftKey);
    if (rawDraft) {
      try {
        const parsed = JSON.parse(rawDraft);
        if (parsed?.blocks && Array.isArray(parsed.blocks)) {
          setLocalDraftAvailable(parsed);
        }
      } catch {
        setLocalDraftAvailable(null);
      }
    } else {
      setLocalDraftAvailable(null);
    }
  }, [page]);

  // Autosave brouillon local (debounce 1,5 s)
  useEffect(() => {
    if (!page || !hasUnsaved) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          `tat_wysiwyg_draft_${page.id}`,
          JSON.stringify({ blocks, titleJson, savedAt: new Date().toISOString() })
        );
        const now = new Date();
        setAutosaveLabel(
          `Brouillon auto ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
        );
      } catch {
        // ignore quota errors
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [blocks, titleJson, hasUnsaved, page]);

  const applyBlocks = useCallback(
    (next: CmsBlockDraft[], recordHistory = true) => {
      const normalized = next.map((b, idx) => ({ ...b, sortOrder: idx + 1 }));
      if (recordHistory) {
        setPast((p) => [...p.slice(-39), structuredClone(blocks)]);
        setFuture([]);
      }
      setBlocks(normalized);
      setJsonText(JSON.stringify(normalized, null, 2));
      setHasUnsaved(true);
    },
    [blocks]
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setFuture((f) => [structuredClone(blocks), ...f]);
    setPast((p) => p.slice(0, -1));
    setBlocks(previous);
    setJsonText(JSON.stringify(previous, null, 2));
    setHasUnsaved(true);
  }, [past, blocks]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setPast((p) => [...p, structuredClone(blocks)]);
    setFuture((f) => f.slice(1));
    setBlocks(next);
    setJsonText(JSON.stringify(next, null, 2));
    setHasUnsaved(true);
  }, [future, blocks]);

  // Raccourcis clavier Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z hors édition texte native
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      const isEditing =
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        (document.activeElement as HTMLElement)?.isContentEditable;
      if (isEditing) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const updateBlock = (index: number, updater: (b: CmsBlockDraft) => CmsBlockDraft) => {
    applyBlocks(blocks.map((b, i) => (i === index ? updater(b) : b)));
  };

  const moveBlock = (from: number, to: number) => {
    if (to < 0 || to >= blocks.length || from === to) return;
    const copy = [...blocks];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    applyBlocks(copy);
    setSelection({ kind: 'block', blockIndex: to });
  };

  const duplicateBlock = (index: number) => {
    const src = blocks[index];
    const clone: CmsBlockDraft = {
      type: src.type,
      sectionKey: `${src.sectionKey}_copy_${Date.now().toString().slice(-4)}`,
      sortOrder: index + 2,
      isVisible: src.isVisible,
      contentJson: structuredClone(src.contentJson),
      settingsJson: structuredClone(src.settingsJson || {}),
    };
    const copy = [...blocks];
    copy.splice(index + 1, 0, clone);
    applyBlocks(copy);
  };

  const handleDropImageFile = async (file: File, blockIndex: number, fieldPath: string) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiFetch<{ item: { url: string } }>('/media', {
      method: 'POST',
      token,
      body: fd,
    });
    updateBlock(blockIndex, (b) => ({
      ...b,
      contentJson: { ...b.contentJson, [fieldPath]: res.item.url },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payloadBlocks = showJsonMode ? JSON.parse(jsonText) : blocks;
      await onSaveBlocks(payloadBlocks, titleJson);
      localStorage.removeItem(`tat_wysiwyg_draft_${page.id}`);
      setLocalDraftAvailable(null);
      setHasUnsaved(false);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenPreviewLink = async () => {
    const res = await apiFetch<{ slug: string; previewToken: string }>(
      `/pages/${page.id}/preview-token`,
      { method: 'POST', token }
    );
    const path = res.slug === 'home' ? `/${editingLocale}` : `/${editingLocale}/${res.slug}`;
    window.open(`${path}?preview=${res.previewToken}`, '_blank', 'noopener,noreferrer');
  };

  const viewportWidthClass =
    viewport === 'mobile'
      ? 'max-w-[375px] mx-auto shadow-2xl border border-slate-300 rounded-3xl overflow-hidden'
      : viewport === 'tablet'
      ? 'max-w-[768px] mx-auto shadow-xl border border-slate-300 rounded-2xl overflow-hidden'
      : 'w-full';

  return (
    <div className="space-y-4">
      {localDraftAvailable && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <span>
            Un brouillon local non enregistré ({new Date(localDraftAvailable.savedAt).toLocaleString()}) a été trouvé.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                applyBlocks(localDraftAvailable.blocks);
                if (localDraftAvailable.titleJson) setTitleJson(localDraftAvailable.titleJson);
                setLocalDraftAvailable(null);
              }}
              className="px-3 py-1 rounded-lg bg-[#02346D] text-white font-bold cursor-pointer"
            >
              Restaurer le brouillon
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(`tat_wysiwyg_draft_${page.id}`);
                setLocalDraftAvailable(null);
              }}
              className="px-3 py-1 rounded-lg bg-white border border-amber-300 font-bold cursor-pointer"
            >
              Ignorer
            </button>
          </div>
        </div>
      )}

      <ViewportToolbar
        slug={page.slug}
        pageStatus={page.status}
        editingLocale={editingLocale}
        onLocaleChange={setEditingLocale}
        viewport={viewport}
        onViewportChange={setViewport}
        previewMode={previewMode}
        onTogglePreview={() => {
          setPreviewMode((v) => !v);
          setToolbarState(null);
        }}
        showJsonMode={showJsonMode}
        onToggleJsonMode={() => setShowJsonMode((v) => !v)}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenRevisions={() => setRevisionsOpen(true)}
        onOpenPreviewLink={handleOpenPreviewLink}
        autosaveLabel={autosaveLabel}
        saving={saving}
        hasUnsavedChanges={hasUnsaved}
        onSave={handleSave}
        onPublish={() => onPublishPage(page.id)}
      />

      {showJsonMode ? (
        <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
          <div className="text-xs font-bold text-slate-500">
            Mode JSON avancé (strictement synchronisé avec l'API)
          </div>
          <textarea
            rows={22}
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              setHasUnsaved(true);
              try {
                const parsed = JSON.parse(e.target.value);
                if (Array.isArray(parsed)) setBlocks(parsed);
              } catch {
                // saisie JSON en cours
              }
            }}
            className="w-full font-mono text-xs p-4 rounded-xl border border-slate-200 bg-slate-50"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div
            className={previewMode ? 'xl:col-span-12' : 'xl:col-span-9'}
            onClick={() => setSelection(null)}
          >
            <div
              dir={editingLocale === 'ar' ? 'rtl' : 'ltr'}
              className={`bg-[#EBF1FC] min-h-[600px] pb-10 transition-all duration-300 ${viewportWidthClass}`}
            >
              {!previewMode && (
                <div className="bg-white/90 border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-slate-500">
                    Titre ({editingLocale.toUpperCase()}) :
                  </span>
                  <input
                    type="text"
                    value={titleJson[editingLocale] || ''}
                    onChange={(e) => {
                      setTitleJson({ ...titleJson, [editingLocale]: e.target.value });
                      setHasUnsaved(true);
                    }}
                    className="flex-1 min-w-[200px] font-bold text-[#02346D] bg-transparent border-b border-dashed border-slate-300 focus:border-[#02346D] focus:outline-none py-0.5"
                  />
                </div>
              )}

              <QuickInsertDivider
                insertAtIndex={0}
                previewMode={previewMode}
                onInsert={(idx, blk) => {
                  const copy = [...blocks];
                  copy.splice(idx, 0, blk);
                  applyBlocks(copy);
                }}
              />

              {blocks.map((block, idx) => (
                <div key={`${block.sectionKey}-${idx}`}>
                  <BlockWrapper
                    index={idx}
                    total={blocks.length}
                    blockType={block.type}
                    isVisible={block.isVisible}
                    isSelected={selection?.blockIndex === idx}
                    previewMode={previewMode}
                    onSelect={() => setSelection({ kind: 'block', blockIndex: idx })}
                    onMoveUp={() => moveBlock(idx, idx - 1)}
                    onMoveDown={() => moveBlock(idx, idx + 1)}
                    onDuplicate={() => duplicateBlock(idx)}
                    onToggleVisibility={() =>
                      updateBlock(idx, (b) => ({ ...b, isVisible: !b.isVisible }))
                    }
                    onDelete={() => {
                      applyBlocks(blocks.filter((_, i) => i !== idx));
                      setSelection(null);
                    }}
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={() => {}}
                    onDrop={() => {
                      if (dragIndex !== null && dragIndex !== idx) {
                        moveBlock(dragIndex, idx);
                      }
                      setDragIndex(null);
                    }}
                  >
                    <LiveCanvasBlock
                      block={block}
                      blockIndex={idx}
                      locale={editingLocale}
                      previewMode={previewMode}
                      news={liveNews}
                      agenda={liveAgenda}
                      documents={liveDocs}
                      onUpdateContent={(updater) =>
                        updateBlock(idx, (b) => ({ ...b, contentJson: updater(b.contentJson) }))
                      }
                      onSelectTarget={setSelection}
                      onOpenMediaPicker={(fieldPath) => setMediaTarget({ blockIndex: idx, fieldPath })}
                      onDropImageFile={(file, fieldPath) => handleDropImageFile(file, idx, fieldPath)}
                      onShowToolbar={setToolbarState}
                      onHideToolbar={() => setToolbarState(null)}
                    />
                  </BlockWrapper>

                  <QuickInsertDivider
                    insertAtIndex={idx + 1}
                    previewMode={previewMode}
                    onInsert={(insertIdx, blk) => {
                      const copy = [...blocks];
                      copy.splice(insertIdx, 0, blk);
                      applyBlocks(copy);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {!previewMode && (
            <div className="xl:col-span-3 sticky top-24">
              <PropertyInspector
                locale={editingLocale}
                blocks={blocks}
                selection={selection}
                onUpdateBlock={updateBlock}
                onOpenMediaPicker={(blockIndex, fieldPath) => setMediaTarget({ blockIndex, fieldPath })}
                onClearSelection={() => setSelection(null)}
              />
            </div>
          )}
        </div>
      )}

      <FloatingToolbar
        state={previewMode ? null : toolbarState}
        onCommand={(cmd, val) => document.execCommand(cmd, false, val)}
        onAlignChange={(align) => {
          if (!selection) return;
          updateBlock(selection.blockIndex, (b) => ({
            ...b,
            settingsJson: { ...(b.settingsJson || {}), textAlign: align },
          }));
        }}
      />

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        token={token}
        onClose={() => setMediaTarget(null)}
        onSelect={(url) => {
          if (!mediaTarget) return;
          updateBlock(mediaTarget.blockIndex, (b) => ({
            ...b,
            contentJson: { ...b.contentJson, [mediaTarget.fieldPath]: url },
          }));
        }}
      />

      <RevisionHistoryModal
        open={revisionsOpen}
        pageId={page.id}
        token={token}
        onClose={() => setRevisionsOpen(false)}
        onRestored={(restored) => {
          onPageReplaced?.(restored);
        }}
      />
    </div>
  );
}
