import type { LocaleCode } from '@tataouine/shared';
import { DossierTrackerView } from '@/components/templates/DossierTrackerView';
import { RelatedFaqLinks } from '@/components/portal/RelatedFaqLinks';

export default async function ElectricityPermitsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <>
      <DossierTrackerView
        locale={locale as LocaleCode}
        requestType="ELECTRICITY_PERMIT"
        title={{ ar: 'متابعة رخص الربط بالكهرباء', fr: "Suivi des autorisations d'électricité", en: 'Electricity Connection Permits' }}
      />
      <RelatedFaqLinks
        locale={locale as LocaleCode}
        items={[
          {
            slug: 'raccordement-reseaux-documents',
            label: {
              ar: 'ما هي الوثائق المطلوبة للربط بالشبكات العمومية؟',
              fr: 'Quels documents sont exigés pour le raccordement aux réseaux publics ?',
              en: 'Which documents are required to connect to public networks?',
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
