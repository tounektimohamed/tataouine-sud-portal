import Link from 'next/link';
import type { LocaleCode } from '@tataouine/shared';
import { ArrowRight, CalendarDays, HelpCircle, MessageSquareWarning, PhoneCall } from 'lucide-react';
import { localizeHref } from '@/lib/i18n';

export function TerQuickLinks({ locale }: { locale: LocaleCode }) {
  const labels = {
    ar: {
      title: 'خدمات عملية للمواطن',
      subtitle: 'رُزنامة جمع الفضلات، أرقام النجدة والاتصال، والأجوبة عن الأسئلة الشائعة.',
      seeAll: 'اطّلع',
      cards: [
        {
          href: '/services/waste-calendar',
          icon: CalendarDays,
          title: 'رُزنامة جمع الفضلات',
          description: 'أيام وساعات الجمع حسب الحي، مع التنبيهات الاستثنائية.',
          color: '#148B5B',
        },
        {
          href: '/services/emergency-numbers',
          icon: PhoneCall,
          title: 'أرقام النجدة والاتصال',
          description: 'STEG وSONEDE وONAS ومصالح النظافة والمصلحة الفنية.',
          color: '#D97706',
        },
        {
          href: '/faq',
          icon: HelpCircle,
          title: 'الأسئلة الشائعة',
          description: 'أجوبة موثقة حول الوثائق والرخص والرسوم والخدمات البلدية.',
          color: '#0E57CC',
        },
        {
          href: '/services/complaints',
          icon: MessageSquareWarning,
          title: 'الإبلاغ عن مشكل',
          description: 'شكاوى النظافة والطرقات والتنوير ومتابعة معالجتها.',
          color: '#7255B3',
        },
      ],
    },
    fr: {
      title: 'Services pratiques au citoyen',
      subtitle: 'Calendrier de collecte, numéros utiles et réponses aux questions fréquentes.',
      seeAll: 'Consulter',
      cards: [
        {
          href: '/services/waste-calendar',
          icon: CalendarDays,
          title: 'Calendrier de collecte des déchets',
          description: 'Jours et horaires par quartier, avec les alertes exceptionnelles.',
          color: '#148B5B',
        },
        {
          href: '/services/emergency-numbers',
          icon: PhoneCall,
          title: "Numéros d'urgence et de contact",
          description: 'STEG, SONEDE, ONAS, propreté et service technique municipal.',
          color: '#D97706',
        },
        {
          href: '/faq',
          icon: HelpCircle,
          title: 'Questions fréquentes (FAQ)',
          description: 'Réponses sourcées sur les documents, permis, taxes et services.',
          color: '#0E57CC',
        },
        {
          href: '/services/complaints',
          icon: MessageSquareWarning,
          title: 'Signaler un problème',
          description: 'Propreté, voirie, éclairage public : déposez et suivez une plainte.',
          color: '#7255B3',
        },
      ],
    },
    en: {
      title: 'Practical citizen services',
      subtitle: 'Collection calendar, useful phone numbers and answers to frequently asked questions.',
      seeAll: 'Open',
      cards: [
        {
          href: '/services/waste-calendar',
          icon: CalendarDays,
          title: 'Waste collection calendar',
          description: 'Collection days and times by neighbourhood, with exceptional alerts.',
          color: '#148B5B',
        },
        {
          href: '/services/emergency-numbers',
          icon: PhoneCall,
          title: 'Emergency & utility numbers',
          description: 'STEG, SONEDE, ONAS, cleanliness and municipal technical service.',
          color: '#D97706',
        },
        {
          href: '/faq',
          icon: HelpCircle,
          title: 'Frequently asked questions',
          description: 'Sourced answers about documents, permits, fees and municipal services.',
          color: '#0E57CC',
        },
        {
          href: '/services/complaints',
          icon: MessageSquareWarning,
          title: 'Report an issue',
          description: 'Cleanliness, roads, public lighting: submit and track a complaint.',
          color: '#7255B3',
        },
      ],
    },
  }[locale];

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-2 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#02346D]">{labels.title}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{labels.subtitle}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {labels.cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={localizeHref(locale, card.href)}
              className="group bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-[#0E57CC]/30 transition flex flex-col gap-3"
            >
              <span
                className="w-11 h-11 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${card.color}18`, color: card.color }}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="font-extrabold text-[#02346D] text-sm sm:text-base group-hover:text-[#0E57CC] transition">
                {card.title}
              </span>
              <span className="text-xs text-slate-600 leading-relaxed flex-1">{card.description}</span>
              <span
                className="inline-flex items-center gap-1.5 text-xs font-extrabold mt-1"
                style={{ color: card.color }}
              >
                {labels.seeAll}
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
