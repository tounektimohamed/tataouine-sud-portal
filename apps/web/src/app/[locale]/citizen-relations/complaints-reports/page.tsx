import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

export default async function ComplaintsReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <DocumentsLibraryView
      locale={locale as LocaleCode}
      categoryCode="COMPLAINT_REPORTS"
      title={{ ar: 'تقارير متابعة الشكاوى', fr: 'Rapports de suivi des plaintes', en: 'Complaint Follow-up Reports' }}
    />
  );
}
