import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { apiFetch } from '@/lib/api';
import { FemmePortfolioView } from '@/components/femmes/FemmePortfolioView';

export const revalidate = 120;

async function getPortfolio(slug: string) {
  try {
    const res = await apiFetch<{ portfolio: any }>(`/femmes/${slug}`, {
      tags: ['cms', 'femmes'],
      revalidate: 120,
    });
    return res.portfolio;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as LocaleCode;
  const portfolio = await getPortfolio(slug);
  if (!portfolio) return {};
  return {
    title: `${portfolio.publicName} — ${pickLocalized(portfolio.activityNameJson, locale)}`,
    description: pickLocalized(portfolio.bioJson, locale).slice(0, 180),
    openGraph: portfolio.coverUrl ? { images: [portfolio.coverUrl] } : undefined,
  };
}

export default async function FemmePortfolioPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as LocaleCode;
  const portfolio = await getPortfolio(slug);
  if (!portfolio) notFound();

  return <FemmePortfolioView locale={locale} portfolio={portfolio} />;
}
