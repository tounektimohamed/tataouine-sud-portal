'use client';

import type { LocaleCode } from '@tataouine/shared';
import { Image as ImageIcon, Plus, Sliders, Trash2 } from 'lucide-react';
import { setLocalizedField, type CmsBlockDraft, type SelectionTarget } from './types';

export function PropertyInspector({
  locale,
  blocks,
  selection,
  onUpdateBlock,
  onOpenMediaPicker,
  onClearSelection,
}: {
  locale: LocaleCode;
  blocks: CmsBlockDraft[];
  selection: SelectionTarget | null;
  onUpdateBlock: (index: number, updater: (b: CmsBlockDraft) => CmsBlockDraft) => void;
  onOpenMediaPicker: (blockIndex: number, fieldPath: string) => void;
  onClearSelection: () => void;
}) {
  if (!selection || !blocks[selection.blockIndex]) {
    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-2 text-center text-xs text-slate-500">
        <Sliders className="w-6 h-6 mx-auto text-[#02346D]/40" />
        <div className="font-bold text-[#02346D]">Inspecteur Contextuel</div>
        <p>Cliquez sur un bloc, un bouton, une carte ou une image dans le canevas pour ajuster ses propriétés.</p>
      </div>
    );
  }

  const block = blocks[selection.blockIndex];
  const content = block.contentJson || {};

  // 1. Bouton CTA sélectionné dans HERO_BANNER ou KPI_PRESENTATION
  if (selection.kind === 'cta') {
    const isHero = block.type === 'HERO_BANNER';
    const cta = isHero
      ? content.ctas?.[selection.ctaIndex]
      : { label: content.ctaLabel, href: content.ctaHref, variant: 'primary' };
    if (!cta) return null;

    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="font-extrabold text-xs text-[#02346D]">Propriétés du Bouton CTA</span>
          <button type="button" onClick={onClearSelection} className="text-[11px] text-slate-400 hover:text-slate-700 cursor-pointer">
            Fermer
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-600 mb-1">Libellé ({locale.toUpperCase()})</label>
            <input
              type="text"
              value={cta.label?.[locale] || ''}
              onChange={(e) => {
                const nextLabel = setLocalizedField(cta.label, locale, e.target.value);
                onUpdateBlock(selection.blockIndex, (b) => {
                  if (isHero) {
                    const ctas = [...(b.contentJson.ctas || [])];
                    ctas[selection.ctaIndex] = { ...ctas[selection.ctaIndex], label: nextLabel };
                    return { ...b, contentJson: { ...b.contentJson, ctas } };
                  }
                  return { ...b, contentJson: { ...b.contentJson, ctaLabel: nextLabel } };
                });
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1">Lien de destination (href)</label>
            <input
              type="text"
              value={cta.href || ''}
              onChange={(e) =>
                onUpdateBlock(selection.blockIndex, (b) => {
                  if (isHero) {
                    const ctas = [...(b.contentJson.ctas || [])];
                    ctas[selection.ctaIndex] = { ...ctas[selection.ctaIndex], href: e.target.value };
                    return { ...b, contentJson: { ...b.contentJson, ctas } };
                  }
                  return { ...b, contentJson: { ...b.contentJson, ctaHref: e.target.value } };
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
            />
          </div>

          {isHero && (
            <div>
              <label className="block font-bold text-slate-600 mb-1">Style du bouton</label>
              <select
                value={cta.variant || 'primary'}
                onChange={(e) =>
                  onUpdateBlock(selection.blockIndex, (b) => {
                    const ctas = [...(b.contentJson.ctas || [])];
                    ctas[selection.ctaIndex] = { ...ctas[selection.ctaIndex], variant: e.target.value };
                    return { ...b, contentJson: { ...b.contentJson, ctas } };
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              >
                <option value="primary">Primaire (Jaune Or)</option>
                <option value="secondary">Secondaire (Translucide)</option>
              </select>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. Carte d'Accès Rapide sélectionnée
  if (selection.kind === 'quick_card') {
    const card = content.cards?.[selection.cardIndex];
    if (!card) return null;

    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="font-extrabold text-[#02346D]">Carte Accès Rapide #{selection.cardIndex + 1}</span>
          <button
            type="button"
            onClick={() => {
              onUpdateBlock(selection.blockIndex, (b) => ({
                ...b,
                contentJson: {
                  ...b.contentJson,
                  cards: (b.contentJson.cards || []).filter((_: any, i: number) => i !== selection.cardIndex),
                },
              }));
              onClearSelection();
            }}
            className="text-red-500 hover:text-red-700 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block font-bold text-slate-600 mb-1">Couleur de l'icône</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={card.colorHex || '#0E57CC'}
              onChange={(e) =>
                onUpdateBlock(selection.blockIndex, (b) => {
                  const cards = [...(b.contentJson.cards || [])];
                  cards[selection.cardIndex] = { ...cards[selection.cardIndex], colorHex: e.target.value };
                  return { ...b, contentJson: { ...b.contentJson, cards } };
                })
              }
              className="w-10 h-9 rounded cursor-pointer border border-slate-200"
            />
            <span className="font-mono">{card.colorHex}</span>
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-600 mb-1">Icône Lucide</label>
          <select
            value={card.icon || 'FileText'}
            onChange={(e) =>
              onUpdateBlock(selection.blockIndex, (b) => {
                const cards = [...(b.contentJson.cards || [])];
                cards[selection.cardIndex] = { ...cards[selection.cardIndex], icon: e.target.value };
                return { ...b, contentJson: { ...b.contentJson, cards } };
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          >
            {['FileText', 'Users', 'Megaphone', 'CalendarDays', 'Handshake', 'MessagesSquare', 'Sparkles'].map((ic) => (
              <option key={ic} value={ic}>{ic}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-slate-600 mb-1">Lien cible (href)</label>
          <input
            type="text"
            value={card.href || ''}
            onChange={(e) =>
              onUpdateBlock(selection.blockIndex, (b) => {
                const cards = [...(b.contentJson.cards || [])];
                cards[selection.cardIndex] = { ...cards[selection.cardIndex], href: e.target.value };
                return { ...b, contentJson: { ...b.contentJson, cards } };
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
          />
        </div>
      </div>
    );
  }

  // 3. KPI sélectionné
  if (selection.kind === 'kpi') {
    const kpi = content.kpis?.[selection.kpiIndex];
    if (!kpi) return null;

    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-xs">
        <div className="font-extrabold text-[#02346D] border-b border-slate-100 pb-2">
          Propriétés KPI #{selection.kpiIndex + 1}
        </div>
        <div>
          <label className="block font-bold text-slate-600 mb-1">Valeur affichée</label>
          <input
            type="text"
            value={kpi.value || ''}
            onChange={(e) =>
              onUpdateBlock(selection.blockIndex, (b) => {
                const kpis = [...(b.contentJson.kpis || [])];
                kpis[selection.kpiIndex] = { ...kpis[selection.kpiIndex], value: e.target.value };
                return { ...b, contentJson: { ...b.contentJson, kpis } };
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-600 mb-1">Icône</label>
          <select
            value={kpi.icon || 'Landmark'}
            onChange={(e) =>
              onUpdateBlock(selection.blockIndex, (b) => {
                const kpis = [...(b.contentJson.kpis || [])];
                kpis[selection.kpiIndex] = { ...kpis[selection.kpiIndex], icon: e.target.value };
                return { ...b, contentJson: { ...b.contentJson, kpis } };
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          >
            {['Landmark', 'Map', 'Building2', 'Users', 'BarChart3'].map((ic) => (
              <option key={ic} value={ic}>{ic}</option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  // 4. Inspecteur général du bloc sélectionné
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 text-xs">
      <div className="font-extrabold text-[#02346D] border-b border-slate-100 pb-2">
        Bloc : {block.type}
      </div>

      <div>
        <label className="block font-bold text-slate-600 mb-1">Clé de section (`sectionKey`)</label>
        <input
          type="text"
          value={block.sectionKey}
          onChange={(e) =>
            onUpdateBlock(selection.blockIndex, (b) => ({ ...b, sectionKey: e.target.value }))
          }
          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
        />
      </div>

      <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={block.isVisible}
          onChange={(e) =>
            onUpdateBlock(selection.blockIndex, (b) => ({ ...b, isVisible: e.target.checked }))
          }
        />
        <span>Bloc visible sur le portail public</span>
      </label>

      {block.type === 'HERO_BANNER' && (
        <>
          <button
            type="button"
            onClick={() => onOpenMediaPicker(selection.blockIndex, 'backgroundImageUrl')}
            className="w-full py-2.5 px-3 rounded-xl bg-[#EBF1FC] text-[#02346D] font-bold inline-flex items-center justify-center gap-2 hover:bg-[#dce7fa] cursor-pointer"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Changer l'image de fond Hero</span>
          </button>

          <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(content.showGeometricFrieze)}
              onChange={(e) =>
                onUpdateBlock(selection.blockIndex, (b) => ({
                  ...b,
                  contentJson: { ...b.contentJson, showGeometricFrieze: e.target.checked },
                }))
              }
            />
            <span>Afficher la frise géométrique basse</span>
          </label>

          <button
            type="button"
            onClick={() =>
              onUpdateBlock(selection.blockIndex, (b) => ({
                ...b,
                contentJson: {
                  ...b.contentJson,
                  ctas: [
                    ...(b.contentJson.ctas || []),
                    {
                      label: { ar: 'زر جديد', fr: 'Nouveau bouton', en: 'New button' },
                      href: '/services/complaints',
                      variant: 'secondary',
                    },
                  ],
                },
              }))
            }
            className="w-full py-2 rounded-xl border border-dashed border-[#02346D] text-[#02346D] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Ajouter un bouton CTA
          </button>
        </>
      )}

      {block.type === 'QUICK_ACCESS_GRID' && (
        <button
          type="button"
          onClick={() =>
            onUpdateBlock(selection.blockIndex, (b) => ({
              ...b,
              contentJson: {
                ...b.contentJson,
                cards: [
                  ...(b.contentJson.cards || []),
                  {
                    id: `qc-${Date.now()}`,
                    title: { ar: 'بطاقة جديدة', fr: 'Nouvelle carte', en: 'New card' },
                    href: '/contact',
                    icon: 'FileText',
                    colorHex: '#0E57CC',
                  },
                ],
              },
            }))
          }
          className="w-full py-2 rounded-xl border border-dashed border-[#02346D] text-[#02346D] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Ajouter une carte
        </button>
      )}

      {block.type === 'DATA_TABLE' && (
        <button
          type="button"
          onClick={() =>
            onUpdateBlock(selection.blockIndex, (b) => {
              const colsCount = (b.contentJson.columns || []).length || 2;
              const newRow = Array.from({ length: colsCount }, () => ({
                ar: 'قيمة',
                fr: 'Nouvelle cellule',
                en: 'New cell',
              }));
              return {
                ...b,
                contentJson: {
                  ...b.contentJson,
                  rows: [...(b.contentJson.rows || []), newRow],
                },
              };
            })
          }
          className="w-full py-2 rounded-xl border border-dashed border-[#02346D] text-[#02346D] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Ajouter une ligne au tableau
        </button>
      )}
    </div>
  );
}
