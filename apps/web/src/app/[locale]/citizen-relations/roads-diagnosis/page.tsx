import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

export default async function RoadsDiagnosisPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <DocumentsLibraryView
      locale={locale as LocaleCode}
      categoryCode="ROADS_DIAGNOSIS"
      title={{ ar: 'التشخيص الفني للطرقات', fr: 'Diagnostic technique des routes', en: 'Technical Diagnosis of Roads' }}
    />
  );
}
