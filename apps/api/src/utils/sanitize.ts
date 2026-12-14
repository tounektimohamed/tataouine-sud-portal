/**
 * Assainissement HTML anti-XSS pour les contenus édités dans le WYSIWYG.
 * Supprime toute balise dangereuse (<script>, <iframe>, <object>, <svg>, <style>),
 * les attributs d'événements (on*=) et les schémas javascript:/data:.
 */
export function sanitizeRichHtml(input: string): string {
  if (!input || typeof input !== 'string') return '';

  let cleaned = input
    // Supprimer scripts, iframes, objects, embeds, styles, svg
    .replace(/<\s*(script|iframe|object|embed|style|svg|form|input|button|meta|link)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|style|svg|form|input|button|meta|link)\b[^>]*\/?>/gi, '')
    // Supprimer attributs onClick, onError, etc.
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Bloquer javascript: et vbscript: dans href/src
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1="#"');

  return cleaned.trim();
}

export function sanitizeLocalizedRichText(obj: unknown): Record<string, string> {
  if (!obj || typeof obj !== 'object') return { ar: '', fr: '', en: '' };
  const rec = obj as Record<string, unknown>;
  return {
    ar: typeof rec.ar === 'string' ? sanitizeRichHtml(rec.ar) : '',
    fr: typeof rec.fr === 'string' ? sanitizeRichHtml(rec.fr) : '',
    en: typeof rec.en === 'string' ? sanitizeRichHtml(rec.en) : '',
  };
}

/**
 * Nettoie un texte simple : supprime les balises HTML, les caractères de contrôle
 * et les espaces superflus. Utilisé pour les portfolios Femmes Entrepreneures.
 */
export function sanitizePlainText(input: unknown, maxLength = 5000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<\s*\/?\s*[a-z][^>]*>/gi, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeLocalizedPlainText(
  obj: unknown,
  maxLength = 5000
): Record<'ar' | 'fr' | 'en', string> {
  const rec = (obj && typeof obj === 'object' ? obj : {}) as Record<string, unknown>;
  return {
    ar: sanitizePlainText(rec.ar, maxLength),
    fr: sanitizePlainText(rec.fr, maxLength),
    en: sanitizePlainText(rec.en, maxLength),
  };
}

/** N'accepte que les URL http(s) ou les médias servis par l'API. */
export function sanitizeHttpUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const value = input.trim();
  if (!value) return null;
  if (value.startsWith('/api/v1/media/')) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}
