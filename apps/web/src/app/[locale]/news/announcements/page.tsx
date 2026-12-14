import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

export default async function AnnouncementsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <DocumentsLibraryView
      locale={locale as LocaleCode}
      categoryCode="ANNOUNCEMENTS"
      title={{
        ar: 'البلاغات والإعلانات البلدية',
        fr: 'Communiqués & Annonces municipales',
        en: 'Municipal Notices & Announcements',
      }}
    />
  );
}
