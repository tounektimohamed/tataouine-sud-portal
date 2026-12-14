import Link from 'next/link';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { ExternalLink, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { localizeHref, tUi } from '@/lib/i18n';
import { extractPhones, isPlaceholderValue, pendingLabel, telHref } from '@/lib/ter';

export function PortalFooter({
  locale,
  settings,
  footerCols,
  translations,
}: {
  locale: LocaleCode;
  settings: Record<string, any>;
  footerCols: Record<string, any[]>;
  translations?: Record<string, any>;
}) {
  const brandName = pickLocalized(
    settings?.general?.municipalityName,
    locale,
    'Commune de Tataouine Sud'
  );
  const copyright = pickLocalized(
    settings?.general?.copyright,
    locale,
    '© 2026 Commune de Tataouine Sud'
  );
  const contact = settings?.contact || {};
  const logoUrl = settings?.general?.logoUrl || '/images/coat-of-arms-tataouine.png';

  const address = pickLocalized(contact.address, locale);
  const phone = String(contact.phone || '').trim();
  const phones = extractPhones(phone);
  const phonePending = isPlaceholderValue(phone);
  const email = String(contact.email || '').trim();
  const emailPending = isPlaceholderValue(email);
  const workingHours = pickLocalized(contact.workingHours, locale);
  const pending = pendingLabel(locale);
  const hasContact = Boolean(address || phone || email || workingHours);

  return (
    <footer className="bg-[#02346D] text-white mt-16">
      <div className="geometric-frieze" />
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
        {/* Colonne Marque */}
        <div className="lg:col-span-1 space-y-4">
          <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl">
            <img src={logoUrl} alt={brandName} className="h-12 w-auto bg-white rounded-lg p-1" />
            <div>
              <div className="font-bold text-sm">{brandName}</div>
              <div className="text-xs text-[#FFCE20]">بلدية تطاوين الجنوبية</div>
            </div>
          </div>
          <p className="text-xs text-blue-100/80 leading-relaxed">
            {pickLocalized(settings?.general?.governorateBanner, locale)}
          </p>
        </div>

        {/* Col 1 : La Municipalité */}
        <div>
          <h3 className="font-bold text-sm text-[#FFCE20] mb-3">{tUi(locale, 'municipalityCol', translations)}</h3>
          <ul className="space-y-2 text-xs text-blue-100">
            {(footerCols.FOOTER_COL_1 || []).map((item) => (
              <li key={item.id}>
                <Link href={localizeHref(locale, item.href)} className="hover:text-[#FFCE20] transition">
                  {pickLocalized(item.labelJson, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 2 : Services Municipaux */}
        <div>
          <h3 className="font-bold text-sm text-[#FFCE20] mb-3">{tUi(locale, 'servicesCol', translations)}</h3>
          <ul className="space-y-2 text-xs text-blue-100">
            {(footerCols.FOOTER_COL_2 || []).map((item) => (
              <li key={item.id}>
                <Link href={localizeHref(locale, item.href)} className="hover:text-[#FFCE20] transition">
                  {pickLocalized(item.labelJson, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 3 : Liens Utiles */}
        <div>
          <h3 className="font-bold text-sm text-[#FFCE20] mb-3">{tUi(locale, 'usefulLinksCol', translations)}</h3>
          <ul className="space-y-2 text-xs text-blue-100">
            {(footerCols.FOOTER_COL_3 || []).map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#FFCE20] transition"
                >
                  <span>{pickLocalized(item.labelJson, locale)}</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 4 : Coordonnées CMS */}
        {hasContact && (
          <div>
            <h3 className="font-bold text-sm text-[#FFCE20] mb-3">{tUi(locale, 'contactCol', translations)}</h3>
            <ul className="space-y-2.5 text-xs text-blue-100">
              {address && (
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#FFCE20] shrink-0 mt-0.5" />
                  <span>{address}</span>
                </li>
              )}
              {phone && (
                <li className="flex items-start gap-2">
                  <Phone className="w-4 h-4 text-[#FFCE20] shrink-0 mt-0.5" />
                  {phonePending ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/20 px-2 py-0.5 text-[11px] font-bold text-amber-100">
                      {pending}
                    </span>
                  ) : (
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1" dir="ltr">
                      {phones.map((number) => (
                        <a
                          key={number}
                          href={telHref(number) || undefined}
                          className="hover:text-[#FFCE20] transition"
                        >
                          {number}
                        </a>
                      ))}
                    </span>
                  )}
                </li>
              )}
              {email && (
                <li className="flex items-start gap-2">
                  <Mail className="w-4 h-4 text-[#FFCE20] shrink-0 mt-0.5" />
                  {emailPending ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/20 px-2 py-0.5 text-[11px] font-bold text-amber-100">
                      {pending}
                    </span>
                  ) : (
                    <a href={`mailto:${email}`} className="hover:text-[#FFCE20] transition break-all">
                      {email}
                    </a>
                  )}
                </li>
              )}
              {workingHours && (
                <li className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#FFCE20] shrink-0 mt-0.5" />
                  <span>{workingHours}</span>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="bg-[#012550] py-4 text-center text-xs text-blue-200/80 border-t border-white/10">
        {copyright}
      </div>
    </footer>
  );
}
