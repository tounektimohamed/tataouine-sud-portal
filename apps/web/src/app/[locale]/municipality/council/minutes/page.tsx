import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

export default async function CouncilMinutesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <DocumentsLibraryView
      locale={locale as LocaleCode}
      categoryCode="PV_GLOBAL"
      title={{ ar: 'محاضر جلسات المجلس البلدي', fr: 'Procès-verbaux des séances', en: 'Council Session Minutes' }}
    />
  );
}
