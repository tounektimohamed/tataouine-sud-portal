import type { LocaleCode } from '@tataouine/shared';
import { InstitutionalPageView } from '@/components/templates/InstitutionalPageView';

const PRESENTATION_SIDEBAR = [
  { href: '/municipality/presentation/history', label: { ar: 'تاريخ المدينة', fr: 'Histoire de la ville', en: 'History of the city' } },
  { href: '/municipality/presentation/visit', label: { ar: 'زيارة المدينة', fr: 'Visite de la ville', en: 'Visiting the city' } },
  { href: '/municipality/presentation/key-figures', label: { ar: 'المدينة بالأرقام', fr: 'La ville en chiffres', en: 'The city in numbers' } },
  { href: '/municipality/presentation/buildings', label: { ar: 'البناءات والمنشآت', fr: 'Établissements municipaux', en: 'Municipal buildings' } },
  { href: '/municipality/presentation/location', label: { ar: 'الموقع الجغرافي', fr: 'Situation géographique', en: 'Geographical location' } },
  { href: '/municipality/presentation/economy', label: { ar: 'الحياة الاقتصادية', fr: 'Vie économique', en: 'Economic life' } },
  { href: '/municipality/presentation/creation', label: { ar: 'التأسيس', fr: 'Création', en: 'Creation' } },
];

export default async function PresentationSlugPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  return (
    <InstitutionalPageView
      locale={locale as LocaleCode}
      slug={`municipality/presentation/${slug}`}
      sidebarLinks={PRESENTATION_SIDEBAR}
    />
  );
}
