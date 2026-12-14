import type { LocaleCode } from '@tataouine/shared';
import { DossierTrackerView } from '@/components/templates/DossierTrackerView';
import { RelatedFaqLinks } from '@/components/portal/RelatedFaqLinks';

export default async function BuildingPermitsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <>
      <DossierTrackerView
        locale={locale as LocaleCode}
        requestType="BUILDING_PERMIT"
        title={{ ar: 'متابعة رخص البناء', fr: 'Suivi des permis de bâtir', en: 'Building Permits Tracking' }}
      />
      <RelatedFaqLinks
        locale={locale as LocaleCode}
        items={[
          {
            slug: 'permis-batir-documents',
            label: {
              ar: 'ما هي الوثائق اللازمة للحصول على رخصة بناء؟',
              fr: 'Quels sont les documents nécessaires pour une demande de permis de bâtir ?',
              en: 'Which documents are required for a building permit application?',
            },
          },
          {
            slug: 'raccordement-batiment-non-conforme',
            label: {
              ar: 'ربط بناء أقيم خارج التراتيب العمرانية بالشبكات العمومية',
              fr: 'Raccordement d’une construction non conforme aux règles d’urbanisme',
              en: 'Connecting a building erected outside planning rules',
            },
          },
        ]}
      />
    </>
  );
}
