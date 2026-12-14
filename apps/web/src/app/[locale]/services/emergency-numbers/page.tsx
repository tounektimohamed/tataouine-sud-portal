import type { LocaleCode } from '@tataouine/shared';
import { apiFetch } from '@/lib/api';
import { EmergencyNumbersView } from '@/components/templates/EmergencyNumbersView';

export const revalidate = 120;

export default async function EmergencyNumbersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;

  let items: any[] = [];
  try {
    const res = await apiFetch<{ items: any[] }>('/urgences', {
      tags: ['cms', 'urgences'],
      revalidate: 120,
    });
    items = res.items || [];
  } catch {
    items = [];
  }

  return <EmergencyNumbersView locale={locale} items={items} />;
}
