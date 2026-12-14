import type { LocaleCode } from '@tataouine/shared';

export function isPlaceholderValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  const text = String(value).trim();
  if (!text) return true;
  return /COMPL[ÉE]TER|COMPLETER/i.test(text);
}

export function cleanPublicText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'string') return '';
  return value.trim();
}

const PENDING_LABELS: Record<LocaleCode, string> = {
  ar: 'في انتظار الاستكمال',
  fr: 'À compléter',
  en: 'To be completed',
};

export function pendingLabel(locale: LocaleCode): string {
  return PENDING_LABELS[locale] || PENDING_LABELS.fr;
}

export function extractPhones(phone: unknown): string[] {
  if (isPlaceholderValue(phone)) return [];
  return String(phone)
    .split(/[\/,;|]+/)
    .map((part) => part.trim())
    .filter((part) => hasUsablePhone(part));
}

export function isPlaceholderLocalized(value: unknown): boolean {
  if (!value || typeof value !== 'object') return isPlaceholderValue(value);
  return Object.values(value as Record<string, unknown>).some((entry) => isPlaceholderValue(entry));
}

export function hasUsablePhone(phone: unknown): boolean {
  if (isPlaceholderValue(phone)) return false;
  const digits = String(phone).replace(/\D/g, '');
  return digits.length >= 6;
}

export function telHref(phone: unknown): string | null {
  if (!hasUsablePhone(phone)) return null;
  const raw = String(phone).trim();
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return `tel:${digits}`;
  const onlyDigits = digits.replace(/\D/g, '');
  if (onlyDigits.length === 8) return `tel:+216${onlyDigits}`;
  return `tel:${onlyDigits}`;
}

export function localizedLabel(
  locale: LocaleCode,
  labels: { ar: string; fr: string; en: string }
): string {
  return labels[locale] || labels.fr;
}
