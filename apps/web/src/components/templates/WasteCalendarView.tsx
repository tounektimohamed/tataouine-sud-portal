'use client';

import { useMemo, useState } from 'react';
import { pickLocalized, WASTE_TYPE_LABELS, type LocaleCode, type WasteTypeCode } from '@tataouine/shared';
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  Info,
  List,
  MapPin,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { isPlaceholderValue, localizedLabel } from '@/lib/ter';

type Props = {
  locale: LocaleCode;
  quartiers: any[];
  creneaux: any[];
  alertes: any[];
  todayIso: string;
};

const DAY_NAMES: Record<LocaleCode, string[]> = {
  ar: ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'],
  fr: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};

function weekDayOf(date: Date): number {
  const d = date.getDay();
  return d === 0 ? 7 : d;
}

function startOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() - (weekDayOf(copy) - 1));
  return copy;
}

function formatDate(date: Date, locale: LocaleCode): string {
  const intlLocale = locale === 'ar' ? 'ar-TN' : locale === 'en' ? 'en-GB' : 'fr-TN';
  return new Intl.DateTimeFormat(intlLocale, { day: 'numeric', month: 'short' }).format(date);
}

function formatLongDate(date: Date, locale: LocaleCode): string {
  const intlLocale = locale === 'ar' ? 'ar-TN' : locale === 'en' ? 'en-GB' : 'fr-TN';
  return new Intl.DateTimeFormat(intlLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function WasteCalendarView({ locale, quartiers, creneaux, alertes, todayIso }: Props) {
  const [selectedQuartier, setSelectedQuartier] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [view, setView] = useState<'week' | 'all'>('week');

  const today = useMemo(() => new Date(todayIso), [todayIso]);
  const weekStart = useMemo(() => startOfWeek(today), [today]);
  const weekDates = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + index);
        return date;
      }),
    [weekStart]
  );

  const labels = {
    ar: {
      title: 'رُزنامة جمع الفضلات حسب الحي',
      subtitle:
        'أيام وساعات ونوع جمع الفضلات في قطاعات بلدية تطاوين الجنوبية، مع التنبيهات الاستثنائية. تُعرض فقط المعطيات المؤكدة أو المُشار إليها بوضوح كبيانات في انتظار الاستكمال.',
      print: 'طباعة الرزنامة',
      weekView: 'هذا الأسبوع',
      allView: 'كل الأوقات',
      quartier: 'الحي / القطاع',
      allQuartiers: 'كل الأحياء والقطاعات',
      wasteType: 'نوع الفضلات',
      allTypes: 'كل الأنواع',
      noAlert: 'لا توجد تنبيهات استثنائية جارية حالياً.',
      alerts: 'تنبيهات استثنائية',
      thisWeek: 'أسبوع',
      noSlotDay: 'لا يوجد توقيت محدد',
      toComplete: 'معطيات في انتظار الاستكمال',
      pendingDay: 'اليوم غير محدد',
      pendingTime: 'التوقيت غير محدد',
      pendingType: 'نوع الجمع غير محدد',
      remark: 'ملاحظة',
      noResults: 'لا توجد أوقات جمع مطابقة للفلاتر المختارة حالياً.',
      resultCount: 'أوقات معروضة',
      sourceNote:
        'ملاحظة: لم تتضمن الوثائق المصدرية المتاحة جدولاً تفصيلياً لأيام وساعات الجمع حسب الأحياء. يمكن للمصلحة الفنية استكمال الجدول من لوحة التحكم.',
      printDate: 'تاريخ الطباعة',
      weekOf: 'أسبوع من',
      dataPendingBadge: 'في انتظار الاستكمال',
    },
    fr: {
      title: 'Calendrier de collecte des déchets par quartier',
      subtitle:
        'Jours, horaires et types de collecte pour les quartiers et secteurs de Tataouine Sud, avec les alertes exceptionnelles. Seules les données confirmées ou clairement signalées comme à compléter sont affichées.',
      print: 'Imprimer le calendrier',
      weekView: 'Cette semaine',
      allView: 'Tous les créneaux',
      quartier: 'Quartier / secteur',
      allQuartiers: 'Tous les quartiers et secteurs',
      wasteType: 'Type de déchets',
      allTypes: 'Tous les types',
      noAlert: 'Aucune alerte exceptionnelle en cours.',
      alerts: 'Alertes exceptionnelles',
      thisWeek: 'Semaine du',
      noSlotDay: 'Aucun horaire défini',
      toComplete: 'Données à compléter',
      pendingDay: 'Jour à préciser',
      pendingTime: 'Horaire à préciser',
      pendingType: 'Type de collecte à préciser',
      remark: 'Remarque',
      noResults: 'Aucun créneau de collecte ne correspond aux filtres sélectionnés pour le moment.',
      resultCount: 'créneaux affichés',
      sourceNote:
        'Remarque : les documents sources disponibles ne contiennent pas de planning détaillé des jours et horaires de collecte par quartier. Le service technique peut compléter le calendrier depuis la console CMS.',
      printDate: 'Date d’impression',
      weekOf: 'Semaine du',
      dataPendingBadge: 'À compléter',
    },
    en: {
      title: 'Waste collection calendar by neighbourhood',
      subtitle:
        'Collection days, times and waste types for Tataouine South neighbourhoods and sectors, including exceptional alerts. Only confirmed data or data clearly marked as pending is displayed.',
      print: 'Print calendar',
      weekView: 'This week',
      allView: 'All time slots',
      quartier: 'Neighbourhood / sector',
      allQuartiers: 'All neighbourhoods and sectors',
      wasteType: 'Waste type',
      allTypes: 'All types',
      noAlert: 'No exceptional alert currently active.',
      alerts: 'Exceptional alerts',
      thisWeek: 'Week of',
      noSlotDay: 'No time defined',
      toComplete: 'Data to be completed',
      pendingDay: 'Day to be specified',
      pendingTime: 'Time to be specified',
      pendingType: 'Collection type to be specified',
      remark: 'Remark',
      noResults: 'No collection slot matches the selected filters yet.',
      resultCount: 'slots displayed',
      sourceNote:
        'Note: the available source documents do not include a detailed collection-day and time schedule by neighbourhood. The technical service can complete the calendar from the CMS console.',
      printDate: 'Print date',
      weekOf: 'Week of',
      dataPendingBadge: 'To be completed',
    },
  }[locale];

  const wasteTypes = Object.keys(WASTE_TYPE_LABELS) as WasteTypeCode[];

  const filteredCreneaux = useMemo(
    () =>
      creneaux.filter((slot) => {
        if (selectedQuartier !== 'all' && slot.quartierId !== selectedQuartier) return false;
        if (selectedType !== 'all' && slot.wasteType !== selectedType) return false;
        return true;
      }),
    [creneaux, selectedQuartier, selectedType]
  );

  const visibleQuartiers = useMemo(
    () =>
      selectedQuartier === 'all'
        ? quartiers
        : quartiers.filter((quartier) => quartier.id === selectedQuartier),
    [quartiers, selectedQuartier]
  );

  const alertStyles: Record<string, string> = {
    INFO: 'bg-sky-50 border-sky-300 text-sky-900',
    WARNING: 'bg-amber-50 border-amber-300 text-amber-950',
    URGENT: 'bg-red-50 border-red-300 text-red-950',
  };

  const renderSlot = (slot: any) => {
    const wasteLabel =
      WASTE_TYPE_LABELS[slot.wasteType as WasteTypeCode]?.[locale] ||
      WASTE_TYPE_LABELS.NON_RENSEIGNE[locale];
    const pendingTime = isPlaceholderValue(slot.timeLabel);
    const pendingType = slot.wasteType === 'NON_RENSEIGNE';
    const remark = pickLocalized(slot.remarkJson, locale);
    return (
      <div
        key={slot.id}
        className={`rounded-xl border p-3 text-xs space-y-2 ${
          pendingTime || pendingType
            ? 'bg-amber-50/80 border-amber-200'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-1.5 font-extrabold text-[#02346D]">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{pendingTime ? labels.pendingTime : slot.timeLabel}</span>
        </div>
        <div
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
            pendingType ? 'bg-amber-100 text-amber-900' : 'bg-[#E4EBF9] text-[#02346D]'
          }`}
        >
          {pendingType ? labels.pendingType : wasteLabel}
        </div>
        {remark && (
          <p className="text-[11px] leading-relaxed text-slate-600">
            <span className="font-bold">{labels.remark} : </span>
            {remark}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6 print:max-w-none print:p-0">
      {/* En-tête */}
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm print:bg-white print:text-black print:border print:border-slate-300 print:shadow-none">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
              <CalendarDays className="w-7 h-7 text-[#FFCE20] print:text-[#02346D]" />
              <span>{labels.title}</span>
            </h1>
            <p className="text-sm text-blue-100 leading-relaxed print:text-slate-600">{labels.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="print:hidden inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFCE20] text-[#02346D] text-sm font-extrabold hover:bg-[#ffd84d] transition cursor-pointer shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>{labels.print}</span>
          </button>
        </div>
        <div className="hidden print:block mt-3 text-xs text-slate-600">
          {labels.printDate} : {formatLongDate(today, locale)}
        </div>
      </div>

      {/* Bandeau d'alertes exceptionnelles */}
      <section aria-label={labels.alerts} className="space-y-3 print:break-inside-avoid">
        {alertes.length > 0 ? (
          alertes.map((alert) => {
            const style = alertStyles[alert.level] || alertStyles.WARNING;
            const starts = alert.startsAt ? new Date(alert.startsAt) : null;
            const ends = alert.endsAt ? new Date(alert.endsAt) : null;
            return (
              <div
                key={alert.id}
                role="alert"
                className={`rounded-2xl border-2 p-4 sm:p-5 flex items-start gap-3 ${style}`}
              >
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-extrabold text-sm sm:text-base">
                    {pickLocalized(alert.titleJson, locale)}
                  </div>
                  <div className="text-sm leading-relaxed whitespace-pre-line">
                    {pickLocalized(alert.messageJson, locale)}
                  </div>
                  {(starts || ends) && (
                    <div className="text-xs font-semibold opacity-80">
                      {starts ? formatLongDate(starts, locale) : '…'} —{' '}
                      {ends ? formatLongDate(ends, locale) : '…'}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-900 p-4 flex items-center gap-3 text-sm font-semibold">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <span>{labels.noAlert}</span>
          </div>
        )}
      </section>

      {/* Filtres */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="waste-quartier" className="block text-xs font-bold text-slate-600 mb-1">
              <MapPin className="w-3.5 h-3.5 inline me-1" />
              {labels.quartier}
            </label>
            <select
              id="waste-quartier"
              value={selectedQuartier}
              onChange={(event) => setSelectedQuartier(event.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            >
              <option value="all">{labels.allQuartiers}</option>
              {quartiers.map((quartier) => (
                <option key={quartier.id} value={quartier.id}>
                  {localizedLabel(locale, {
                    ar: pickLocalized(quartier.nameJson, 'ar'),
                    fr: pickLocalized(quartier.nameJson, 'fr'),
                    en: pickLocalized(quartier.nameJson, 'en'),
                  })}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="waste-type" className="block text-xs font-bold text-slate-600 mb-1">
              {labels.wasteType}
            </label>
            <select
              id="waste-type"
              value={selectedType}
              onChange={(event) => setSelectedType(event.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            >
              <option value="all">{labels.allTypes}</option>
              {wasteTypes.map((type) => (
                <option key={type} value={type}>
                  {WASTE_TYPE_LABELS[type][locale]}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 flex flex-col sm:flex-row sm:items-end gap-2">
            <div className="flex rounded-xl bg-[#EBF1FC] p-1 w-full sm:w-auto" role="group">
              <button
                type="button"
                onClick={() => setView('week')}
                aria-pressed={view === 'week'}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  view === 'week' ? 'bg-[#02346D] text-white shadow-xs' : 'text-[#02346D] hover:bg-white/70'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                {labels.weekView}
              </button>
              <button
                type="button"
                onClick={() => setView('all')}
                aria-pressed={view === 'all'}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  view === 'all' ? 'bg-[#02346D] text-white shadow-xs' : 'text-[#02346D] hover:bg-white/70'
                }`}
              >
                <List className="w-4 h-4" />
                {labels.allView}
              </button>
            </div>
            <div className="text-xs font-bold text-slate-500 sm:ms-auto">
              {filteredCreneaux.length} {labels.resultCount}
            </div>
          </div>
        </div>
      </section>

      {/* Calendrier */}
      {visibleQuartiers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          {labels.noResults}
        </div>
      ) : (
        <div className="space-y-5">
          {visibleQuartiers.map((quartier) => {
            const allSlots = filteredCreneaux.filter((slot) => slot.quartierId === quartier.id);
            const pendingSlots = allSlots.filter((slot) => slot.dayOfWeek === null);
            const scheduledSlots = allSlots.filter((slot) => slot.dayOfWeek !== null);
            const hasAnything = allSlots.length > 0;
            const quartierName = pickLocalized(quartier.nameJson, locale);
            const quartierDescription = pickLocalized(quartier.descriptionJson, locale);

            return (
              <section
                key={quartier.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden print:break-inside-avoid print:shadow-none"
              >
                <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-2 bg-[#F8FAFE]">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#02346D] flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#0E57CC]" />
                      <span>{quartierName}</span>
                    </h2>
                    {quartierDescription && (
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{quartierDescription}</p>
                    )}
                  </div>
                  {(!hasAnything || allSlots.some((slot) => slot.dayOfWeek === null)) && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-extrabold w-fit">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {labels.dataPendingBadge}
                    </span>
                  )}
                </div>

                <div className="p-4 sm:p-5 space-y-5">
                  {!hasAnything && (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500 flex items-center gap-2">
                      <Info className="w-4 h-4 shrink-0" />
                      <span>{labels.noResults}</span>
                    </div>
                  )}

                  {view === 'week' && hasAnything && (
                    <>
                      <div className="text-xs font-bold text-slate-500">
                        {labels.weekOf} {formatDate(weekDates[0], locale)} — {formatDate(weekDates[6], locale)}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                        {weekDates.map((date, index) => {
                          const dayNumber = index + 1;
                          const daySlots = scheduledSlots.filter((slot) => slot.dayOfWeek === dayNumber);
                          const isToday =
                            date.getFullYear() === today.getFullYear() &&
                            date.getMonth() === today.getMonth() &&
                            date.getDate() === today.getDate();
                          return (
                            <div
                              key={dayNumber}
                              className={`rounded-xl border p-3 min-h-[118px] space-y-2 ${
                                isToday
                                  ? 'border-[#0E57CC] bg-[#EBF1FC]/60'
                                  : 'border-slate-200 bg-slate-50/50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <div className="text-xs font-extrabold text-[#02346D]">
                                  {DAY_NAMES[locale][index]}
                                </div>
                                <div
                                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                                    isToday ? 'bg-[#02346D] text-white' : 'bg-white text-slate-500 border border-slate-200'
                                  }`}
                                >
                                  {formatDate(date, locale)}
                                </div>
                              </div>
                              {daySlots.length > 0 ? (
                                <div className="space-y-2">{daySlots.map(renderSlot)}</div>
                              ) : (
                                <div className="text-[11px] text-slate-400 pt-2">{labels.noSlotDay}</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {view === 'week' && pendingSlots.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                      <div className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        {labels.toComplete} ({labels.pendingDay})
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {pendingSlots.map(renderSlot)}
                      </div>
                    </div>
                  )}

                  {view === 'all' && hasAnything && (
                    <div className="space-y-3">
                      {[...scheduledSlots, ...pendingSlots].map((slot) => (
                        <div
                          key={slot.id}
                          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start p-3 rounded-xl bg-slate-50 border border-slate-200"
                        >
                          <div className="md:col-span-3 text-xs font-extrabold text-[#02346D]">
                            {slot.dayOfWeek
                              ? DAY_NAMES[locale][slot.dayOfWeek - 1]
                              : labels.pendingDay}
                          </div>
                          <div className="md:col-span-9">{renderSlot(slot)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="bg-[#EBF1FC] border border-blue-100 rounded-2xl p-4 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#0E57CC] shrink-0 mt-0.5" />
        <p>{labels.sourceNote}</p>
      </div>
    </div>
  );
}
