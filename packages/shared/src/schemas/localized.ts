import { z } from 'zod';

/**
 * Texte trilingue stocké dans les champs JSONB du CMS.
 * En brouillon (DRAFT), au moins une langue doit être renseignée.
 */
export const LocalizedTextSchema = z
  .object({
    ar: z.string().default(''),
    fr: z.string().default(''),
    en: z.string().default(''),
  })
  .refine(
    (val) => val.ar.trim().length > 0 || val.fr.trim().length > 0 || val.en.trim().length > 0,
    { message: 'Au moins une langue (ar, fr ou en) doit être renseignée.' }
  );

export const StrictPublishedLocalizedTextSchema = z.object({
  ar: z.string().trim().min(1, 'Version arabe requise pour publication'),
  fr: z.string().trim().min(1, 'Version française requise pour publication'),
  en: z.string().trim().min(1, 'Version anglaise requise pour publication'),
});

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const LocalizedStringArraySchema = z.object({
  ar: z.array(z.string()).default([]),
  fr: z.array(z.string()).default([]),
  en: z.array(z.string()).default([]),
});

export function pickLocalized(
  value: unknown,
  locale: 'ar' | 'fr' | 'en' = 'fr',
  fallback = ''
): string {
  if (!value || typeof value !== 'object') return fallback;
  const obj = value as Record<string, unknown>;
  const direct = obj[locale];
  if (typeof direct === 'string' && direct.trim().length > 0) return direct;
  for (const l of ['fr', 'ar', 'en'] as const) {
    const candidate = obj[l];
    if (typeof candidate === 'string' && candidate.trim().length > 0) return candidate;
  }
  return fallback;
}
