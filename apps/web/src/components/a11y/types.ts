export type A11yContrastMode = 'normal' | 'high' | 'yellow-black' | 'dark' | 'grayscale';

export interface A11ySettingsState {
  fontScale: number; // 100 to 200 (step 20)
  contrast: A11yContrastMode;
  spacing: boolean;
  readableFont: boolean;
  highlightLinksHeadings: boolean;
  bigCursorAndFocus: boolean;
  hideImages: boolean;
  stopAnimations: boolean;
  readingGuide: boolean;
}

export interface CmsA11yConfig {
  enabled: boolean;
  enableSpeech: boolean;
  enableReadingGuide: boolean;
  defaultContrast?: A11yContrastMode;
}

export const DEFAULT_A11Y_SETTINGS: A11ySettingsState = {
  fontScale: 100,
  contrast: 'normal',
  spacing: false,
  readableFont: false,
  highlightLinksHeadings: false,
  bigCursorAndFocus: false,
  hideImages: false,
  stopAnimations: false,
  readingGuide: false,
};

export const A11Y_STORAGE_KEY = 'tat_a11y_prefs';

/**
 * Script synchrone exécuté avant le premier rendu (anti-FOUC) :
 * restaure les préférences depuis localStorage ou cookie et respecte
 * prefers-reduced-motion / prefers-contrast si aucune préférence n'est enregistrée.
 */
export const A11Y_PREFS_BOOTSTRAP_SCRIPT = `
(function () {
  try {
    var raw = null;
    try { raw = window.localStorage.getItem('${A11Y_STORAGE_KEY}'); } catch (e) {}
    if (!raw && typeof document !== 'undefined') {
      var m = document.cookie.match(/(?:^|; )${A11Y_STORAGE_KEY}=([^;]*)/);
      if (m) raw = decodeURIComponent(m[1]);
    }
    var prefs = raw ? JSON.parse(raw) : {};
    var root = document.documentElement;
    var scale = typeof prefs.fontScale === 'number' ? Math.min(200, Math.max(100, prefs.fontScale)) : 100;
    root.style.setProperty('--font-scale', (scale / 100).toString());
    root.style.fontSize = scale + '%';

    var contrast = prefs.contrast;
    if (!contrast && window.matchMedia && window.matchMedia('(prefers-contrast: more)').matches) {
      contrast = 'high';
    }
    if (contrast && contrast !== 'normal') {
      root.setAttribute('data-a11y-contrast', contrast);
    }
    if (prefs.spacing) root.setAttribute('data-a11y-spacing', 'true');
    if (prefs.readableFont) root.setAttribute('data-a11y-readable-font', 'true');
    if (prefs.highlightLinksHeadings) root.setAttribute('data-a11y-highlight', 'true');
    if (prefs.bigCursorAndFocus) root.setAttribute('data-a11y-cursor', 'true');
    if (prefs.hideImages) root.setAttribute('data-a11y-hide-images', 'true');
    var reduceMotion = prefs.stopAnimations;
    if (reduceMotion === undefined && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reduceMotion = true;
    }
    if (reduceMotion) root.setAttribute('data-a11y-reduce-motion', 'true');
  } catch (err) {}
})();
`;
