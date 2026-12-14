import type { LocaleCode } from '@tataouine/shared';
import { InstitutionalPageView } from '@/components/templates/InstitutionalPageView';
import { RelatedFaqLinks } from '@/components/portal/RelatedFaqLinks';

const CITIZEN_REL_SIDEBAR = [
  { href: '/citizen-relations/access-to-information', label: { ar: 'النفاذ إلى المعلومة', fr: "Accès à l'information", en: 'Access to information' } },
  { href: '/citizen-relations/complaints-reports', label: { ar: 'تقارير متابعة الشكاوى', fr: 'Rapports de suivi des plaintes', en: 'Complaint reports' } },
  { href: '/citizen-relations/roads-diagnosis', label: { ar: 'التشخيص الفني للطرقات', fr: 'Diagnostic technique des routes', en: 'Roads technical diagnosis' } },
  { href: '/citizen-relations/networks-diagnosis', label: { ar: 'التشخيص الفني للشبكات العمومية', fr: 'Diagnostic des réseaux publics', en: 'Public networks diagnosis' } },
];

export default async function AccessToInfoPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <>
      <InstitutionalPageView
        locale={locale as LocaleCode}
        slug="citizen-relations/access-to-information"
        sidebarLinks={CITIZEN_REL_SIDEBAR}
      />
      <RelatedFaqLinks
        locale={locale as LocaleCode}
        items={[
          {
            slug: 'acces-information-demande',
            label: {
              ar: 'كيف أقدّم مطلب نفاذ إلى وثيقة إدارية؟',
              fr: 'Comment déposer une demande d’accès à un document administratif ?',
              en: 'How can I request access to an administrative document?',
            },
          },
          {
            slug: 'contacts-services-municipaux',
            label: {
              ar: 'كيف يمكن الاتصال ببلدية تطاوين الجنوبية ومصالحها؟',
              fr: 'Comment contacter la Commune de Tataouine Sud et ses services ?',
              en: 'How can I contact Tataouine South Municipality and its services?',
            },
          },
        ]}
      />
    </>
  );
}
