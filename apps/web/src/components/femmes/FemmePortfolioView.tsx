'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { pickLocalized, PLACEHOLDER_TATAOUINE, type LocaleCode } from '@tataouine/shared';
import {
  ArrowLeft,
  BadgeCheck,
  ChevronLeft,
  Eye,
  Facebook,
  Globe,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { localizeHref } from '@/lib/i18n';

function isPlaceholder(value: unknown): boolean {
  return !value || String(value).trim() === '' || String(value).includes(PLACEHOLDER_TATAOUINE);
}

function whatsappHref(value: string, text?: string): string {
  const digits = value.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function FemmePortfolioView({
  locale,
  portfolio,
}: {
  locale: LocaleCode;
  portfolio: any;
}) {
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [reportError, setReportError] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [report, setReport] = useState({
    reason: 'INCORRECT_INFORMATION',
    details: '',
    reporterName: '',
    reporterEmail: '',
    honeypot: '',
  });

  useEffect(() => {
    if (typeof window !== 'undefined') setShareUrl(window.location.href);
  }, []);

  const labels = {
    ar: {
      back: 'كل صفحات النساء المنتجات',
      activity: 'النشاط',
      category: 'الصنف',
      location: 'الموقع',
      products: 'المنتجات',
      savoirFaire: 'المهارة والمنهجية',
      gallery: 'معرض الصور',
      contact: 'معلومات الاتصال',
      contactHidden: 'لم تختَر صاحبة النشاط إظهار معلومات الاتصال.',
      contactHelp: 'الاتصال يتم مباشرة مع صاحبة النشاط. البلدية لا تتوسط في المعاملات التجارية.',
      share: 'مشاركة الصفحة',
      shareWhatsapp: 'مشاركة عبر واتساب',
      shareFacebook: 'مشاركة عبر فيسبوك',
      copyLink: 'نسخ الرابط',
      copied: 'تم نسخ الرابط',
      report: 'الإبلاغ عن محتوى',
      reportTitle: 'الإبلاغ عن هذه الصفحة',
      reportText: 'سيتم إرسال إبلاغ إلى الفريق البلدي للمراجعة. لا تنشر معلومات شخصية حساسة.',
      reportReason: 'سبب الإبلاغ',
      reportDetails: 'تفاصيل (اختياري)',
      reportName: 'الاسم (اختياري)',
      reportEmail: 'البريد الإلكتروني (اختياري)',
      reportSend: 'إرسال الإبلاغ',
      reportCancel: 'إلغاء',
      reportSuccess: 'تم تسجيل الإبلاغ. شكراً لمساهمتك.',
      reportFailed: 'تعذر إرسال الإبلاغ. حاول لاحقاً.',
      reasons: {
        INCORRECT_INFORMATION: 'معلومات غير صحيحة',
        INAPPROPRIATE_CONTENT: 'محتوى غير لائق',
        CONTACT_ABUSE: 'استغلال معلومات الاتصال',
        OTHER: 'سبب آخر',
      },
      demoBanner: 'DÉMO — صفحة تجريبية للعرض، قابلة للحذف من طرف البلدية.',
      featured: 'نشاط مميز',
      price: 'سعر إرشادي',
      pricePending: 'السعر غير محدد',
      views: 'مشاهدة',
      published: 'نُشرت',
      call: 'اتصال',
      whatsapp: 'واتساب',
      email: 'بريد إلكتروني',
      notProvided: 'غير منشور',
      municipalNote: 'صفحة منشورة بعد المراجعة البلدية. المحتوى مسؤولية صاحبة النشاط.',
    },
    fr: {
      back: 'Tous les portfolios de femmes entrepreneures',
      activity: 'Activité',
      category: 'Catégorie',
      location: 'Localisation',
      products: 'Produits',
      savoirFaire: 'Savoir-faire',
      gallery: 'Galerie photos',
      contact: 'Coordonnées',
      contactHidden: 'La porteuse n’a pas choisi d’afficher ses coordonnées.',
      contactHelp: 'Le contact se fait directement avec la porteuse. La municipalité n’intervient pas dans les transactions commerciales.',
      share: 'Partager cette page',
      shareWhatsapp: 'Partager sur WhatsApp',
      shareFacebook: 'Partager sur Facebook',
      copyLink: 'Copier le lien',
      copied: 'Lien copié',
      report: 'Signaler un contenu',
      reportTitle: 'Signaler cette page',
      reportText: 'Un signalement sera transmis à l’équipe municipale pour examen. Ne publiez pas de données personnelles sensibles.',
      reportReason: 'Motif du signalement',
      reportDetails: 'Précisions (optionnel)',
      reportName: 'Nom (optionnel)',
      reportEmail: 'E-mail (optionnel)',
      reportSend: 'Envoyer le signalement',
      reportCancel: 'Annuler',
      reportSuccess: 'Signalement enregistré. Merci de votre contribution.',
      reportFailed: 'Impossible d’envoyer le signalement. Réessayez plus tard.',
      reasons: {
        INCORRECT_INFORMATION: 'Information incorrecte',
        INAPPROPRIATE_CONTENT: 'Contenu inapproprié',
        CONTACT_ABUSE: 'Usage abusif des coordonnées',
        OTHER: 'Autre motif',
      },
      demoBanner: 'DÉMO — page de démonstration, supprimable par la municipalité.',
      featured: 'Mise en avant',
      price: 'Prix indicatif',
      pricePending: 'Prix non renseigné',
      views: 'vues',
      published: 'Publié',
      call: 'Appeler',
      whatsapp: 'WhatsApp',
      email: 'E-mail',
      notProvided: 'Non publié',
      municipalNote: 'Page publiée après validation municipale. Le contenu relève de la responsabilité de la porteuse.',
    },
    en: {
      back: 'All women entrepreneurs portfolios',
      activity: 'Activity',
      category: 'Category',
      location: 'Location',
      products: 'Products',
      savoirFaire: 'Know-how',
      gallery: 'Photo gallery',
      contact: 'Contact details',
      contactHidden: 'The owner has chosen not to display contact details.',
      contactHelp: 'Contact happens directly with the owner. The municipality does not take part in commercial transactions.',
      share: 'Share this page',
      shareWhatsapp: 'Share on WhatsApp',
      shareFacebook: 'Share on Facebook',
      copyLink: 'Copy link',
      copied: 'Link copied',
      report: 'Report content',
      reportTitle: 'Report this page',
      reportText: 'A report will be sent to the municipal team for review. Do not post sensitive personal data.',
      reportReason: 'Reason for report',
      reportDetails: 'Details (optional)',
      reportName: 'Name (optional)',
      reportEmail: 'Email (optional)',
      reportSend: 'Send report',
      reportCancel: 'Cancel',
      reportSuccess: 'Report recorded. Thank you for your contribution.',
      reportFailed: 'Could not send the report. Please try again later.',
      reasons: {
        INCORRECT_INFORMATION: 'Incorrect information',
        INAPPROPRIATE_CONTENT: 'Inappropriate content',
        CONTACT_ABUSE: 'Abusive use of contact details',
        OTHER: 'Other reason',
      },
      demoBanner: 'DÉMO — demo page, removable by the municipality.',
      featured: 'Featured',
      price: 'Indicative price',
      pricePending: 'Price not provided',
      views: 'views',
      published: 'Published',
      call: 'Call',
      whatsapp: 'WhatsApp',
      email: 'Email',
      notProvided: 'Not published',
      municipalNote: 'Page published after municipal validation. Content is the responsibility of the owner.',
    },
  }[locale];

  const gallery = useMemo(
    () =>
      (Array.isArray(portfolio.medias) ? portfolio.medias : [])
        .filter((media: any) => media.kind === 'GALLERY' || media.kind === 'COVER')
        .filter((media: any) => media.url),
    [portfolio.medias]
  );

  const visibleContacts = [
    portfolio.contactPhone
      ? {
          key: 'phone',
          icon: Phone,
          label: labels.call,
          value: portfolio.contactPhone,
          href: `tel:${portfolio.contactPhone.replace(/\s/g, '')}`,
        }
      : null,
    portfolio.contactWhatsapp
      ? {
          key: 'whatsapp',
          icon: MessageCircle,
          label: labels.whatsapp,
          value: portfolio.contactWhatsapp,
          href: whatsappHref(portfolio.contactWhatsapp),
        }
      : null,
    portfolio.contactEmail
      ? {
          key: 'email',
          icon: Mail,
          label: labels.email,
          value: portfolio.contactEmail,
          href: `mailto:${portfolio.contactEmail}`,
        }
      : null,
    portfolio.contactWebsite
      ? {
          key: 'website',
          icon: Globe,
          label: 'Website',
          value: portfolio.contactWebsite,
          href: portfolio.contactWebsite,
        }
      : null,
    portfolio.contactFacebook
      ? {
          key: 'facebook',
          icon: Facebook,
          label: 'Facebook',
          value: portfolio.contactFacebook,
          href: portfolio.contactFacebook,
        }
      : null,
    portfolio.contactInstagram
      ? {
          key: 'instagram',
          icon: Instagram,
          label: 'Instagram',
          value: portfolio.contactInstagram,
          href: portfolio.contactInstagram,
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    icon: any;
    label: string;
    value: string;
    href: string;
  }>;

  const shareText = `${portfolio.publicName} — ${labels.share}`;
  const whatsappShare = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  const facebookShare = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const submitReport = async (event: React.FormEvent) => {
    event.preventDefault();
    setReportBusy(true);
    setReportError('');
    try {
      await apiFetch(`/femmes/${portfolio.slug}/signaler`, {
        method: 'POST',
        body: JSON.stringify(report),
      });
      setReportSent(true);
      setReportOpen(false);
    } catch (error) {
      setReportError(error instanceof Error ? error.message : labels.reportFailed);
    } finally {
      setReportBusy(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href={localizeHref(locale, '/femmes')}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#02346D] hover:underline"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        {labels.back}
      </Link>

      {portfolio.isDemo && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-extrabold text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          {labels.demoBanner}
        </div>
      )}

      <article className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="relative h-56 sm:h-72 bg-gradient-to-br from-[#02346D] via-[#0E57CC] to-[#148B5B]">
          {portfolio.coverUrl ? (
            <img
              src={portfolio.coverUrl}
              alt={pickLocalized(portfolio.activityNameJson, locale) || portfolio.publicName}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Sparkles className="w-20 h-20 text-white/35" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
          <div className="absolute bottom-4 start-4 end-4 flex flex-wrap items-end gap-3">
            {portfolio.logoUrl && (
              <img
                src={portfolio.logoUrl}
                alt=""
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white shadow-lg bg-white"
              />
            )}
            <div className="min-w-0 text-white">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                {portfolio.isFeatured && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFCE20] text-[#02346D] text-[10px] font-extrabold">
                    <BadgeCheck className="w-3 h-3" />
                    {labels.featured}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">
                  {pickLocalized(portfolio.category?.nameJson, locale)}
                </span>
              </div>
              <h1 className="text-xl sm:text-3xl font-extrabold leading-tight drop-shadow-sm">
                {portfolio.publicName}
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-blue-100 mt-0.5">
                {pickLocalized(portfolio.activityNameJson, locale)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <section className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-500">
                {portfolio.category && (
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#0E57CC]" />
                    {pickLocalized(portfolio.category.nameJson, locale)}
                  </span>
                )}
                {(portfolio.quartier || portfolio.zoneLabel) && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#148B5B]" />
                    {[
                      portfolio.quartier ? pickLocalized(portfolio.quartier.nameJson, locale) : null,
                      isPlaceholder(portfolio.zoneLabel) ? null : portfolio.zoneLabel,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                )}
                {typeof portfolio.viewsCount === 'number' && (
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    {portfolio.viewsCount} {labels.views}
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {pickLocalized(portfolio.bioJson, locale)}
              </p>
              {pickLocalized(portfolio.savoirFaireJson, locale) && (
                <div className="rounded-2xl bg-[#F4F7FD] border border-slate-100 p-4">
                  <h2 className="text-sm font-extrabold text-[#02346D] mb-1">{labels.savoirFaire}</h2>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {pickLocalized(portfolio.savoirFaireJson, locale)}
                  </p>
                </div>
              )}
            </section>

            {(Array.isArray(portfolio.blocs) ? portfolio.blocs : [])
              .filter((block: any) => block.isVisible !== false)
              .map((block: any) => {
                const content = block.contentJson || {};
                if (block.type === 'TEXT') {
                  const title = pickLocalized(content.title, locale);
                  const body = pickLocalized(content.body, locale);
                  if (!body) return null;
                  return (
                    <section key={block.id} className="space-y-2">
                      {title && (
                        <h2 className="text-base font-extrabold text-[#02346D]">{title}</h2>
                      )}
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{body}</p>
                    </section>
                  );
                }
                if (block.type === 'IMAGE' && content.url) {
                  return (
                    <figure key={block.id} className="space-y-1.5">
                      <img
                        src={content.url}
                        alt={pickLocalized(content.alt, locale) || ''}
                        className="w-full rounded-2xl border border-slate-200 max-h-[520px] object-contain bg-slate-50"
                        loading="lazy"
                      />
                      {pickLocalized(content.caption, locale) && (
                        <figcaption className="text-xs text-slate-500">
                          {pickLocalized(content.caption, locale)}
                        </figcaption>
                      )}
                    </figure>
                  );
                }
                if (block.type === 'GALLERY' && Array.isArray(content.urls) && content.urls.length > 0) {
                  return (
                    <section key={block.id} className="space-y-2">
                      <h2 className="text-base font-extrabold text-[#02346D]">{labels.gallery}</h2>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {content.urls.map((url: string, index: number) => (
                          <img
                            key={`${url}-${index}`}
                            src={url}
                            alt=""
                            className="w-full h-32 sm:h-40 object-cover rounded-xl border border-slate-200 bg-slate-50"
                            loading="lazy"
                          />
                        ))}
                      </div>
                    </section>
                  );
                }
                return null;
              })}

            {Array.isArray(portfolio.produits) && portfolio.produits.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base font-extrabold text-[#02346D]">{labels.products}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {portfolio.produits
                    .filter((product: any) => product.isActive !== false)
                    .map((product: any) => (
                      <div
                        key={product.id}
                        className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col"
                      >
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={pickLocalized(product.nameJson, locale)}
                            className="w-full h-36 object-cover bg-slate-50"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-20 bg-gradient-to-br from-[#EBF1FC] to-[#F4F7FD] flex items-center justify-center">
                            <Sparkles className="w-7 h-7 text-[#0E57CC]/40" />
                          </div>
                        )}
                        <div className="p-3.5 space-y-1.5">
                          <h3 className="text-sm font-extrabold text-[#02346D]">
                            {pickLocalized(product.nameJson, locale)}
                          </h3>
                          {pickLocalized(product.descriptionJson, locale) && (
                            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                              {pickLocalized(product.descriptionJson, locale)}
                            </p>
                          )}
                          <div className="text-[11px] font-bold text-slate-500 pt-1">
                            {product.priceLabel && !isPlaceholder(product.priceLabel)
                              ? `${labels.price} : ${product.priceLabel}`
                              : labels.pricePending}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {gallery.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-base font-extrabold text-[#02346D]">{labels.gallery}</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {gallery.map((media: any) => (
                    <img
                      key={media.id}
                      src={media.url}
                      alt={pickLocalized(media.altJson, locale) || ''}
                      className="w-full h-32 sm:h-40 object-cover rounded-xl border border-slate-200 bg-slate-50"
                      loading="lazy"
                    />
                  ))}
                </div>
              </section>
            )}

            <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-3">
              {labels.municipalNote}
            </p>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-[#F8FAFE] p-4 space-y-3">
              <h2 className="text-sm font-extrabold text-[#02346D] flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#0E57CC]" />
                {labels.share}
              </h2>
              <div className="grid grid-cols-1 gap-2">
                <a
                  href={whatsappShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#148B5B] text-white text-xs font-extrabold hover:opacity-90 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  {labels.shareWhatsapp}
                </a>
                <a
                  href={facebookShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#1877F2] text-white text-xs font-extrabold hover:opacity-90 transition"
                >
                  <Facebook className="w-4 h-4" />
                  {labels.shareFacebook}
                </a>
                <button
                  type="button"
                  onClick={copyLink}
                  className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-[#02346D] text-xs font-extrabold hover:bg-[#EBF1FC] transition cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  {copied ? labels.copied : labels.copyLink}
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <h2 className="text-sm font-extrabold text-[#02346D]">{labels.contact}</h2>
              {visibleContacts.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">{labels.contactHidden}</p>
              ) : (
                <div className="space-y-2">
                  {visibleContacts.map((contact) => {
                    const Icon = contact.icon;
                    return (
                      <a
                        key={contact.key}
                        href={contact.href}
                        target={contact.key === 'phone' || contact.key === 'email' ? undefined : '_blank'}
                        rel={contact.key === 'phone' || contact.key === 'email' ? undefined : 'noopener noreferrer'}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-[#EBF1FC] transition"
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#EBF1FC] text-[#02346D] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11px] font-extrabold text-slate-500">
                            {contact.label}
                          </span>
                          <span className="block text-xs font-bold text-[#02346D] truncate" dir="ltr">
                            {contact.value}
                          </span>
                        </span>
                      </a>
                    );
                  })}
                </div>
              )}
              <p className="text-[11px] text-slate-500 leading-relaxed">{labels.contactHelp}</p>
            </section>

            <button
              type="button"
              onClick={() => {
                setReportOpen(true);
                setReportSent(false);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-extrabold hover:bg-amber-100 transition cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              {labels.report}
            </button>
            {reportSent && (
              <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                {labels.reportSuccess}
              </p>
            )}
          </aside>
        </div>
      </article>

      {reportOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="femme-report-title"
        >
          <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="femme-report-title" className="text-base font-extrabold text-[#02346D]">
                  {labels.reportTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{labels.reportText}</p>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label={labels.reportCancel}
                className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={submitReport} className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-extrabold text-slate-600">{labels.reportReason}</span>
                <select
                  value={report.reason}
                  onChange={(event) => setReport({ ...report, reason: event.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {Object.entries(labels.reasons).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-extrabold text-slate-600">{labels.reportDetails}</span>
                <textarea
                  value={report.details}
                  onChange={(event) => setReport({ ...report, details: event.target.value })}
                  maxLength={2000}
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-extrabold text-slate-600">{labels.reportName}</span>
                  <input
                    value={report.reporterName}
                    onChange={(event) => setReport({ ...report, reporterName: event.target.value })}
                    maxLength={120}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-extrabold text-slate-600">{labels.reportEmail}</span>
                  <input
                    type="email"
                    value={report.reporterEmail}
                    onChange={(event) => setReport({ ...report, reporterEmail: event.target.value })}
                    maxLength={160}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </label>
              </div>
              <input
                type="text"
                value={report.honeypot}
                onChange={(event) => setReport({ ...report, honeypot: event.target.value })}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />
              {reportError && (
                <p className="text-xs font-bold text-red-700 bg-red-50 rounded-xl p-3">{reportError}</p>
              )}
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold hover:bg-slate-200 cursor-pointer"
                >
                  {labels.reportCancel}
                </button>
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold hover:bg-[#012550] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {labels.reportSend}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex justify-center pb-2">
        <Link
          href={localizeHref(locale, '/femmes')}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#02346D] hover:underline"
        >
          <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
          {labels.back}
        </Link>
      </div>
    </div>
  );
}
