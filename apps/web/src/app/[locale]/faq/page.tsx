import type { LocaleCode } from '@tataouine/shared';
import { apiFetch } from '@/lib/api';
import { FaqView } from '@/components/templates/FaqView';

export const revalidate = 300;

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;

  let categories: any[] = [];
  let items: any[] = [];
  try {
    const res = await apiFetch<{ categories: any[]; items: any[] }>('/faq', {
      tags: ['cms', 'faq'],
      revalidate: 300,
    });
    categories = res.categories || [];
    items = res.items || [];
  } catch {
    categories = [];
    items = [];
  }

  return <FaqView locale={locale} categories={categories} items={items} />;
}
