import type { LocaleCode } from '@tataouine/shared';
import { InstitutionalPageView } from '@/components/templates/InstitutionalPageView';

const ADMIN_SIDEBAR = [
  { href: '/municipality/administration/guidelines', label: { ar: 'إرشادات عن البلدية', fr: 'Directives', en: 'Guidelines' } },
  { href: '/municipality/administration/missions', label: { ar: 'المهام الموكلة', fr: 'Missions', en: 'Missions' } },
  { href: '/municipality/administration/organization', label: { ar: 'التنظيم الهيكلي', fr: 'Organigramme', en: 'Organization' } },
  { href: '/municipality/administration/career-plans', label: { ar: 'الخطط الوظيفية', fr: 'Plans fonctionnels', en: 'Career plans' } },
  { href: '/municipality/administration/hr-development', label: { ar: 'الموارد البشرية', fr: 'Ressources humaines', en: 'HR development' } },
];

export default async function AdministrationSlugPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  return (
    <InstitutionalPageView
      locale={locale as LocaleCode}
      slug={`municipality/administration/${slug}`}
      sidebarLinks={ADMIN_SIDEBAR}
    />
  );
}
