import type { LocaleCode } from '@tataouine/shared';
import { InstitutionalPageView } from '@/components/templates/InstitutionalPageView';
import { RelatedFaqLinks, type RelatedFaqEntry } from '@/components/portal/RelatedFaqLinks';

const SERVICES_SIDEBAR = [
  { href: '/municipality/services/civil-status', label: { ar: 'الحالة المدنية', fr: 'État civil', en: 'Civil status' } },
  { href: '/municipality/services/urban-admin', label: { ar: 'الإدارة العمرانية', fr: 'Administration urbaine', en: 'Urban admin' } },
  { href: '/municipality/services/taxes-payments', label: { ar: 'الأداءات والرسوم', fr: 'Prestations & taxes', en: 'Payment & taxes' } },
  { href: '/municipality/services/commercial-activities', label: { ar: 'الأنشطة التجارية', fr: 'Activités commerciales', en: 'Commercial activities' } },
  { href: '/municipality/services/economic-affairs', label: { ar: 'الشؤون الاقتصادية', fr: 'Affaires économiques', en: 'Economic affairs' } },
];

const SERVICE_FAQ_LINKS: Record<string, RelatedFaqEntry[]> = {
  'civil-status': [
    {
      slug: 'mariage-documents',
      label: {
        ar: 'ما هي الوثائق المطلوبة لإبرام عقد زواج بالبلدية؟',
        fr: 'Quels documents sont nécessaires pour célébrer un mariage à la municipalité ?',
        en: 'Which documents are required to celebrate a marriage at the municipality?',
      },
    },
    {
      slug: 'etat-civil-permanence-samedi',
      label: {
        ar: 'هل تؤمّن مصلحة الحالة المدنية حصة استمرار يوم السبت؟',
        fr: 'Le service de l’état civil assure-t-il une permanence le samedi ?',
        en: 'Does the civil status service operate on Saturdays?',
      },
    },
  ],
  'urban-admin': [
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
  ],
  'taxes-payments': [
    {
      slug: 'vente-hors-marche',
      label: {
        ar: 'ما هي الخطية المترتبة عن الانتصاب خارج الأسواق البلدية؟',
        fr: 'Quelle amende s’applique en cas d’installation en dehors des marchés municipaux ?',
        en: 'What fine applies for setting up outside municipal markets?',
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
  ],
  'commercial-activities': [
    {
      slug: 'commerces-conteneurs',
      label: {
        ar: 'ما هي الالتزامات المفروضة على المحلات التجارية والمقاهي والمطاعم في مجال النظافة؟',
        fr: 'Quelles obligations de propreté s’imposent aux commerces, cafés et restaurants ?',
        en: 'Which cleanliness obligations apply to shops, cafés and restaurants?',
      },
    },
    {
      slug: 'marche-ksar-ouled-debbab-jour',
      label: {
        ar: 'في أي يوم ومكان يُنتصب السوق الأسبوعي بقصر أولاد دباب؟',
        fr: 'Quel jour et à quel emplacement se tient le marché hebdomadaire de Ksar Ouled Debbab ?',
        en: 'On which day and where is the Ksar Ouled Debbab weekly market held?',
      },
    },
  ],
  'economic-affairs': [
    {
      slug: 'marche-ksar-ouled-debbab-jour',
      label: {
        ar: 'في أي يوم ومكان يُنتصب السوق الأسبوعي بقصر أولاد دباب؟',
        fr: 'Quel jour et à quel emplacement se tient le marché hebdomadaire de Ksar Ouled Debbab ?',
        en: 'On which day and where is the Ksar Ouled Debbab weekly market held?',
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
  ],
};

export default async function MunicipalServicesSlugPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const faqItems = SERVICE_FAQ_LINKS[slug] || [];
  return (
    <>
      <InstitutionalPageView
        locale={locale as LocaleCode}
        slug={`municipality/services/${slug}`}
        sidebarLinks={SERVICES_SIDEBAR}
      />
      {faqItems.length > 0 && (
        <RelatedFaqLinks locale={locale as LocaleCode} items={faqItems} />
      )}
    </>
  );
}
