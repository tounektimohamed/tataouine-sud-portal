import type { LocaleCode } from '@tataouine/shared';
import { ComplaintFormView } from '@/components/templates/ComplaintFormView';
import { RelatedFaqLinks } from '@/components/portal/RelatedFaqLinks';

export default async function ComplaintsServicePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <>
      <ComplaintFormView locale={locale as LocaleCode} />
      <RelatedFaqLinks
        locale={locale as LocaleCode}
        items={[
          {
            slug: 'dechets-hors-conteneurs',
            label: {
              ar: 'ما هي الخطايا الإدارية المترتبة عن رمي الفضلات خارج الحاويات؟',
              fr: 'Quelles amendes s’appliquent en cas de dépôt de déchets hors des conteneurs ?',
              en: 'Which fines apply for dumping waste outside containers?',
            },
          },
          {
            slug: 'collecte-jour-horaire',
            label: {
              ar: 'ما هي أيام وساعات جمع الفضلات المنزلية في حيي؟',
              fr: 'Quels sont les jours et horaires de collecte des ordures ménagères ?',
              en: 'What are the household waste collection days and times?',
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
