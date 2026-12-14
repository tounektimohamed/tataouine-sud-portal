import Link from 'next/link';
import type { LocaleCode } from '@tataouine/shared';
import { ArrowRight, HelpCircle } from 'lucide-react';
import { localizeHref } from '@/lib/i18n';

export type RelatedFaqEntry = {
  slug: string;
  label: { ar: string; fr: string; en: string };
};

export function RelatedFaqLinks({
  locale,
  items,
  title,
}: {
  locale: LocaleCode;
  items: RelatedFaqEntry[];
  title?: string;
}) {
  if (items.length === 0) return null;

  const labels = {
    ar: { title: 'أسئلة شائعة ذات صلة', all: 'كل الأسئلة الشائعة' },
    fr: { title: 'Questions fréquentes liées', all: 'Voir toutes les FAQ' },
    en: { title: 'Related frequently asked questions', all: 'View all FAQs' },
  }[locale];

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-10">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3">
        <h2 className="font-extrabold text-[#02346D] flex items-center gap-2 text-sm sm:text-base">
          <HelpCircle className="w-4 h-4 text-[#0E57CC]" />
          <span>{title || labels.title}</span>
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {items.map((item) => (
            <li key={item.slug}>
              <Link
                href={`${localizeHref(locale, '/faq')}#faq-${item.slug}`}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#EBF1FC]/70 hover:bg-[#E4EBF9] text-xs sm:text-sm font-semibold text-[#02346D] transition"
              >
                <span>{item.label[locale] || item.label.fr}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="pt-1">
          <Link
            href={localizeHref(locale, '/faq')}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0E57CC] hover:underline"
          >
            <span>{labels.all}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </section>
  );
}
