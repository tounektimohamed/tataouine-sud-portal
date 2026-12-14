import type { LocaleCode } from '@tataouine/shared';
import { apiFetch } from '@/lib/api';
import { WasteCalendarView } from '@/components/templates/WasteCalendarView';

export const dynamic = 'force-dynamic';

export default async function WasteCalendarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;

  let quartiers: any[] = [];
  let creneaux: any[] = [];
  let alertes: any[] = [];

  try {
    const res = await apiFetch<{
      quartiers: any[];
      creneaux: any[];
      alertes: any[];
    }>('/collecte/calendrier', { tags: ['cms', 'collecte'], revalidate: 60 });
    quartiers = res.quartiers || [];
    creneaux = res.creneaux || [];
    alertes = res.alertes || [];
  } catch {
    // Affichage dégradé si l'API est momentanément indisponible
  }

  return (
    <WasteCalendarView
      locale={locale}
      quartiers={quartiers}
      creneaux={creneaux}
      alertes={alertes}
      todayIso={new Date().toISOString()}
    />
  );
}
