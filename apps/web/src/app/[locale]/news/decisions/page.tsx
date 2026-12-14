import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

export default async function DecisionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <DocumentsLibraryView
      locale={locale as LocaleCode}
      categoryCode="DECISIONS"
      title={{ ar: 'القرارات البلدية', fr: 'Décisions municipales', en: 'Municipal Decisions' }}
    />
  );
}
