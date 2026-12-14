import type { LocaleCode } from '@tataouine/shared';
import { apiFetch } from '@/lib/api';
import { CmsBlockRenderer } from '@/components/portal/CmsBlockRenderer';
import { TerQuickLinks } from '@/components/portal/TerQuickLinks';

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const { preview } = await searchParams;
  const locale = rawLocale as LocaleCode;

  let blocks: any[] = [];
  let news: any[] = [];
  let agenda: any[] = [];
  let documents: any[] = [];

  try {
    const pageEndpoint = preview
      ? `/pages/preview/home?token=${encodeURIComponent(preview)}`
      : '/pages/home';

    const [pageRes, newsRes, agendaRes, docsRes] = await Promise.all([
      apiFetch<{ page: { blocks: any[] } }>(pageEndpoint, { tags: ['cms', 'pages'] }),
      apiFetch<{ items: any[] }>('/news?limit=6', { tags: ['cms', 'news'] }),
      apiFetch<{ items: any[] }>('/agenda', { tags: ['cms', 'news'] }),
      apiFetch<{ items: any[] }>('/documents?limit=20', { tags: ['cms', 'documents'] }),
    ]);
    blocks = pageRes.page?.blocks || [];
    news = newsRes.items || [];
    agenda = agendaRes.items || [];
    documents = docsRes.items || [];
  } catch {
    // Graceful empty fallback if API is offline during static inspection
  }

  return (
    <div className="pb-6">
      <CmsBlockRenderer
        locale={locale}
        blocks={blocks}
        news={news}
        agenda={agenda}
        documents={documents}
      />
      <TerQuickLinks locale={locale} />
    </div>
  );
}
