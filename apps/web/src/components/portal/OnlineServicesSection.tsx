import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import {
  AlertCircle,
  ArrowRight,
  Droplets,
  HardHat,
  HelpCircle,
  MapPin,
  Zap,
} from 'lucide-react';
import { localizeHref } from '@/lib/i18n';

const SERVICE_ICONS: Record<string, any> = {
  HardHat,
  Zap,
  Droplets,
  AlertCircle,
  MapPin,
};

export function OnlineServicesSection({
  locale,
  content,
}: {
  locale: LocaleCode;
  content: Record<string, any>;
}) {
  const services = Array.isArray(content?.services) ? content.services : [];

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-12">
      <div className="bg-gradient-to-br from-[#02346D] to-[#00448E] rounded-3xl p-6 sm:p-10 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold">{pickLocalized(content?.title, locale)}</h2>
            {content?.subtitle && (
              <p className="text-sm text-blue-100 mt-1">
                {pickLocalized(content.subtitle, locale)}
              </p>
            )}
          </div>
          <Link
            href={localizeHref(locale, content?.helpHref || '/contact')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFCE20] text-[#02346D] text-xs font-extrabold hover:bg-[#ffd84d] transition"
          >
            <HelpCircle className="w-4 h-4" />
            <span>{pickLocalized(content?.helpLabel, locale)}</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {services.map((srv: any, idx: number) => {
            const IconComp = SERVICE_ICONS[srv.icon] || HardHat;
            return (
              <Link
                key={idx}
                href={localizeHref(locale, srv.href)}
                className="group bg-white/10 hover:bg-white text-white hover:text-[#02346D] border border-white/15 rounded-2xl p-5 transition flex flex-col justify-between gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-[#FFCE20] text-[#02346D] flex items-center justify-center">
                  <IconComp className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">{pickLocalized(srv.title, locale)}</h3>
                  <p className="text-xs opacity-80 mt-1 leading-relaxed">
                    {pickLocalized(srv.subtitle, locale)}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-bold">
                  <span>{locale === 'ar' ? 'الولوج للخدمة' : locale === 'en' ? 'Open service' : 'Accéder'}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
