import Link from 'next/link';
import type { ComponentType } from 'react';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  Droplets,
  HelpCircle,
  Info,
  MessageSquareWarning,
  Phone,
  PhoneCall,
  ShieldCheck,
  Trash2,
  Waves,
  Wrench,
  Zap,
} from 'lucide-react';
import { localizeHref } from '@/lib/i18n';
import { extractPhones, isPlaceholderValue, telHref } from '@/lib/ter';

type IconComponent = ComponentType<{ className?: string }>;

const ICONS: Record<string, IconComponent> = {
  Zap,
  Droplets,
  Waves,
  Trash2,
  Wrench,
  PhoneCall,
};

const GROUPS: Array<{ key: string; codes: string[] }> = [
  { key: 'utilities', codes: ['STEG', 'SONEDE', 'ONAS'] },
  { key: 'municipal', codes: ['PROPRETE_MUNICIPALE', 'SERVICE_TECHNIQUE'] },
];

export function EmergencyNumbersView({
  locale,
  items,
}: {
  locale: LocaleCode;
  items: any[];
}) {
  const labels = {
    ar: {
      title: 'أرقام النجدة والاتصال',
      subtitle:
        'أرقام خدمات الكهرباء والماء والتطهير والنظافة والمصلحة الفنية البلدية، مع أوقات العمل والحالات التي يُستحسن فيها الاتصال.',
      notice:
        'الأرقام المحلية لـ STEG وSONEDE وONAS وأوقات العمل المباشرة للمصالح غير مؤكدة بعد في الوثائق المصدرية، وتظهر بعبارة [À_COMPLÉTER_TATAOUINE_SUD]. يجب استكمالها والتحقق منها من طرف البلدية والمصالح المعنية قبل الاعتماد النهائي.',
      verifiedNotice:
        'أرقام البلدية (75.862.634 / 75.862.638) مستخرجة من وثيقة مؤيدات الميزانية 2026. أوقات العمل الإدارية لم ترد في المصادر.',
      groups: {
        utilities: 'الكهرباء والماء والتطهير',
        municipal: 'المصالح البلدية',
        other: 'أرقام أخرى',
      },
      call: 'اتصال',
      secondary: 'رقم ثانوي',
      hours: 'أوقات الاتصال',
      hoursPending: 'أوقات العمل في انتظار التأكيد',
      whenToCall: 'متى تتصل؟',
      notes: 'ملاحظات',
      pendingNumber: 'رقم في انتظار التأكيد',
      pendingBadge: 'في انتظار الاستكمال',
      source: 'المصدر',
      empty: 'لا توجد أرقام منشورة حالياً.',
      relatedTitle: 'روابط ذات صلة',
      relatedCalendar: 'رُزنامة جمع الفضلات',
      relatedFaq: 'الأسئلة الشائعة',
      relatedFines: 'خطايا النظافة',
      relatedComplaints: 'تقديم شكوى',
      emergencyNote:
        'في حال وجود خطر مباشر على السلامة العامة، اتصل فوراً بمصالح الطوارئ المختصة. لا تُعرض هذه الصفحة أرقام طوارئ غير مؤكدة.',
    },
    fr: {
      title: "Numéros d'urgence et de contact",
      subtitle:
        'Contacts de l’électricité, de l’eau, de l’assainissement, de la propreté et du service technique municipal, avec les horaires et les situations dans lesquelles appeler.',
      notice:
        'Les numéros locaux STEG, SONEDE et ONAS ainsi que les horaires directs des services ne sont pas encore confirmés par les documents sources : ils apparaissent sous la mention [À_COMPLÉTER_TATAOUINE_SUD]. Ils doivent être complétés et vérifiés par la municipalité et les organismes concernés avant validation définitive.',
      verifiedNotice:
        'Les numéros de la municipalité (75.862.634 / 75.862.638) proviennent du document « مؤيدات الميزانية » 2026. Les horaires administratifs ne figurent pas dans les sources.',
      groups: {
        utilities: 'Électricité, eau et assainissement',
        municipal: 'Services municipaux',
        other: 'Autres contacts',
      },
      call: 'Appeler',
      secondary: 'Numéro secondaire',
      hours: "Horaires d'utilité",
      hoursPending: 'Horaires à confirmer',
      whenToCall: 'Quand appeler ?',
      notes: 'Remarques',
      pendingNumber: 'Numéro à confirmer',
      pendingBadge: 'À compléter',
      source: 'Source',
      empty: 'Aucun numéro publié pour le moment.',
      relatedTitle: 'Liens utiles',
      relatedCalendar: 'Calendrier de collecte des déchets',
      relatedFaq: 'Questions fréquentes (FAQ)',
      relatedFines: 'Amendes de propreté',
      relatedComplaints: 'Déposer une plainte',
      emergencyNote:
        'En cas de danger immédiat pour la sécurité, contactez directement les services d’urgence compétents. Cette page n’affiche aucun numéro d’urgence non confirmé.',
    },
    en: {
      title: 'Emergency & utility numbers',
      subtitle:
        'Electricity, water, sanitation, cleanliness and municipal technical service contacts, with hours and guidance on when to call.',
      notice:
        'Local STEG, SONEDE and ONAS numbers and direct service hours have not yet been confirmed in the source documents: they appear as [À_COMPLÉTER_TATAOUINE_SUD]. They must be completed and verified by the municipality and the relevant utilities before final validation.',
      verifiedNotice:
        'Municipal numbers (75.862.634 / 75.862.638) come from the 2026 budget supporting document. Administrative opening hours are not stated in the sources.',
      groups: {
        utilities: 'Electricity, water and sanitation',
        municipal: 'Municipal services',
        other: 'Other contacts',
      },
      call: 'Call',
      secondary: 'Secondary number',
      hours: 'Hours',
      hoursPending: 'Hours to be confirmed',
      whenToCall: 'When to call',
      notes: 'Notes',
      pendingNumber: 'Number to be confirmed',
      pendingBadge: 'To be completed',
      source: 'Source',
      empty: 'No number published yet.',
      relatedTitle: 'Related links',
      relatedCalendar: 'Waste collection calendar',
      relatedFaq: 'Frequently asked questions',
      relatedFines: 'Cleanliness fines',
      relatedComplaints: 'Submit a complaint',
      emergencyNote:
        'In case of immediate danger to public safety, contact the competent emergency services directly. This page does not display any unconfirmed emergency number.',
    },
  }[locale];

  const visibleItems = items;

  const grouped = new Map<string, any[]>();
  for (const item of visibleItems) {
    const group = GROUPS.find((candidate) => candidate.codes.includes(item.code));
    const key = group?.key || 'other';
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(item);
  }

  const groupOrder = [...GROUPS.map((group) => group.key), 'other'].filter(
    (key) => (grouped.get(key)?.length || 0) > 0
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <header className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
          <PhoneCall className="w-7 h-7 text-[#FFCE20]" />
          <span>{labels.title}</span>
        </h1>
        <p className="text-sm text-blue-100 leading-relaxed max-w-4xl">{labels.subtitle}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-950 text-xs sm:text-sm leading-relaxed flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{labels.notice}</p>
        </div>
        <div className="rounded-2xl border border-blue-200 bg-[#EBF1FC] p-4 text-[#02346D] text-xs sm:text-sm leading-relaxed flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-[#0E57CC]" />
          <p>{labels.verifiedNotice}</p>
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          {labels.empty}
        </div>
      ) : (
        <div className="space-y-7">
          {groupOrder.map((groupKey) => {
            const groupItems = grouped.get(groupKey) || [];
            return (
              <section key={groupKey} className="space-y-3">
                <h2 className="text-lg font-extrabold text-[#02346D] flex items-center gap-2">
                  <span className="w-2 h-5 rounded-full bg-[#0E57CC]" />
                  <span>
                    {labels.groups[groupKey as keyof typeof labels.groups] || labels.groups.other}
                  </span>
                  <span className="text-xs font-bold text-slate-400">({groupItems.length})</span>
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {groupItems.map((item) => {
                    const Icon = ICONS[item.icon] || PhoneCall;
                    const color = item.colorHex || '#02346D';
                    const primaryPhones = extractPhones(item.phone);
                    const secondaryPhones = extractPhones(item.secondaryPhone).filter(
                      (number) => !primaryPhones.includes(number)
                    );
                    const hasAnyPhone = primaryPhones.length > 0 || secondaryPhones.length > 0;
                    const hoursText = pickLocalized(item.hoursJson, locale);
                    const hoursPending = isPlaceholderValue(hoursText);
                    const whenToCall = pickLocalized(item.whenToCallJson, locale);
                    const notes = pickLocalized(item.notesJson, locale);
                    const source = item.source;
                    const name = pickLocalized(item.nameJson, locale);

                    return (
                      <article
                        key={item.id}
                        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col gap-4"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${color}18`, color }}
                          >
                            <Icon className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-extrabold text-[#02346D] text-sm sm:text-base leading-snug">
                              {name}
                            </h3>
                            <p className="text-[11px] font-bold text-slate-400 mt-0.5">{item.code}</p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {primaryPhones.map((number) => (
                              <a
                                key={number}
                                href={telHref(number) || undefined}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#02346D] text-white text-sm font-extrabold hover:bg-[#012550] transition"
                              >
                                <Phone className="w-4 h-4" />
                                <span dir="ltr">{number}</span>
                              </a>
                            ))}

                            {secondaryPhones.map((number) => (
                              <a
                                key={number}
                                href={telHref(number) || undefined}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#02346D]/20 bg-[#EBF1FC] text-[#02346D] text-xs sm:text-sm font-extrabold hover:bg-[#E4EBF9] transition"
                                title={labels.secondary}
                              >
                                <Phone className="w-4 h-4" />
                                <span dir="ltr">{number}</span>
                              </a>
                            ))}

                            {!hasAnyPhone && (
                              <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                <span>{labels.pendingNumber}</span>
                                <span className="inline-flex items-center rounded-full bg-amber-200/70 px-2 py-0.5 text-[10px] font-extrabold">
                                  {labels.pendingBadge}
                                </span>
                              </span>
                            )}
                          </div>

                          {hasAnyPhone && (
                            <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                              <PhoneCall className="w-3.5 h-3.5" />
                              <span>{labels.call}</span>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div
                            className={`rounded-xl p-3 border text-xs ${
                              hoursPending
                                ? 'bg-amber-50/70 border-amber-200'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="font-extrabold text-[#02346D] flex items-center gap-1.5 mb-1">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{labels.hours}</span>
                            </div>
                            {hoursPending ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-900">
                                  <AlertTriangle className="w-3 h-3" />
                                  {labels.hoursPending}
                                </span>
                                <div className="font-mono text-[10px] text-amber-800 break-all">
                                  {hoursText}
                                </div>
                              </div>
                            ) : (
                              <div className="text-slate-700 font-semibold whitespace-pre-line">
                                {hoursText}
                              </div>
                            )}
                          </div>

                          <div className="rounded-xl p-3 border border-slate-200 bg-slate-50 text-xs">
                            <div className="font-extrabold text-[#02346D] mb-1">
                              {labels.whenToCall}
                            </div>
                            <div className="text-slate-700 leading-relaxed">{whenToCall}</div>
                          </div>
                        </div>

                        {notes && (
                          <div className="rounded-xl bg-[#F8FAFE] border border-slate-100 p-3 text-[11px] text-slate-600 leading-relaxed flex items-start gap-2">
                            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0E57CC]" />
                            <div>
                              <span className="font-bold text-[#02346D]">{labels.notes} : </span>
                              <span>{notes}</span>
                            </div>
                          </div>
                        )}

                        {source && (
                          <div className="text-[10px] text-slate-400 break-all">
                            <span className="font-bold">{labels.source} : </span>
                            <span dir="auto">{source}</span>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="bg-[#EBF1FC] border border-blue-100 rounded-2xl p-4 text-xs text-slate-700 leading-relaxed flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#0E57CC] shrink-0 mt-0.5" />
        <p>{labels.emergencyNote}</p>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-extrabold text-[#02346D] text-sm sm:text-base">{labels.relatedTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <Link
            href={localizeHref(locale, '/services/waste-calendar')}
            className="flex items-center gap-2 p-3 rounded-xl bg-[#EBF1FC]/70 hover:bg-[#E4EBF9] text-xs font-bold text-[#02346D] transition"
          >
            <CalendarDays className="w-4 h-4 text-[#0E57CC]" />
            <span>{labels.relatedCalendar}</span>
          </Link>
          <Link
            href={localizeHref(locale, '/faq')}
            className="flex items-center gap-2 p-3 rounded-xl bg-[#EBF1FC]/70 hover:bg-[#E4EBF9] text-xs font-bold text-[#02346D] transition"
          >
            <HelpCircle className="w-4 h-4 text-[#0E57CC]" />
            <span>{labels.relatedFaq}</span>
          </Link>
          <Link
            href={`${localizeHref(locale, '/faq')}#faq-dechets-hors-conteneurs`}
            className="flex items-center gap-2 p-3 rounded-xl bg-[#EBF1FC]/70 hover:bg-[#E4EBF9] text-xs font-bold text-[#02346D] transition"
          >
            <Trash2 className="w-4 h-4 text-[#148B5B]" />
            <span>{labels.relatedFines}</span>
          </Link>
          <Link
            href={localizeHref(locale, '/services/complaints')}
            className="flex items-center gap-2 p-3 rounded-xl bg-[#EBF1FC]/70 hover:bg-[#E4EBF9] text-xs font-bold text-[#02346D] transition"
          >
            <MessageSquareWarning className="w-4 h-4 text-[#7255B3]" />
            <span>{labels.relatedComplaints}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
