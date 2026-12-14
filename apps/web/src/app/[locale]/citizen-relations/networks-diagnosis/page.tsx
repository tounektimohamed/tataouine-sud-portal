import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

export default async function NetworksDiagnosisPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <DocumentsLibraryView
      locale={locale as LocaleCode}
      categoryCode="NETWORKS_DIAGNOSIS"
      title={{ ar: 'التشخيص الفني للشبكات العمومية', fr: 'Diagnostic technique des réseaux publics', en: 'Technical Diagnosis of Public Networks' }}
    />
  );
}
