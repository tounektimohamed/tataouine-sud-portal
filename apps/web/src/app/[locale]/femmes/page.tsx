import type { LocaleCode } from '@tataouine/shared';
import { apiFetch } from '@/lib/api';
import { FemmesDirectory } from '@/components/femmes/FemmesDirectory';

export const revalidate = 120;

export default async function FemmesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;

  let items: any[] = [];
  let categories: any[] = [];
  let quartiers: any[] = [];
  let texts: Record<string, any> = {};

  try {
    const [directoryRes, categoriesRes, quartiersRes, infosRes] = await Promise.all([
      apiFetch<{ items: any[] }>('/femmes?limit=60', { tags: ['cms', 'femmes'], revalidate: 120 }),
      apiFetch<{ items: any[] }>('/femmes/categories', { tags: ['cms', 'femmes'], revalidate: 120 }),
      apiFetch<{ items: any[] }>('/femmes/quartiers', { tags: ['cms', 'femmes'], revalidate: 120 }),
      apiFetch<{ texts: Record<string, any> }>('/femmes/infos', { tags: ['cms', 'femmes'], revalidate: 120 }),
    ]);
    items = directoryRes.items || [];
    categories = categoriesRes.items || [];
    quartiers = quartiersRes.items || [];
    texts = infosRes.texts || {};
  } catch {
    // Affichage dégradé si l'API est momentanément indisponible.
  }

  return (
    <FemmesDirectory
      locale={locale}
      items={items}
      categories={categories}
      quartiers={quartiers}
      texts={texts}
    />
  );
}
