import type { LocaleCode } from '@tataouine/shared';
import { DocumentsLibraryView } from '@/components/templates/DocumentsLibraryView';

const FINANCE_MAP: Record<string, { code: string; title: { ar: string; fr: string; en: string } }> = {
  budget: {
    code: 'BUDGET',
    title: { ar: 'الميزانية البلدية', fr: 'Budget Municipal', en: 'Municipal Budget' },
  },
  'participatory-investment': {
    code: 'PIP',
    title: { ar: 'البرنامج الاستثماري التشاركي', fr: "Programme d'Investissement Participatif", en: 'Participatory Investment Program' },
  },
  'financial-account': {
    code: 'FINANCIAL_ACCOUNT',
    title: { ar: 'الحساب المالي', fr: 'Compte financier', en: 'Financial Account' },
  },
  'performance-evaluation': {
    code: 'PERFORMANCE_EVAL',
    title: { ar: 'نتائج تقييم الأداء', fr: "Résultats de l'évaluation des performances", en: 'Performance Evaluation Results' },
  },
};

export default async function FinanceSlugPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const cfg = FINANCE_MAP[slug] || FINANCE_MAP.budget;
  return <DocumentsLibraryView locale={locale as LocaleCode} categoryCode={cfg.code} title={cfg.title} />;
}
