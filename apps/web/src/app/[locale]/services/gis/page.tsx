import type { LocaleCode } from '@tataouine/shared';
import { GisMapView } from '@/components/templates/GisMapView';

export default async function GisServicePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <GisMapView locale={locale as LocaleCode} />;
}
