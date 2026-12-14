'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { ExternalLink, Layers, MapPin, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

type BasemapKey = 'osm' | 'satellite' | 'hybrid' | 'topo';

const BASEMAPS: Record<
  BasemapKey,
  {
    label: Record<LocaleCode, string>;
    url: string;
    overlayUrl?: string;
    attribution: string;
    maxZoom: number;
  }
> = {
  osm: {
    label: { fr: 'Plan (OSM)', ar: 'خريطة قياسية', en: 'Street Map' },
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap',
    maxZoom: 19,
  },
  satellite: {
    label: { fr: 'Satellite', ar: 'صور الأقمار الصناعية', en: 'Satellite' },
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
    maxZoom: 19,
  },
  hybrid: {
    label: { fr: 'Hybride', ar: 'هجين (قمر + أسماء)', en: 'Hybrid' },
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri',
    maxZoom: 19,
  },
  topo: {
    label: { fr: 'Relief / Topo', ar: 'التضاريس', en: 'Terrain' },
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap',
    maxZoom: 17,
  },
};

export function GisMapView({ locale }: { locale: LocaleCode }) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const baseTileRef = useRef<any>(null);
  const overlayTileRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const geoJsonLayersRef = useRef<Record<string, any>>({});
  const markerByIdRef = useRef<Record<string, any>>({});

  const [basemap, setBasemap] = useState<BasemapKey>('osm');
  const [layers, setLayers] = useState<any[]>([]);
  const [visibleLayerIds, setVisibleLayerIds] = useState<string[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [places, setPlaces] = useState<any[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [center, setCenter] = useState<[number, number]>([32.9297, 10.4518]);
  const [zoom, setZoom] = useState<number>(13);

  useEffect(() => {
    Promise.all([
      apiFetch<{ layers: any[] }>('/gis/layers').catch(() => ({ layers: [] })),
      apiFetch<{ categories: any[] }>('/gis/categories').catch(() => ({ categories: [] })),
      apiFetch<{ places: any[] }>('/gis/places').catch(() => ({ places: [] })),
      apiFetch<{ settings: Record<string, any> }>('/settings').catch(() => ({ settings: {} as Record<string, any> })),
    ]).then(([lRes, cRes, pRes, sRes]) => {
      const loadedLayers = lRes.layers || [];
      setLayers(loadedLayers);
      setVisibleLayerIds(loadedLayers.filter((l: any) => l.isVisibleByDefault !== false).map((l: any) => l.id));
      const cats = cRes.categories || [];
      setCategories(cats);
      setSelectedCategoryIds(cats.map((c: any) => c.id));
      setPlaces(pRes.places || []);
      const gis = sRes.settings?.gis;
      if (gis?.centerLat && gis?.centerLng) {
        setCenter([gis.centerLat, gis.centerLng]);
      }
      if (gis?.defaultZoom) {
        setZoom(gis.defaultZoom);
      }
    });
  }, []);

  const filteredPlaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    return places.filter((p) => {
      if (selectedCategoryIds.length > 0 && !selectedCategoryIds.includes(p.categoryId)) {
        return false;
      }
      if (selectedCategoryIds.length === 0) return false;
      if (!q) return true;
      return (
        JSON.stringify(p.nameJson).toLowerCase().includes(q) ||
        JSON.stringify(p.descriptionJson).toLowerCase().includes(q) ||
        JSON.stringify(p.addressJson || {}).toLowerCase().includes(q)
      );
    });
  }, [places, selectedCategoryIds, search]);

  // Initialiser Leaflet une fois
  useEffect(() => {
    if (!mapContainerRef.current) return;
    let disposed = false;

    import('leaflet').then((L) => {
      if (disposed || !mapContainerRef.current) return;
      const map = L.map(mapContainerRef.current).setView(center, zoom);
      const bm = BASEMAPS[basemap];
      baseTileRef.current = L.tileLayer(bm.url, {
        attribution: bm.attribution,
        maxZoom: bm.maxZoom,
      }).addTo(map);
      if (bm.overlayUrl) {
        overlayTileRef.current = L.tileLayer(bm.overlayUrl, { maxZoom: bm.maxZoom }).addTo(map);
      }

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      geoJsonLayersRef.current = {};

      const combinedBounds = L.latLngBounds([]);

      layers.forEach((layer) => {
        if (layer.geoJsonData) {
          const geoLyr = L.geoJSON(layer.geoJsonData, {
            style: () => ({
              color: layer.colorHex || '#02346D',
              weight: 2.2,
              opacity: 0.9,
              fillColor: layer.colorHex || '#02346D',
              fillOpacity: 0.18,
            }),
            pointToLayer: (_f, latlng) =>
              L.circleMarker(latlng, {
                radius: 6,
                fillColor: layer.colorHex || '#02346D',
                color: '#FFFFFF',
                weight: 1.5,
                fillOpacity: 0.75,
              }),
            onEachFeature: (feature, lyr) => {
              const title =
                feature?.properties?.name ||
                feature?.properties?.Text ||
                pickLocalized(layer.nameJson, locale);
              const layerProp = feature?.properties?.Layer
                ? `<div><small>Couche : ${escapeHtml(String(feature.properties.Layer))}</small></div>`
                : '';
              const note = feature?.properties?.note || '';
              lyr.bindPopup(
                `<strong>${escapeHtml(String(title))}</strong>${layerProp}${
                  note ? `<br/>${escapeHtml(String(note))}` : ''
                }`
              );
            },
          });
          geoJsonLayersRef.current[layer.id] = geoLyr;
          if (visibleLayerIds.includes(layer.id)) {
            geoLyr.addTo(map);
            const b = geoLyr.getBounds();
            if (b.isValid()) combinedBounds.extend(b);
          }
        }
      });

      if (combinedBounds.isValid()) {
        map.fitBounds(combinedBounds, { padding: [30, 30], maxZoom: 18 });
      }
    });

    return () => {
      disposed = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      baseTileRef.current = null;
      overlayTileRef.current = null;
    };
  }, [center, zoom, layers, locale]);

  // Changer dynamiquement le fond de carte (Plan / Satellite / Hybride / Relief)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    import('leaflet').then((L) => {
      if (baseTileRef.current) map.removeLayer(baseTileRef.current);
      if (overlayTileRef.current) {
        map.removeLayer(overlayTileRef.current);
        overlayTileRef.current = null;
      }
      const bm = BASEMAPS[basemap];
      baseTileRef.current = L.tileLayer(bm.url, {
        attribution: bm.attribution,
        maxZoom: bm.maxZoom,
      }).addTo(map);
      if (bm.overlayUrl) {
        overlayTileRef.current = L.tileLayer(bm.overlayUrl, { maxZoom: bm.maxZoom }).addTo(map);
      }
    });
  }, [basemap]);

  // Synchroniser l'affichage des couches GeoJSON sélectionnées
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    layers.forEach((layer) => {
      const geoLyr = geoJsonLayersRef.current[layer.id];
      if (!geoLyr) return;
      if (visibleLayerIds.includes(layer.id)) {
        if (!map.hasLayer(geoLyr)) geoLyr.addTo(map);
      } else if (map.hasLayer(geoLyr)) {
        map.removeLayer(geoLyr);
      }
    });
  }, [visibleLayerIds, layers]);

  // Mettre à jour les marqueurs catégorisés à chaque changement de filtre/données
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = markersLayerRef.current;
    if (!map || !group) return;

    import('leaflet').then((L) => {
      group.clearLayers();
      markerByIdRef.current = {};

      filteredPlaces.forEach((place) => {
        const color = place.category?.colorHex || '#02346D';
        const badge = place.category?.badgeLabel || '📍';
        const catName = pickLocalized(place.category?.nameJson, locale);
        const placeName = pickLocalized(place.nameJson, locale);
        const placeDesc = pickLocalized(place.descriptionJson, locale);
        const placeAddr = pickLocalized(place.addressJson, locale);
        const gmapsUrl =
          place.googleMapsUrl || `https://www.google.com/maps?q=${place.latitude},${place.longitude}`;

        const icon = L.divIcon({
          className: 'custom-gis-pin',
          iconSize: [34, 34],
          iconAnchor: [17, 17],
          popupAnchor: [0, -18],
          html: `<div style="width:34px;height:34px;border-radius:9999px;background:${escapeHtml(color)};border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:15px;font-weight:800;line-height:1;">${escapeHtml(badge)}</div>`,
        });

        const dirAttr = locale === 'ar' ? 'rtl' : 'ltr';
        const gmapsLabel =
          locale === 'ar'
            ? 'فتح في خرائط جوجل'
            : locale === 'en'
            ? 'Open in Google Maps'
            : 'Ouvrir dans Google Maps';

        const popupHtml = `
          <div dir="${dirAttr}" style="min-width:220px;max-width:280px;font-family:inherit;">
            <div style="display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:9999px;background:${escapeHtml(color)};color:#fff;font-size:11px;font-weight:700;margin-bottom:6px;">
              <span>${escapeHtml(badge)}</span>
              <span>${escapeHtml(catName)}</span>
            </div>
            <div style="font-weight:800;font-size:14px;color:#02346D;margin-bottom:4px;">${escapeHtml(placeName)}</div>
            <div style="font-size:12px;color:#334155;line-height:1.45;margin-bottom:6px;">${escapeHtml(placeDesc)}</div>
            ${placeAddr ? `<div style="font-size:11px;color:#64748b;margin-bottom:8px;">📍 ${escapeHtml(placeAddr)}</div>` : ''}
            <a href="${escapeHtml(gmapsUrl)}" target="_blank" rel="noopener noreferrer"
               style="display:inline-flex;align-items:center;gap:4px;padding:6px 10px;border-radius:8px;background:#02346D;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;">
              ${escapeHtml(gmapsLabel)} ↗
            </a>
          </div>
        `;

        const marker = L.marker([place.latitude, place.longitude], { icon }).bindPopup(popupHtml);
        marker.addTo(group);
        markerByIdRef.current[place.id] = marker;
      });
    });
  }, [filteredPlaces, locale]);

  const toggleCategory = (catId: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const toggleGeoLayer = (layerId: string) => {
    setVisibleLayerIds((prev) =>
      prev.includes(layerId) ? prev.filter((id) => id !== layerId) : [...prev, layerId]
    );
  };

  const zoomToGeoLayer = (layerId: string) => {
    const map = mapInstanceRef.current;
    const geoLyr = geoJsonLayersRef.current[layerId];
    if (!visibleLayerIds.includes(layerId)) {
      setVisibleLayerIds((prev) => [...prev, layerId]);
    }
    if (map && geoLyr && typeof geoLyr.getBounds === 'function') {
      const bounds = geoLyr.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [24, 24] });
      }
    }
  };

  const focusPlace = (place: any) => {
    const map = mapInstanceRef.current;
    const marker = markerByIdRef.current[place.id];
    if (map) {
      map.setView([place.latitude, place.longitude], 15, { animate: true });
    }
    if (marker) {
      marker.openPopup();
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />

      {/* En-tête */}
      <div className="bg-[#02346D] text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
            <MapPin className="w-7 h-7 text-[#FFCE20]" />
            <span>
              {locale === 'ar'
                ? 'نظم المعلومات الجغرافية (SIG)'
                : locale === 'en'
                ? 'Geographic Information System (GIS)'
                : "Système d'Information Géographique (SIG)"}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            {locale === 'ar'
              ? 'خريطة تفاعلية للمنشآت والمواقع البلدية المصنفة'
              : locale === 'en'
              ? 'Interactive map of categorized municipal places & facilities'
              : 'Carte interactive des sites, équipements et points d’intérêt municipaux'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs bg-white/10 px-3.5 py-2 rounded-xl font-bold">
          <Layers className="w-4 h-4 text-[#FFCE20]" />
          <span>
            {categories.length}{' '}
            {locale === 'ar' ? 'فئات' : locale === 'en' ? 'categories' : 'catégories'} ·{' '}
            {filteredPlaces.length}{' '}
            {locale === 'ar' ? 'موقع' : locale === 'en' ? 'places' : 'endroits'}
          </span>
        </div>
      </div>

      {/* Légende interactive & Filtres */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSelectedCategoryIds(
                  selectedCategoryIds.length === categories.length
                    ? []
                    : categories.map((c) => c.id)
                )
              }
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-[#02346D] hover:bg-[#EBF1FC] cursor-pointer"
            >
              {selectedCategoryIds.length === categories.length
                ? locale === 'ar'
                  ? 'إلغاء تحديد الكل'
                  : 'Tout masquer'
                : locale === 'ar'
                ? 'عرض الكل'
                : 'Tout afficher'}
            </button>

            {categories.map((cat) => {
              const active = selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-white border-slate-300 shadow-xs text-slate-900'
                      : 'bg-slate-100 border-transparent text-slate-400 opacity-60'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full text-white flex items-center justify-center text-[11px] shrink-0"
                    style={{ backgroundColor: cat.colorHex }}
                  >
                    {cat.badgeLabel}
                  </span>
                  <span>{pickLocalized(cat.nameJson, locale)}</span>
                  <span className="text-[11px] opacity-60">({cat._count?.places ?? 0})</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 bg-[#EBF1FC] rounded-xl px-3 py-1.5 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                locale === 'ar'
                  ? 'ابحث عن موقع...'
                  : locale === 'en'
                  ? 'Search a place...'
                  : 'Rechercher un endroit...'
              }
              className="bg-transparent text-xs sm:text-sm w-full focus:outline-none"
            />
          </div>
        </div>

        {/* Couches GeoJSON / Plans d'aménagement urbain */}
        {layers.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-[#02346D] flex items-center gap-1.5 me-1">
              <Layers className="w-3.5 h-3.5 text-[#0E57CC]" />
              <span>
                {locale === 'ar'
                  ? 'مخططات التهيئة العمرانية (GeoJSON):'
                  : locale === 'en'
                  ? 'Urban Planning Layers (GeoJSON):'
                  : 'Plans d’aménagement urbain (GeoJSON) :'}
              </span>
            </span>
            {layers.map((lyr) => {
              const active = visibleLayerIds.includes(lyr.id);
              return (
                <div
                  key={lyr.id}
                  className="inline-flex items-center rounded-xl border border-slate-200 overflow-hidden bg-slate-50"
                >
                  <button
                    type="button"
                    onClick={() => toggleGeoLayer(lyr.id)}
                    className={`px-3 py-1.5 text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                      active ? 'bg-white text-[#02346D]' : 'text-slate-400 opacity-65'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: lyr.colorHex || '#02346D' }}
                    />
                    <span>{pickLocalized(lyr.nameJson, locale)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomToGeoLayer(lyr.id)}
                    className="px-2.5 py-1.5 bg-[#EBF1FC] hover:bg-[#02346D] text-[#02346D] hover:text-white text-[11px] font-extrabold border-s border-slate-200 cursor-pointer transition"
                    title={locale === 'ar' ? 'تركيز على المخطط' : 'Centrer sur le plan'}
                  >
                    {locale === 'ar' ? 'تركيز' : locale === 'en' ? 'Zoom' : 'Centrer'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Carte + Liste latérale */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl p-3 border border-slate-200 shadow-sm space-y-2.5">
          {/* Sélecteur de fond de carte (Plan / Satellite / Hybride / Relief) */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(BASEMAPS) as BasemapKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBasemap(key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    basemap === key
                      ? 'bg-[#02346D] border-[#02346D] text-white'
                      : 'bg-[#EBF1FC]/70 border-slate-200 text-[#02346D] hover:bg-[#E4EBF9]'
                  }`}
                >
                  {BASEMAPS[key].label[locale] || BASEMAPS[key].label.fr}
                </button>
              ))}
            </div>
            {layers.length > 0 && (
              <button
                type="button"
                onClick={() => zoomToGeoLayer(layers[0].id)}
                className="px-3 py-1.5 rounded-xl bg-[#FFCE20] text-[#02346D] text-xs font-extrabold cursor-pointer"
              >
                {locale === 'ar'
                  ? 'تركيز على المخطط'
                  : locale === 'en'
                  ? 'Center on Plan'
                  : 'Centrer sur le plan'}
              </button>
            )}
          </div>

          <div ref={mapContainerRef} className="w-full h-[540px] rounded-xl z-10" />
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3 max-h-[566px] overflow-y-auto">
          <h2 className="font-extrabold text-sm text-[#02346D] border-b border-slate-100 pb-2">
            {locale === 'ar'
              ? `المواقع المعروضة (${filteredPlaces.length})`
              : locale === 'en'
              ? `Visible Places (${filteredPlaces.length})`
              : `Endroits répertoriés (${filteredPlaces.length})`}
          </h2>

          {filteredPlaces.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              {locale === 'ar' ? 'لا توجد مواقع مطابقة.' : 'Aucun endroit ne correspond aux filtres.'}
            </p>
          ) : (
            filteredPlaces.map((place) => {
              const gmaps =
                place.googleMapsUrl ||
                `https://www.google.com/maps?q=${place.latitude},${place.longitude}`;
              return (
                <div
                  key={place.id}
                  onClick={() => focusPlace(place)}
                  className="p-3.5 rounded-xl bg-[#EBF1FC]/60 hover:bg-[#E4EBF9] border border-transparent hover:border-[#02346D]/25 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-white text-[11px] font-bold"
                      style={{ backgroundColor: place.category?.colorHex || '#02346D' }}
                    >
                      <span>{place.category?.badgeLabel || '📍'}</span>
                      <span>{pickLocalized(place.category?.nameJson, locale)}</span>
                    </span>
                  </div>

                  <div className="font-bold text-sm text-[#02346D]">
                    {pickLocalized(place.nameJson, locale)}
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {pickLocalized(place.descriptionJson, locale)}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="text-slate-500 font-mono">
                      {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
                    </span>
                    <a
                      href={gmaps}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-bold text-[#0E57CC] hover:underline"
                    >
                      <span>Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
