import { Plus_Jakarta_Sans, Cairo, Atkinson_Hyperlegible, Noto_Naskh_Arabic } from 'next/font/google';
import { notFound } from 'next/navigation';
import type { LocaleCode } from '@tataouine/shared';
import { getDirection, isValidLocale } from '@/lib/i18n';
import { apiFetch } from '@/lib/api';
import { InstitutionalTopBar } from '@/components/portal/InstitutionalTopBar';
import { PortalHeader } from '@/components/portal/PortalHeader';
import { PortalFooter } from '@/components/portal/PortalFooter';
import { A11yProvider } from '@/components/a11y/A11yContext';
import { AccessibilityWidget } from '@/components/a11y/AccessibilityWidget';
import { A11Y_PREFS_BOOTSTRAP_SCRIPT } from '@/components/a11y/types';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans-latin',
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans-arabic',
});

const atkinsonHyperlegible = Atkinson_Hyperlegible({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-readable-latin',
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-readable-arabic',
});

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) {
    notFound();
  }
  const locale: LocaleCode = rawLocale;
  const dir = getDirection(locale);

  let settings: Record<string, any> = {};
  let translations: Record<string, any> = {};
  let mainMenu: any[] = [];
  let rubriquesMenu: any[] = [];
  let footerCols: Record<string, any[]> = {
    FOOTER_COL_1: [],
    FOOTER_COL_2: [],
    FOOTER_COL_3: [],
  };

  try {
    const [settingsRes, menusRes, trRes] = await Promise.all([
      apiFetch<{ settings: Record<string, any> }>('/settings', { tags: ['cms', 'settings'] }),
      apiFetch<{ items: any[]; flat: any[] }>('/menus', { tags: ['cms', 'menus'] }),
      apiFetch<{ translations: Record<string, any> }>('/translations', { tags: ['cms', 'translations'] }),
    ]);
    settings = settingsRes.settings || {};
    translations = trRes.translations || {};
    const tree = menusRes.items || [];
    mainMenu = tree.filter((m) => m.location === 'HEADER_MAIN');
    rubriquesMenu = tree.filter((m) => m.location === 'HEADER_RUBRIQUES');
    footerCols = {
      FOOTER_COL_1: tree.filter((m) => m.location === 'FOOTER_COL_1'),
      FOOTER_COL_2: tree.filter((m) => m.location === 'FOOTER_COL_2'),
      FOOTER_COL_3: tree.filter((m) => m.location === 'FOOTER_COL_3'),
    };
  } catch {
    // Fallback propre si l'API est temporairement indisponible au build statique
  }

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${cairo.variable} ${atkinsonHyperlegible.variable} ${notoNaskhArabic.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: A11Y_PREFS_BOOTSTRAP_SCRIPT }} />
      </head>
      <body
        className={`min-h-screen flex flex-col bg-[#EBF1FC] text-slate-900 ${
          locale === 'ar' ? 'font-[family-name:var(--font-sans-arabic)]' : 'font-[family-name:var(--font-sans-latin)]'
        }`}
      >
        <A11yProvider defaultContrast={settings.accessibility?.defaultContrast || 'normal'}>
          <InstitutionalTopBar locale={locale} settings={settings} translations={translations} />
          <PortalHeader
            locale={locale}
            settings={settings}
            mainMenu={mainMenu}
            rubriquesMenu={rubriquesMenu}
            translations={translations}
          />
          <main className="flex-1">{children}</main>
          <PortalFooter locale={locale} settings={settings} footerCols={footerCols} translations={translations} />
          <AccessibilityWidget locale={locale} config={settings.accessibility} />
        </A11yProvider>
      </body>
    </html>
  );
}
