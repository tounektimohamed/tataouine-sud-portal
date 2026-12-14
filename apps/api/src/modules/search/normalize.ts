/**
 * Normalisation de recherche multilingue (AR / FR / EN).
 * - Supprime les diacritiques arabes, le tatweel et unifie les variantes de lettres.
 * - Supprime les accents latins et la casse.
 * - Convertit les chiffres arabes/indiens en chiffres latins.
 * - Tolère les fautes de frappe courtes via une distance de Levenshtein bornée.
 */

const ARABIC_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const NON_WORD = /[^\p{L}\p{N}]+/gu;

export function normalizeSearchText(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text = String(value);

  text = text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(ARABIC_DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ء/g, '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

  text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  text = text.toLowerCase().replace(NON_WORD, ' ').replace(/\s+/g, ' ').trim();
  return text;
}

export function tokenize(value: unknown): string[] {
  const normalized = normalizeSearchText(value);
  return normalized ? normalized.split(' ').filter(Boolean) : [];
}

function boundedLevenshtein(a: string, b: string, maxDistance: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > maxDistance) return maxDistance + 1;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowMin = current[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const value = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
      current.push(value);
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > maxDistance) return maxDistance + 1;
    previous = current;
  }
  return previous[b.length];
}

function allowedDistance(token: string): number {
  if (token.length <= 3) return 0;
  if (token.length <= 6) return 1;
  return 2;
}

function tokenMatches(queryToken: string, candidateToken: string): boolean {
  if (!queryToken || !candidateToken) return false;
  if (candidateToken.includes(queryToken) || queryToken.includes(candidateToken)) return true;
  const distance = allowedDistance(queryToken);
  if (distance === 0) return false;
  return boundedLevenshtein(queryToken, candidateToken, distance) <= distance;
}

/**
 * Score pondéré d'un document par rapport à la requête.
 * Tous les mots de la requête doivent correspondre (sous-chaîne ou faute tolérée).
 */
export function scoreSearchMatch(
  query: string,
  fields: Array<{ text: string; weight?: number }>
): number {
  const queryTokens = tokenize(query);
  if (!queryTokens.length) return 0;

  const normalizedFields = fields.map((field) => ({
    text: normalizeSearchText(field.text),
    tokens: tokenize(field.text),
    weight: field.weight ?? 1,
  }));

  const wholeQuery = normalizeSearchText(query);
  let totalScore = 0;

  for (const queryToken of queryTokens) {
    let bestTokenScore = 0;
    for (const field of normalizedFields) {
      if (field.text.includes(queryToken)) {
        bestTokenScore = Math.max(bestTokenScore, field.weight * 4);
        continue;
      }
      for (const candidateToken of field.tokens) {
        if (tokenMatches(queryToken, candidateToken)) {
          const exact = candidateToken === queryToken;
          bestTokenScore = Math.max(bestTokenScore, field.weight * (exact ? 3 : 1.5));
          break;
        }
      }
    }
    if (bestTokenScore === 0) return 0;
    totalScore += bestTokenScore;
  }

  for (const field of normalizedFields) {
    if (wholeQuery && field.text.includes(wholeQuery)) {
      totalScore += field.weight * 5;
    }
  }

  return totalScore;
}

export function buildExcerpt(value: unknown, maxLength = 170): string {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).replace(/\s+\S*$/, '')}…`;
}
