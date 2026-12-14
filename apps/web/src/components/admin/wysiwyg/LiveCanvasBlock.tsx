'use client';

import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Building2,
  Calendar,
  CalendarDays,
  Download,
  Droplets,
  FileSpreadsheet,
  FileText,
  Handshake,
  HardHat,
  HelpCircle,
  Image as ImageIcon,
  Landmark,
  Map,
  MapPin,
  Megaphone,
  MessageSquarePlus,
  MessagesSquare,
  Search,
  Smartphone,
  Sparkles,
  Tent,
  Users,
  UsersRound,
  Zap,
} from 'lucide-react';
import { EditableText } from './EditableText';
import type { FloatingToolbarState } from './FloatingToolbar';
import { setLocalizedField, type CmsBlockDraft, type SelectionTarget } from './types';

const ICON_MAP: Record<string, any> = {
  FileText,
  Users,
  Megaphone,
  CalendarDays,
  Handshake,
  MessagesSquare,
  Sparkles,
  Landmark,
  Map,
  Building2,
  BarChart3,
  HardHat,
  Zap,
  Droplets,
  AlertCircle,
  MapPin,
  UsersRound,
  FileSpreadsheet,
  MessageSquarePlus,
};

export function LiveCanvasBlock({
  block,
  blockIndex,
  locale,
  previewMode,
  news = [],
  agenda = [],
  documents = [],
  onUpdateContent,
  onSelectTarget,
  onOpenMediaPicker,
  onDropImageFile,
  onShowToolbar,
  onHideToolbar,
}: {
  block: CmsBlockDraft;
  blockIndex: number;
  locale: LocaleCode;
  previewMode: boolean;
  news?: any[];
  agenda?: any[];
  documents?: any[];
  onUpdateContent: (updater: (content: Record<string, any>) => Record<string, any>) => void;
  onSelectTarget: (target: SelectionTarget) => void;
  onOpenMediaPicker: (fieldPath: string) => void;
  onDropImageFile: (file: File, fieldPath: string) => void;
  onShowToolbar: (state: FloatingToolbarState) => void;
  onHideToolbar: () => void;
}) {
  const c = block.contentJson || {};
  const alignClass =
    block.settingsJson?.textAlign === 'center'
      ? 'text-center'
      : block.settingsJson?.textAlign === 'end'
      ? 'text-end'
      : 'text-start';

  const commitLoc = (field: string, val: string) =>
    onUpdateContent((prev) => ({
      ...prev,
      [field]: setLocalizedField(prev[field], locale, val),
    }));

  switch (block.type) {
    case 'HERO_BANNER': {
      const bgUrl = c.backgroundImageUrl || '/images/hero-tataouine.jpg';
      return (
        <section
          className="relative overflow-hidden"
          onDragOver={(e) => {
            if (!previewMode && e.dataTransfer.types.includes('Files')) e.preventDefault();
          }}
          onDrop={(e) => {
            if (previewMode) return;
            const f = e.dataTransfer.files?.[0];
            if (f && f.type.startsWith('image/')) {
              e.preventDefault();
              e.stopPropagation();
              onDropImageFile(f, 'backgroundImageUrl');
            }
          }}
        >
          <div
            className="relative min-h-[380px] flex items-center bg-cover bg-center"
            style={{ backgroundImage: `url('${bgUrl}')` }}
          >
            <div
              className={`absolute inset-0 ${
                locale === 'ar'
                  ? 'bg-gradient-to-l from-[#02346D]/85 via-[#02346D]/55 to-black/25'
                  : 'bg-gradient-to-r from-[#02346D]/85 via-[#02346D]/55 to-black/25'
              }`}
            />

            {!previewMode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenMediaPicker('backgroundImageUrl');
                }}
                className="absolute bottom-4 end-4 z-30 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white text-[#02346D] text-xs font-bold shadow-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Changer / Déposer image Hero</span>
              </button>
            )}

            <div className={`relative z-10 max-w-[1360px] mx-auto w-full px-6 pt-10 pb-20 ${alignClass}`}>
              <div className="max-w-3xl space-y-4 text-white">
                <EditableText
                  as="div"
                  value={pickLocalized(c.kicker, locale)}
                  onCommit={(v) => commitLoc('kicker', v)}
                  previewMode={previewMode}
                  onShowToolbar={onShowToolbar}
                  onHideToolbar={onHideToolbar}
                  className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs font-semibold text-[#FFE61E]"
                />

                <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight drop-shadow-sm">
                  <EditableText
                    as="span"
                    value={pickLocalized(c.title, locale)}
                    onCommit={(v) => commitLoc('title', v)}
                    previewMode={previewMode}
                    onShowToolbar={onShowToolbar}
                    onHideToolbar={onHideToolbar}
                  />{' '}
                  <EditableText
                    as="span"
                    value={pickLocalized(c.highlightedText, locale)}
                    onCommit={(v) => commitLoc('highlightedText', v)}
                    previewMode={previewMode}
                    onShowToolbar={onShowToolbar}
                    onHideToolbar={onHideToolbar}
                    className="text-[#FFE61E]"
                  />
                </h1>

                <EditableText
                  as="p"
                  value={pickLocalized(c.subtitle, locale)}
                  onCommit={(v) => commitLoc('subtitle', v)}
                  previewMode={previewMode}
                  onShowToolbar={onShowToolbar}
                  onHideToolbar={onHideToolbar}
                  className="text-base sm:text-xl text-white/95 italic font-medium"
                />
                <div className="w-24 h-1 rounded-full bg-[#FFCE20]" />

                <div className="mt-6 max-w-2xl bg-white rounded-full p-1.5 shadow-xl flex items-center gap-2">
                  <div className="ps-4 text-slate-400">
                    <Search className="w-5 h-5" />
                  </div>
                  <EditableText
                    as="div"
                    value={pickLocalized(c.searchPlaceholder, locale)}
                    onCommit={(v) => commitLoc('searchPlaceholder', v)}
                    previewMode={previewMode}
                    onShowToolbar={onShowToolbar}
                    onHideToolbar={onHideToolbar}
                    className="flex-1 text-slate-500 text-sm py-2"
                  />
                  <span className="px-6 py-2.5 rounded-full bg-[#02346D] text-white font-bold text-sm shrink-0">
                    <EditableText
                      as="span"
                      value={pickLocalized(c.searchButtonLabel, locale)}
                      onCommit={(v) => commitLoc('searchButtonLabel', v)}
                      previewMode={previewMode}
                      onShowToolbar={onShowToolbar}
                      onHideToolbar={onHideToolbar}
                    />
                  </span>
                </div>

                {Array.isArray(c.ctas) && c.ctas.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-2">
                    {c.ctas.map((cta: any, ctaIdx: number) => (
                      <div
                        key={ctaIdx}
                        onClick={(e) => {
                          if (!previewMode) {
                            e.stopPropagation();
                            onSelectTarget({ kind: 'cta', blockIndex, ctaIndex: ctaIdx });
                          }
                        }}
                        className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer ${
                          cta.variant === 'primary'
                            ? 'bg-[#FFCE20] text-[#02346D]'
                            : 'bg-white/15 text-white border border-white/30 backdrop-blur-sm'
                        }`}
                      >
                        <EditableText
                          as="span"
                          value={pickLocalized(cta.label, locale)}
                          onCommit={(v) =>
                            onUpdateContent((prev) => {
                              const nextCtas = [...(prev.ctas || [])];
                              nextCtas[ctaIdx] = {
                                ...nextCtas[ctaIdx],
                                label: setLocalizedField(nextCtas[ctaIdx]?.label, locale, v),
                              };
                              return { ...prev, ctas: nextCtas };
                            })
                          }
                          previewMode={previewMode}
                          onShowToolbar={onShowToolbar}
                          onHideToolbar={onHideToolbar}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          {c.showGeometricFrieze && <div className="geometric-frieze" />}
        </section>
      );
    }

    case 'QUICK_ACCESS_GRID': {
      const cards = Array.isArray(c.cards) ? c.cards : [];
      return (
        <section className={`relative z-20 max-w-[1360px] mx-auto px-4 sm:px-6 ${previewMode ? '-mt-12' : 'py-4'}`}>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
            {cards.map((card: any, cardIndex: number) => {
              const IconComp = ICON_MAP[card.icon] || FileText;
              return (
                <div
                  key={card.id || cardIndex}
                  onClick={(e) => {
                    if (!previewMode) {
                      e.stopPropagation();
                      onSelectTarget({ kind: 'quick_card', blockIndex, cardIndex });
                    }
                  }}
                  className="bg-white rounded-2xl p-5 shadow-[0_10px_28px_rgba(2,52,109,0.08)] border border-slate-100 hover:border-[#02346D]/40 transition flex flex-col items-center text-center min-h-[146px] justify-between cursor-pointer"
                >
                  <div
                    className="w-13 h-13 rounded-full flex items-center justify-center text-white shadow-md"
                    style={{ backgroundColor: card.colorHex || '#0E57CC' }}
                  >
                    <IconComp className="w-6 h-6" />
                  </div>
                  <EditableText
                    as="div"
                    value={pickLocalized(card.title, locale)}
                    onCommit={(v) =>
                      onUpdateContent((prev) => {
                        const nextCards = [...(prev.cards || [])];
                        nextCards[cardIndex] = {
                          ...nextCards[cardIndex],
                          title: setLocalizedField(nextCards[cardIndex]?.title, locale, v),
                        };
                        return { ...prev, cards: nextCards };
                      })
                    }
                    previewMode={previewMode}
                    onShowToolbar={onShowToolbar}
                    onHideToolbar={onHideToolbar}
                    className="font-bold text-slate-800 text-sm leading-snug mt-3 px-1"
                  />
                  <div className="self-end mt-2 w-7 h-7 rounded-full bg-[#ECF2FC] text-[#02346D] flex items-center justify-center">
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    case 'NEWS_AGENDA_SPLIT': {
      const firstNews = news[0];
      const nextEvent = agenda[0];
      return (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/70 overflow-hidden flex flex-col">
              <div className="bg-[#02346E] text-white px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 font-bold text-base">
                  <Megaphone className="w-5 h-5 text-[#FFCE20]" />
                  <EditableText
                    as="span"
                    value={pickLocalized(c.newsHeader, locale)}
                    onCommit={(v) => commitLoc('newsHeader', v)}
                    previewMode={previewMode}
                    onShowToolbar={onShowToolbar}
                    onHideToolbar={onHideToolbar}
                  />
                </div>
                <EditableText
                  as="span"
                  value={pickLocalized(c.newsViewAllLabel, locale)}
                  onCommit={(v) => commitLoc('newsViewAllLabel', v)}
                  previewMode={previewMode}
                  onShowToolbar={onShowToolbar}
                  onHideToolbar={onHideToolbar}
                  className="text-xs font-semibold text-blue-100"
                />
              </div>
              <div className="p-5">
                {firstNews ? (
                  <div className="flex flex-col sm:flex-row gap-4">
                    <img src="/images/hero-tataouine.jpg" alt="" className="sm:w-40 h-28 rounded-xl object-cover shrink-0" />
                    <div className="space-y-2">
                      <h3 className="font-bold text-[#02346D] text-sm">{pickLocalized(firstNews.titleJson, locale)}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{pickLocalized(firstNews.excerptJson, locale)}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Aperçu dynamique alimenté par vos actualités publiées.</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/70 overflow-hidden flex flex-col">
              <div className="bg-[#02346E] text-white px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 font-bold text-base">
                  <Calendar className="w-5 h-5 text-[#FFCE20]" />
                  <EditableText
                    as="span"
                    value={pickLocalized(c.agendaHeader, locale)}
                    onCommit={(v) => commitLoc('agendaHeader', v)}
                    previewMode={previewMode}
                    onShowToolbar={onShowToolbar}
                    onHideToolbar={onHideToolbar}
                  />
                </div>
                <EditableText
                  as="span"
                  value={pickLocalized(c.agendaViewAllLabel, locale)}
                  onCommit={(v) => commitLoc('agendaViewAllLabel', v)}
                  previewMode={previewMode}
                  onShowToolbar={onShowToolbar}
                  onHideToolbar={onHideToolbar}
                  className="text-xs font-semibold text-blue-100"
                />
              </div>
              <div className="p-5 flex items-center justify-between gap-4">
                {nextEvent ? (
                  <>
                    <div>
                      <h3 className="font-bold text-[#02346D]">{pickLocalized(nextEvent.titleJson, locale)}</h3>
                      <p className="text-xs text-slate-500 mt-1">{pickLocalized(nextEvent.locationJson, locale)}</p>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-[#EBF1FC] text-[#0E57CC] flex items-center justify-center shrink-0">
                      <Tent className="w-8 h-8" />
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">Aperçu dynamique de l'Agenda Communal.</p>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case 'KPI_PRESENTATION': {
      const kpis = Array.isArray(c.kpis) ? c.kpis : [];
      return (
        <section className={`max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 ${alignClass}`}>
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-slate-200/70 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <EditableText
                as="h2"
                value={pickLocalized(c.title, locale)}
                onCommit={(v) => commitLoc('title', v)}
                previewMode={previewMode}
                onShowToolbar={onShowToolbar}
                onHideToolbar={onHideToolbar}
                className="text-2xl sm:text-3xl font-extrabold text-[#02346D] leading-snug"
              />
              <EditableText
                as="p"
                value={pickLocalized(c.description, locale)}
                onCommit={(v) => commitLoc('description', v)}
                previewMode={previewMode}
                onShowToolbar={onShowToolbar}
                onHideToolbar={onHideToolbar}
                className="text-sm text-slate-600 leading-relaxed"
              />
              <div
                onClick={(e) => {
                  if (!previewMode) {
                    e.stopPropagation();
                    onSelectTarget({ kind: 'cta', blockIndex, ctaIndex: 0 });
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#02346D] text-white text-sm font-bold cursor-pointer"
              >
                <EditableText
                  as="span"
                  value={pickLocalized(c.ctaLabel, locale)}
                  onCommit={(v) => commitLoc('ctaLabel', v)}
                  previewMode={previewMode}
                  onShowToolbar={onShowToolbar}
                  onHideToolbar={onHideToolbar}
                />
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 gap-4">
              {kpis.map((kpi: any, kpiIndex: number) => {
                const IconComp = ICON_MAP[kpi.icon] || BarChart3;
                return (
                  <div
                    key={kpi.key || kpiIndex}
                    onClick={(e) => {
                      if (!previewMode) {
                        e.stopPropagation();
                        onSelectTarget({ kind: 'kpi', blockIndex, kpiIndex });
                      }
                    }}
                    className="rounded-2xl bg-[#EBF1FC]/80 border border-[#02346D]/10 p-5 flex flex-col justify-between gap-3 cursor-pointer hover:border-[#02346D]"
                  >
                    <div className="flex items-center justify-between">
                      <EditableText
                        as="span"
                        value={pickLocalized(kpi.label, locale)}
                        onCommit={(v) =>
                          onUpdateContent((prev) => {
                            const nextKpis = [...(prev.kpis || [])];
                            nextKpis[kpiIndex] = {
                              ...nextKpis[kpiIndex],
                              label: setLocalizedField(nextKpis[kpiIndex]?.label, locale, v),
                            };
                            return { ...prev, kpis: nextKpis };
                          })
                        }
                        previewMode={previewMode}
                        onShowToolbar={onShowToolbar}
                        onHideToolbar={onHideToolbar}
                        className="text-xs font-bold text-slate-600"
                      />
                      <div className="w-9 h-9 rounded-xl bg-[#02346D] text-[#FFCE20] flex items-center justify-center">
                        <IconComp className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="text-base font-extrabold text-[#02346D] break-words">{kpi.value}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case 'DOCS_SHOWCASE': {
      const codes: string[] = Array.isArray(c.categoryCodes) ? c.categoryCodes : [];
      const featured = (codes.length > 0 ? codes.map((cd) => documents.find((d) => d.category?.code === cd)).filter(Boolean) : documents).slice(0, 4);
      return (
        <section className={`max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 ${alignClass}`}>
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <EditableText
                as="h2"
                value={pickLocalized(c.title, locale)}
                onCommit={(v) => commitLoc('title', v)}
                previewMode={previewMode}
                onShowToolbar={onShowToolbar}
                onHideToolbar={onHideToolbar}
                className="text-2xl font-extrabold text-[#02346D]"
              />
              {c.subtitle && (
                <EditableText
                  as="p"
                  value={pickLocalized(c.subtitle, locale)}
                  onCommit={(v) => commitLoc('subtitle', v)}
                  previewMode={previewMode}
                  onShowToolbar={onShowToolbar}
                  onHideToolbar={onHideToolbar}
                  className="text-sm text-slate-600 mt-1"
                />
              )}
            </div>
            <EditableText
              as="span"
              value={pickLocalized(c.viewAllLabel, locale)}
              onCommit={(v) => commitLoc('viewAllLabel', v)}
              previewMode={previewMode}
              onShowToolbar={onShowToolbar}
              onHideToolbar={onHideToolbar}
              className="text-sm font-bold text-[#02346D]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((doc: any) => (
              <div key={doc.id} className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 text-[11px] font-bold">PDF · {doc.fiscalYear}</span>
                  <div className="font-bold text-sm text-slate-900">{pickLocalized(doc.titleJson, locale)}</div>
                </div>
                <span className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-bold">
                  <Download className="w-3.5 h-3.5" /> PDF
                </span>
              </div>
            ))}
          </div>
        </section>
      );
    }

    case 'ONLINE_SERVICES': {
      const services = Array.isArray(c.services) ? c.services : [];
      return (
        <section className={`max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 ${alignClass}`}>
          <div className="bg-gradient-to-br from-[#02346D] to-[#00448E] rounded-3xl p-6 sm:p-10 text-white shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <EditableText
                  as="h2"
                  value={pickLocalized(c.title, locale)}
                  onCommit={(v) => commitLoc('title', v)}
                  previewMode={previewMode}
                  onShowToolbar={onShowToolbar}
                  onHideToolbar={onHideToolbar}
                  className="text-2xl font-extrabold"
                />
                {c.subtitle && (
                  <EditableText
                    as="p"
                    value={pickLocalized(c.subtitle, locale)}
                    onCommit={(v) => commitLoc('subtitle', v)}
                    previewMode={previewMode}
                    onShowToolbar={onShowToolbar}
                    onHideToolbar={onHideToolbar}
                    className="text-sm text-blue-100 mt-1"
                  />
                )}
              </div>
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFCE20] text-[#02346D] text-xs font-extrabold">
                <HelpCircle className="w-4 h-4" />
                <EditableText
                  as="span"
                  value={pickLocalized(c.helpLabel, locale)}
                  onCommit={(v) => commitLoc('helpLabel', v)}
                  previewMode={previewMode}
                  onShowToolbar={onShowToolbar}
                  onHideToolbar={onHideToolbar}
                />
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {services.map((srv: any, sIdx: number) => {
                const IconComp = ICON_MAP[srv.icon] || HardHat;
                return (
                  <div key={sIdx} className="bg-white/10 border border-white/15 rounded-2xl p-5 space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-[#FFCE20] text-[#02346D] flex items-center justify-center">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <EditableText
                      as="h3"
                      value={pickLocalized(srv.title, locale)}
                      onCommit={(v) =>
                        onUpdateContent((prev) => {
                          const nextS = [...(prev.services || [])];
                          nextS[sIdx] = { ...nextS[sIdx], title: setLocalizedField(nextS[sIdx]?.title, locale, v) };
                          return { ...prev, services: nextS };
                        })
                      }
                      previewMode={previewMode}
                      onShowToolbar={onShowToolbar}
                      onHideToolbar={onHideToolbar}
                      className="font-bold text-sm"
                    />
                    <EditableText
                      as="p"
                      value={pickLocalized(srv.subtitle, locale)}
                      onCommit={(v) =>
                        onUpdateContent((prev) => {
                          const nextS = [...(prev.services || [])];
                          nextS[sIdx] = { ...nextS[sIdx], subtitle: setLocalizedField(nextS[sIdx]?.subtitle, locale, v) };
                          return { ...prev, services: nextS };
                        })
                      }
                      previewMode={previewMode}
                      onShowToolbar={onShowToolbar}
                      onHideToolbar={onHideToolbar}
                      className="text-xs opacity-80"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case 'SPACES_MOBILE_BANNER': {
      const spaces = Array.isArray(c.spaces) ? c.spaces : [];
      const mobile = c.mobileApp || {};
      return (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200">
              <EditableText
                as="h2"
                value={pickLocalized(c.spacesTitle, locale)}
                onCommit={(v) => commitLoc('spacesTitle', v)}
                previewMode={previewMode}
                onShowToolbar={onShowToolbar}
                onHideToolbar={onHideToolbar}
                className="text-xl font-extrabold text-[#02346D] mb-4"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {spaces.map((sp: any, spIdx: number) => {
                  const IconComp = ICON_MAP[sp.icon] || UsersRound;
                  return (
                    <div key={spIdx} className="p-4 rounded-2xl bg-[#EBF1FC]/70 flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#02346D] text-white flex items-center justify-center shrink-0">
                        <IconComp className="w-5 h-5" />
                      </div>
                      <div>
                        <EditableText
                          as="div"
                          value={pickLocalized(sp.title, locale)}
                          onCommit={(v) =>
                            onUpdateContent((prev) => {
                              const next = [...(prev.spaces || [])];
                              next[spIdx] = { ...next[spIdx], title: setLocalizedField(next[spIdx]?.title, locale, v) };
                              return { ...prev, spaces: next };
                            })
                          }
                          previewMode={previewMode}
                          onShowToolbar={onShowToolbar}
                          onHideToolbar={onHideToolbar}
                          className="font-bold text-sm text-[#02346D]"
                        />
                        <EditableText
                          as="div"
                          value={pickLocalized(sp.description, locale)}
                          onCommit={(v) =>
                            onUpdateContent((prev) => {
                              const next = [...(prev.spaces || [])];
                              next[spIdx] = { ...next[spIdx], description: setLocalizedField(next[spIdx]?.description, locale, v) };
                              return { ...prev, spaces: next };
                            })
                          }
                          previewMode={previewMode}
                          onShowToolbar={onShowToolbar}
                          onHideToolbar={onHideToolbar}
                          className="text-xs text-slate-600 mt-0.5"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="lg:col-span-4 bg-gradient-to-br from-[#FFCE20] to-[#f4b800] rounded-3xl p-6 text-[#02346D] space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#02346D] text-white flex items-center justify-center">
                <Smartphone className="w-6 h-6" />
              </div>
              <EditableText
                as="h3"
                value={pickLocalized(mobile.title, locale)}
                onCommit={(v) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    mobileApp: { ...prev.mobileApp, title: setLocalizedField(prev.mobileApp?.title, locale, v) },
                  }))
                }
                previewMode={previewMode}
                onShowToolbar={onShowToolbar}
                onHideToolbar={onHideToolbar}
                className="text-xl font-extrabold"
              />
              <EditableText
                as="p"
                value={pickLocalized(mobile.subtitle, locale)}
                onCommit={(v) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    mobileApp: { ...prev.mobileApp, subtitle: setLocalizedField(prev.mobileApp?.subtitle, locale, v) },
                  }))
                }
                previewMode={previewMode}
                onShowToolbar={onShowToolbar}
                onHideToolbar={onHideToolbar}
                className="text-xs font-medium"
              />
            </div>
          </div>
        </section>
      );
    }

    case 'RICH_TEXT':
      return (
        <div className={`max-w-[1360px] mx-auto px-4 sm:px-6 pt-4 ${alignClass}`}>
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
            {c.title && (
              <EditableText
                as="h2"
                value={pickLocalized(c.title, locale)}
                onCommit={(v) => commitLoc('title', v)}
                previewMode={previewMode}
                onShowToolbar={onShowToolbar}
                onHideToolbar={onHideToolbar}
                className="text-xl font-extrabold text-[#02346D]"
              />
            )}
            <EditableText
              as="div"
              allowRich
              value={pickLocalized(c.body, locale)}
              onCommit={(v) => commitLoc('body', v)}
              previewMode={previewMode}
              onShowToolbar={onShowToolbar}
              onHideToolbar={onHideToolbar}
              className="prose prose-slate max-w-none whitespace-pre-line text-sm sm:text-base text-slate-700 leading-relaxed"
            />
          </div>
        </div>
      );

    case 'DATA_TABLE':
      return (
        <div className={`max-w-[1360px] mx-auto px-4 sm:px-6 pt-4 ${alignClass}`}>
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4 overflow-x-auto">
            {c.title && (
              <EditableText
                as="h2"
                value={pickLocalized(c.title, locale)}
                onCommit={(v) => commitLoc('title', v)}
                previewMode={previewMode}
                onShowToolbar={onShowToolbar}
                onHideToolbar={onHideToolbar}
                className="text-xl font-extrabold text-[#02346D]"
              />
            )}
            <table className="w-full text-sm text-start border-collapse">
              <thead>
                <tr className="bg-[#02346D] text-white">
                  {(c.columns || []).map((col: any, cIdx: number) => (
                    <th key={cIdx} className="px-4 py-3 text-start font-bold">
                      <EditableText
                        as="span"
                        value={pickLocalized(col, locale)}
                        onCommit={(v) =>
                          onUpdateContent((prev) => {
                            const cols = [...(prev.columns || [])];
                            cols[cIdx] = setLocalizedField(cols[cIdx], locale, v);
                            return { ...prev, columns: cols };
                          })
                        }
                        previewMode={previewMode}
                        onShowToolbar={onShowToolbar}
                        onHideToolbar={onHideToolbar}
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(c.rows || []).map((row: any[], rIdx: number) => (
                  <tr key={rIdx} className="border-b border-slate-100 even:bg-[#EBF1FC]/40">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-3 text-slate-700 font-medium">
                        <EditableText
                          as="span"
                          value={pickLocalized(cell, locale)}
                          onCommit={(v) =>
                            onUpdateContent((prev) => {
                              const rows = [...(prev.rows || [])];
                              const targetRow = [...rows[rIdx]];
                              targetRow[cIdx] = setLocalizedField(targetRow[cIdx], locale, v);
                              rows[rIdx] = targetRow;
                              return { ...prev, rows };
                            })
                          }
                          previewMode={previewMode}
                          onShowToolbar={onShowToolbar}
                          onHideToolbar={onHideToolbar}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

    default:
      return (
        <div className="max-w-[1360px] mx-auto px-6 py-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 text-xs text-slate-600">
            Bloc personnalisé : <strong>{block.type}</strong>
          </div>
        </div>
      );
  }
}
