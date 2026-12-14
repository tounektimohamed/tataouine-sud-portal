'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { LocaleCode } from '@tataouine/shared';
import {
  Accessibility,
  Contrast,
  EyeOff,
  Highlighter,
  ImageOff,
  MousePointer,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Space,
  Square,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import { useA11ySettings } from './A11yContext';
import type { A11yContrastMode, CmsA11yConfig } from './types';

const LABELS: Record<
  LocaleCode,
  {
    openBtn: string;
    title: string;
    subtitle: string;
    close: string;
    textSize: string;
    decrease: string;
    resetSize: string;
    increase: string;
    contrast: string;
    contrastNormal: string;
    contrastHigh: string;
    contrastYellow: string;
    contrastDark: string;
    contrastGray: string;
    options: string;
    spacing: string;
    readableFont: string;
    highlightLinks: string;
    bigCursor: string;
    hideImages: string;
    stopAnimations: string;
    readingGuide: string;
    speechTitle: string;
    speechHint: string;
    speechPlay: string;
    speechPause: string;
    speechStop: string;
    speechUnsupported: string;
    resetAll: string;
  }
> = {
  fr: {
    openBtn: 'Ouvrir le panneau d’accessibilité',
    title: 'Accessibilité',
    subtitle: 'Adaptez l’affichage à votre confort de lecture',
    close: 'Fermer le panneau',
    textSize: 'Taille du texte',
    decrease: 'Réduire (A-)',
    resetSize: 'Normal (A)',
    increase: 'Agrandir (A+)',
    contrast: 'Contraste & Couleurs',
    contrastNormal: 'Normal',
    contrastHigh: 'Contraste élevé',
    contrastYellow: 'Jaune / Noir',
    contrastDark: 'Mode sombre',
    contrastGray: 'Niveaux de gris',
    options: 'Confort de lecture',
    spacing: 'Espacement agrandi',
    readableFont: 'Police très lisible',
    highlightLinks: 'Souligner liens & titres',
    bigCursor: 'Curseur & focus agrandis',
    hideImages: 'Masquer les images',
    stopAnimations: 'Arrêter les animations',
    readingGuide: 'Règle de lecture',
    speechTitle: 'Lecture à voix haute',
    speechHint: 'Lit le texte sélectionné ou la page entière',
    speechPlay: 'Lire',
    speechPause: 'Pause',
    speechStop: 'Arrêter',
    speechUnsupported: 'Synthèse vocale non prise en charge par ce navigateur.',
    resetAll: 'Réinitialiser tout',
  },
  ar: {
    openBtn: 'فتح لوحة إمكانية الوصول',
    title: 'إمكانية الوصول',
    subtitle: 'خصّص العرض لراحة القراءة',
    close: 'إغلاق اللوحة',
    textSize: 'حجم الخط',
    decrease: 'تصغير (أ-)',
    resetSize: 'عادي (أ)',
    increase: 'تكبير (أ+)',
    contrast: 'التباين والألوان',
    contrastNormal: 'عادي',
    contrastHigh: 'تباين عالٍ',
    contrastYellow: 'أصفر على أسود',
    contrastDark: 'الوضع الداكن',
    contrastGray: 'تدرج رمادي',
    options: 'راحة القراءة',
    spacing: 'تباعد أكبر للنص',
    readableFont: 'خط واضح وسهل القراءة',
    highlightLinks: 'تسطير الروابط والعناوين',
    bigCursor: 'مؤشر وتركيز أكبر',
    hideImages: 'إخفاء الصور',
    stopAnimations: 'إيقاف الحركات',
    readingGuide: 'مسطرة القراءة',
    speechTitle: 'القراءة الصوتية',
    speechHint: 'قراءة النص المحدد أو الصفحة كاملة',
    speechPlay: 'استماع',
    speechPause: 'إيقاف مؤقت',
    speechStop: 'إيقاف',
    speechUnsupported: 'القراءة الصوتية غير مدعومة في هذا المتصفح.',
    resetAll: 'إعادة ضبط الكل',
  },
  en: {
    openBtn: 'Open accessibility panel',
    title: 'Accessibility',
    subtitle: 'Customize display for comfortable reading',
    close: 'Close panel',
    textSize: 'Text Size',
    decrease: 'Smaller (A-)',
    resetSize: 'Default (A)',
    increase: 'Larger (A+)',
    contrast: 'Contrast & Colors',
    contrastNormal: 'Normal',
    contrastHigh: 'High Contrast',
    contrastYellow: 'Yellow on Black',
    contrastDark: 'Dark Mode',
    contrastGray: 'Grayscale',
    options: 'Reading Comfort',
    spacing: 'Increased Spacing',
    readableFont: 'Readable Font',
    highlightLinks: 'Underline Links & Headings',
    bigCursor: 'Large Cursor & Focus',
    hideImages: 'Hide Images',
    stopAnimations: 'Stop Animations',
    readingGuide: 'Reading Guide',
    speechTitle: 'Read Aloud',
    speechHint: 'Reads selected text or the main page',
    speechPlay: 'Read',
    speechPause: 'Pause',
    speechStop: 'Stop',
    speechUnsupported: 'Speech synthesis is not supported in this browser.',
    resetAll: 'Reset All',
  },
};

export function AccessibilityWidget({
  locale,
  config,
}: {
  locale: LocaleCode;
  config?: Partial<CmsA11yConfig>;
}) {
  const pathname = usePathname() || '';
  const { settings, updateSetting, increaseFont, decreaseFont, resetFont, resetAll } =
    useA11ySettings();

  const [open, setOpen] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speakingState, setSpeakingState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [guideY, setGuideY] = useState<number>(260);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const t = LABELS[locale] || LABELS.fr;
  const isRtl = locale === 'ar';
  const isAdminRoute = pathname.includes('/admin');
  const isEnabled = config?.enabled !== false && !isAdminRoute;

  useEffect(() => {
    setSpeechSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Règle de lecture : suit la position verticale du pointeur/doigt
  useEffect(() => {
    if (!settings.readingGuide || !isEnabled) return;
    const onMove = (e: MouseEvent) => setGuideY(e.clientY);
    const onTouch = (e: TouchEvent) => {
      if (e.touches[0]) setGuideY(e.touches[0].clientY);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onTouch);
    };
  }, [settings.readingGuide, isEnabled]);

  // Piégeage du focus + touche Échap dans le panneau
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusables = dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    focusables[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!isEnabled) return null;

  const activeCount =
    (settings.fontScale !== 100 ? 1 : 0) +
    (settings.contrast !== 'normal' ? 1 : 0) +
    (settings.spacing ? 1 : 0) +
    (settings.readableFont ? 1 : 0) +
    (settings.highlightLinksHeadings ? 1 : 0) +
    (settings.bigCursorAndFocus ? 1 : 0) +
    (settings.hideImages ? 1 : 0) +
    (settings.stopAnimations ? 1 : 0) +
    (settings.readingGuide ? 1 : 0);

  const handlePlaySpeech = () => {
    if (!speechSupported) return;
    const synth = window.speechSynthesis;
    if (speakingState === 'paused') {
      synth.resume();
      setSpeakingState('playing');
      return;
    }
    synth.cancel();
    const selected = window.getSelection()?.toString().trim();
    const mainText = document.querySelector('main')?.innerText || document.body.innerText || '';
    const textToRead = (selected || mainText).slice(0, 6000);
    if (!textToRead) return;

    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = locale === 'ar' ? 'ar-TN' : locale === 'en' ? 'en-US' : 'fr-FR';
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingState('idle');
    utterance.onerror = () => setSpeakingState('idle');
    synth.speak(utterance);
    setSpeakingState('playing');
  };

  const handlePauseSpeech = () => {
    if (!speechSupported) return;
    window.speechSynthesis.pause();
    setSpeakingState('paused');
  };

  const handleStopSpeech = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    setSpeakingState('idle');
  };

  const contrastOptions: { id: A11yContrastMode; label: string }[] = [
    { id: 'normal', label: t.contrastNormal },
    { id: 'high', label: t.contrastHigh },
    { id: 'yellow-black', label: t.contrastYellow },
    { id: 'dark', label: t.contrastDark },
    { id: 'grayscale', label: t.contrastGray },
  ];

  const toggleItems: {
    key: keyof Omit<typeof settings, 'fontScale' | 'contrast'>;
    label: string;
    icon: typeof Space;
    hidden?: boolean;
  }[] = [
    { key: 'spacing', label: t.spacing, icon: Space },
    { key: 'readableFont', label: t.readableFont, icon: Type },
    { key: 'highlightLinksHeadings', label: t.highlightLinks, icon: Highlighter },
    { key: 'bigCursorAndFocus', label: t.bigCursor, icon: MousePointer },
    { key: 'hideImages', label: t.hideImages, icon: ImageOff },
    { key: 'stopAnimations', label: t.stopAnimations, icon: EyeOff },
    {
      key: 'readingGuide',
      label: t.readingGuide,
      icon: Ruler,
      hidden: config?.enableReadingGuide === false,
    },
  ];

  return (
    <>
      {/* Règle de lecture optionnelle */}
      {settings.readingGuide && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 z-[9990] pointer-events-none"
          style={{ top: Math.max(0, guideY - 22) }}
        >
          <div className="h-11 bg-[#FFCE20]/20 border-y-2 border-[#02346D] shadow-sm" />
        </div>
      )}

      {/* Bouton flottant fixe (droite en LTR, gauche en RTL) */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.openBtn}
        aria-expanded={open}
        aria-haspopup="dialog"
        data-a11y-widget-trigger="true"
        className="fixed bottom-5 end-4 z-[9995] w-14 h-14 min-w-[56px] min-h-[56px] rounded-full bg-[#02346D] hover:bg-[#012550] text-white border-2 border-[#FFCE20] shadow-xl flex items-center justify-center cursor-pointer transition-transform focus-visible:outline-4 focus-visible:outline-[#FFCE20]"
      >
        <Accessibility className="w-7 h-7" aria-hidden="true" />
        {activeCount > 0 && (
          <span className="absolute -top-1 -end-1 w-6 h-6 rounded-full bg-[#FFCE20] text-[#02346D] text-xs font-extrabold flex items-center justify-center border border-[#02346D]">
            {activeCount}
          </span>
        )}
      </button>

      {/* Panneau latéral d'accessibilité */}
      {open && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-900/50 backdrop-blur-[1px] flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="a11y-dialog-title"
            dir={isRtl ? 'rtl' : 'ltr'}
            data-a11y-widget-panel="true"
            className="w-full max-w-md h-full bg-white text-slate-900 shadow-2xl border-s border-slate-200 flex flex-col overflow-hidden"
          >
            {/* En-tête */}
            <div className="bg-[#02346D] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Accessibility className="w-6 h-6 text-[#FFCE20]" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="a11y-dialog-title" className="text-lg font-extrabold leading-tight">
                    {t.title}
                  </h2>
                  <p className="text-xs text-blue-100">{t.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label={t.close}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>

            {/* Corps scrollable */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Taille du texte */}
              <section aria-labelledby="a11y-size-heading" className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 id="a11y-size-heading" className="text-sm font-extrabold text-[#02346D]">
                    {t.textSize}
                  </h3>
                  <span className="px-2.5 py-1 rounded-lg bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold">
                    {settings.fontScale}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={decreaseFont}
                    disabled={settings.fontScale <= 100}
                    className="min-h-[48px] px-3 py-2 rounded-xl border-2 border-slate-200 hover:border-[#02346D] disabled:opacity-40 font-extrabold text-sm cursor-pointer"
                  >
                    {t.decrease}
                  </button>
                  <button
                    type="button"
                    onClick={resetFont}
                    className="min-h-[48px] px-3 py-2 rounded-xl border-2 border-slate-200 hover:border-[#02346D] font-extrabold text-sm cursor-pointer"
                  >
                    {t.resetSize}
                  </button>
                  <button
                    type="button"
                    onClick={increaseFont}
                    disabled={settings.fontScale >= 200}
                    className="min-h-[48px] px-3 py-2 rounded-xl border-2 border-slate-200 hover:border-[#02346D] disabled:opacity-40 font-extrabold text-sm cursor-pointer"
                  >
                    {t.increase}
                  </button>
                </div>
              </section>

              {/* Contraste & Couleurs */}
              <section aria-labelledby="a11y-contrast-heading" className="space-y-3">
                <h3
                  id="a11y-contrast-heading"
                  className="text-sm font-extrabold text-[#02346D] flex items-center gap-2"
                >
                  <Contrast className="w-4 h-4" aria-hidden="true" />
                  <span>{t.contrast}</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {contrastOptions.map((opt) => {
                    const active = settings.contrast === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSetting('contrast', opt.id)}
                        aria-pressed={active}
                        className={`min-h-[48px] px-3 py-2.5 rounded-xl border-2 text-sm font-bold text-start cursor-pointer transition ${
                          active
                            ? 'bg-[#02346D] border-[#02346D] text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-[#02346D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Options de confort */}
              <section aria-labelledby="a11y-options-heading" className="space-y-3">
                <h3 id="a11y-options-heading" className="text-sm font-extrabold text-[#02346D]">
                  {t.options}
                </h3>
                <div className="grid grid-cols-1 gap-2.5">
                  {toggleItems
                    .filter((item) => !item.hidden)
                    .map((item) => {
                      const Icon = item.icon;
                      const active = settings[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => updateSetting(item.key, !active)}
                          aria-pressed={active}
                          className={`min-h-[52px] px-4 py-3 rounded-xl border-2 flex items-center justify-between gap-3 text-sm font-bold cursor-pointer transition ${
                            active
                              ? 'bg-[#02346D] border-[#02346D] text-white'
                              : 'bg-white border-slate-200 text-slate-800 hover:border-[#02346D]'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                              active ? 'bg-[#FFCE20] text-[#02346D]' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {active ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </section>

              {/* Lecture à voix haute */}
              {config?.enableSpeech !== false && (
                <section
                  aria-labelledby="a11y-speech-heading"
                  className="p-4 rounded-2xl bg-[#EBF1FC] border border-blue-200 space-y-3"
                >
                  <div>
                    <h3
                      id="a11y-speech-heading"
                      className="text-sm font-extrabold text-[#02346D] flex items-center gap-2"
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                      <span>{t.speechTitle}</span>
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{t.speechHint}</p>
                  </div>
                  {speechSupported ? (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={handlePlaySpeech}
                        className="min-h-[46px] px-3 py-2 rounded-xl bg-[#02346D] hover:bg-[#012550] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>{t.speechPlay}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePauseSpeech}
                        disabled={speakingState !== 'playing'}
                        className="min-h-[46px] px-3 py-2 rounded-xl bg-white border border-slate-300 disabled:opacity-40 text-slate-800 text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>{t.speechPause}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleStopSpeech}
                        disabled={speakingState === 'idle'}
                        className="min-h-[46px] px-3 py-2 rounded-xl bg-white border border-slate-300 disabled:opacity-40 text-slate-800 text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Square className="w-4 h-4" aria-hidden="true" />
                        <span>{t.speechStop}</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600">{t.speechUnsupported}</p>
                  )}
                </section>
              )}
            </div>

            {/* Pied de panneau : Réinitialiser */}
            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => {
                  handleStopSpeech();
                  resetAll();
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white hover:bg-slate-100 border-2 border-slate-300 text-[#02346D] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t.resetAll}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
