import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

const MINUTE_MAP: Record<string, { code: string; title: { ar: string; fr: string; en: string } }> = {
  preparatory: {
    code: 'PV_PREPARATORY',
    title: { ar: 'محاضر الجلسات التمهيدية', fr: 'PV des séances préparatoires', en: 'Preparatory Session Minutes' },
  },
  ordinary: {
    code: 'PV_ORDINARY',
    title: { ar: 'محاضر الجلسات العادية', fr: 'PV des séances ordinaires', en: 'Ordinary Session Minutes' },
  },
  extraordinary: {
    code: 'PV_EXTRAORDINARY',
    title: { ar: 'محاضر الجلسات الاستثنائية', fr: 'PV des séances extraordinaires', en: 'Extraordinary Session Minutes' },
  },
};

export default async function CouncilMinuteTypePage({
  params,
}: {
  params: Promise<{ locale: string; type: string }>;
}) {
  const { locale, type } = await params;
  const cfg = MINUTE_MAP[type] || {
    code: 'PV_GLOBAL',
    title: { ar: 'محاضر الجلسات', fr: 'PV des séances', en: 'Session Minutes' },
  };
  return <DocumentsLibraryView locale={locale as LocaleCode} categoryCode={cfg.code} title={cfg.title} />;
}
