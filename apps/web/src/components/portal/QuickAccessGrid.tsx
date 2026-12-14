import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import {
  ArrowRight,
  CalendarDays,
  FileText,
  Handshake,
  Megaphone,
  MessagesSquare,
  Users,
  Sparkles,
} from 'lucide-react';
import { localizeHref } from '@/lib/i18n';

const ICON_MAP: Record<string, any> = {
  FileText,
  Users,
  Megaphone,
  CalendarDays,
  Handshake,
  MessagesSquare,
  Sparkles,
};

export function QuickAccessGrid({
  locale,
  content,
}: {
  locale: LocaleCode;
  content: Record<string, any>;
}) {
  const cards = Array.isArray(content?.cards) ? content.cards : [];

  return (
    <section className="relative z-20 max-w-[1360px] mx-auto px-4 sm:px-6 -mt-12">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map((card: any) => {
          const IconComp = ICON_MAP[card.icon] || FileText;
          return (
            <Link
              key={card.id}
              href={localizeHref(locale, card.href)}
              className="group relative bg-white rounded-2xl p-5 shadow-[0_10px_28px_rgba(2,52,109,0.08)] border border-slate-100 hover:border-[#02346D]/25 hover:-translate-y-1 transition-all flex flex-col items-center text-center min-h-[146px] justify-between"
            >
              <div
                className="w-13 h-13 rounded-full flex items-center justify-center text-white shadow-md"
                style={{ backgroundColor: card.colorHex || '#0E57CC' }}
              >
                <IconComp className="w-6 h-6" />
              </div>

              <div className="font-bold text-slate-800 text-sm leading-snug mt-3 px-1 group-hover:text-[#02346D]">
                {pickLocalized(card.title, locale)}
              </div>

              <div className="self-end mt-2 w-7 h-7 rounded-full bg-[#ECF2FC] text-[#02346D] flex items-center justify-center group-hover:bg-[#02346D] group-hover:text-white transition">
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
