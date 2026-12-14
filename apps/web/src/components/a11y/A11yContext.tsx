'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  A11Y_STORAGE_KEY,
  DEFAULT_A11Y_SETTINGS,
  type A11yContrastMode,
  type A11ySettingsState,
} from './types';

interface A11yContextValue {
  settings: A11ySettingsState;
  updateSetting: <K extends keyof A11ySettingsState>(key: K, value: A11ySettingsState[K]) => void;
  increaseFont: () => void;
  decreaseFont: () => void;
  resetFont: () => void;
  resetAll: () => void;
}

const A11yContext = createContext<A11yContextValue | null>(null);

function applySettingsToDom(s: A11ySettingsState) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const scale = Math.min(200, Math.max(100, s.fontScale));
  root.style.setProperty('--font-scale', (scale / 100).toString());
  root.style.fontSize = `${scale}%`;

  if (s.contrast && s.contrast !== 'normal') {
    root.setAttribute('data-a11y-contrast', s.contrast);
  } else {
    root.removeAttribute('data-a11y-contrast');
  }

  const toggleAttr = (attr: string, active: boolean) => {
    if (active) root.setAttribute(attr, 'true');
    else root.removeAttribute(attr);
  };

  toggleAttr('data-a11y-spacing', s.spacing);
  toggleAttr('data-a11y-readable-font', s.readableFont);
  toggleAttr('data-a11y-highlight', s.highlightLinksHeadings);
  toggleAttr('data-a11y-cursor', s.bigCursorAndFocus);
  toggleAttr('data-a11y-hide-images', s.hideImages);
  toggleAttr('data-a11y-reduce-motion', s.stopAnimations);
}

function persistSettings(s: A11ySettingsState) {
  const serialized = JSON.stringify(s);
  try {
    window.localStorage.setItem(A11Y_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota or private mode errors
  }
  try {
    document.cookie = `${A11Y_STORAGE_KEY}=${encodeURIComponent(serialized)}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
}

export function A11yProvider({
  children,
  defaultContrast = 'normal',
}: {
  children: ReactNode;
  defaultContrast?: A11yContrastMode;
}) {
  const [settings, setSettings] = useState<A11ySettingsState>(() => ({
    ...DEFAULT_A11Y_SETTINGS,
    contrast: defaultContrast,
  }));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let loaded: Partial<A11ySettingsState> | null = null;
    try {
      const raw = window.localStorage.getItem(A11Y_STORAGE_KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch {
      // ignore
    }
    if (!loaded) {
      try {
        const match = document.cookie.match(new RegExp(`(?:^|; )${A11Y_STORAGE_KEY}=([^;]*)`));
        if (match) loaded = JSON.parse(decodeURIComponent(match[1]));
      } catch {
        // ignore
      }
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prefersMoreContrast =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-contrast: more)').matches;

    const initial: A11ySettingsState = {
      ...DEFAULT_A11Y_SETTINGS,
      contrast: prefersMoreContrast ? 'high' : defaultContrast,
      stopAnimations: prefersReducedMotion,
      ...(loaded || {}),
    };
    setSettings(initial);
    applySettingsToDom(initial);
    setHydrated(true);
  }, [defaultContrast]);

  useEffect(() => {
    if (!hydrated) return;
    applySettingsToDom(settings);
    persistSettings(settings);
  }, [settings, hydrated]);

  const updateSetting = useCallback(
    <K extends keyof A11ySettingsState>(key: K, value: A11ySettingsState[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const increaseFont = useCallback(() => {
    setSettings((prev) => ({ ...prev, fontScale: Math.min(200, prev.fontScale + 20) }));
  }, []);

  const decreaseFont = useCallback(() => {
    setSettings((prev) => ({ ...prev, fontScale: Math.max(100, prev.fontScale - 20) }));
  }, []);

  const resetFont = useCallback(() => {
    setSettings((prev) => ({ ...prev, fontScale: 100 }));
  }, []);

  const resetAll = useCallback(() => {
    const resetState: A11ySettingsState = { ...DEFAULT_A11Y_SETTINGS };
    setSettings(resetState);
    applySettingsToDom(resetState);
    persistSettings(resetState);
  }, []);

  return (
    <A11yContext.Provider
      value={{ settings, updateSetting, increaseFont, decreaseFont, resetFont, resetAll }}
    >
      {children}
    </A11yContext.Provider>
  );
}

export function useA11ySettings() {
  const ctx = useContext(A11yContext);
  if (!ctx) {
    throw new Error('useA11ySettings doit être utilisé à l’intérieur de A11yProvider');
  }
  return ctx;
}
