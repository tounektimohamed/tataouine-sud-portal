import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

const PROJECTS_MAP: Record<string, { code: string; title: { ar: string; fr: string; en: string } }> = {
  pai: {
    code: 'PAI',
    title: { ar: 'البرنامج السنوي للاستثمار (PAI)', fr: "Programme Annuel d'Investissement (PAI)", en: 'Annual Investment Program (PAI)' },
  },
  'contracts-dashboard': {
    code: 'CONTRACTS_DASHBOARD',
    title: { ar: 'جدول قيادة متابعة تنفيذ الصفقات', fr: "Tableau de bord d'exécution des marchés", en: 'Contracts Execution Dashboard' },
  },
  'environmental-social': {
    code: 'ENV_SOCIAL_PROG',
    title: { ar: 'برنامج التصرف البيئي والاجتماعي', fr: 'Gestion environnementale et sociale', en: 'Environmental & Social Program' },
  },
  'pai-progress': {
    code: 'PAI_PROGRESS',
    title: { ar: 'تقدم تنفيذ البرنامج السنوي للاستثمار', fr: 'Avancement de la mise en œuvre du PAI', en: 'PAI Implementation Progress' },
  },
};

export default async function ProjectsSlugPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const cfg = PROJECTS_MAP[slug] || PROJECTS_MAP.pai;
  return <DocumentsLibraryView locale={locale as LocaleCode} categoryCode={cfg.code} title={cfg.title} />;
}
