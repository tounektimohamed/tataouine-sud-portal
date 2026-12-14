import type { LocaleCode } from '@tataouine/shared';
import { OwnerPortfolioManager } from '@/components/femmes/OwnerPortfolioManager';

export default async function CitizenFemmesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;
  return <OwnerPortfolioManager locale={locale} />;
}
