import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { Camera } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { tUi } from '@/lib/i18n';

export default async function CouncilPhotoAlbumPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as LocaleCode;
  let photos: any[] = [];
  try {
    const res = await apiFetch<{ photos: any[] }>('/council/photos');
    photos = res.photos || [];
  } catch {
    photos = [];
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {locale === 'ar' ? 'ألبوم صور الجلسات' : locale === 'en' ? 'Session Photo Album' : 'Album photos des séances'}
        </h1>
      </div>

      {photos.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-3 text-slate-500">
          <Camera className="w-10 h-10 mx-auto text-[#02346D]/40" />
          <p className="text-sm font-medium">{tUi(locale, 'noPhotos')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {photos.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
              <div className="p-4">
                <h2 className="font-bold text-[#02346D]">{pickLocalized(p.sessionTitleJson, locale)}</h2>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
