'use client';

export type LocalizedDraft = { ar: string; fr: string; en: string };

export function emptyLocalized(): LocalizedDraft {
  return { ar: '', fr: '', en: '' };
}

export function toLocalizedDraft(value: unknown): LocalizedDraft {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return {
    ar: typeof obj.ar === 'string' ? obj.ar : '',
    fr: typeof obj.fr === 'string' ? obj.fr : '',
    en: typeof obj.en === 'string' ? obj.en : '',
  };
}

export function localizedPayload(value: LocalizedDraft): LocalizedDraft {
  return {
    ar: value.ar.trim(),
    fr: value.fr.trim(),
    en: value.en.trim(),
  };
}

export function hasLocalizedContent(value: LocalizedDraft): boolean {
  return Boolean(value.ar.trim() || value.fr.trim() || value.en.trim());
}

export function optionalLocalizedPayload(value: LocalizedDraft): LocalizedDraft | undefined {
  return hasLocalizedContent(value) ? localizedPayload(value) : undefined;
}

export function adminErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Erreur inconnue';
}

export function toDateTimeLocal(value: unknown): string {
  if (!value) return '';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function LocalizedFields({
  label,
  value,
  onChange,
  rows,
  hint,
}: {
  label: string;
  value: LocalizedDraft;
  onChange: (next: LocalizedDraft) => void;
  rows?: number;
  hint?: string;
}) {
  const controlClass =
    'w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0E57CC]/20 focus:border-[#0E57CC]/40';
  const languages = [
    { code: 'ar' as const, placeholder: 'العربية (AR)', dir: 'rtl' as const },
    { code: 'fr' as const, placeholder: 'Français (FR)', dir: 'ltr' as const },
    { code: 'en' as const, placeholder: 'English (EN)', dir: 'ltr' as const },
  ];

  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-extrabold text-slate-500">{label}</div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {languages.map((language) =>
          rows ? (
            <textarea
              key={language.code}
              rows={rows}
              dir={language.dir}
              value={value[language.code]}
              placeholder={language.placeholder}
              onChange={(event) => onChange({ ...value, [language.code]: event.target.value })}
              className={controlClass}
            />
          ) : (
            <input
              key={language.code}
              type="text"
              dir={language.dir}
              value={value[language.code]}
              placeholder={language.placeholder}
              onChange={(event) => onChange({ ...value, [language.code]: event.target.value })}
              className={controlClass}
            />
          )
        )}
      </div>
      {hint && <p className="text-[10px] text-slate-400">{hint}</p>}
    </div>
  );
}
