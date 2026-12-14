'use client';

import { useEffect, useRef, useState } from 'react';
import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import {
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Layers,
  MapPin,
  Plus,
  Tag,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

const QUICK_BADGES = ['🏛️', '🌳', '♻️', '🚧', '🎭', '🏥', '🏫', '⚽', '💧', '⚡', '📍', 'M', 'P'];
const QUICK_COLORS = ['#02346D', '#0E57CC', '#16ABB5', '#148B5B', '#FD891F', '#7255B3', '#DC2626', '#CA8A04'];

function extractLatLngFromGoogleMaps(url: string): { lat: number; lng: number } | null {
  const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) };

  const qMatch = url.match(/[?&](?:q|ll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (qMatch) return { lat: Number(qMatch[1]), lng: Number(qMatch[2]) };

  const dMatch = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (dMatch) return { lat: Number(dMatch[1]), lng: Number(dMatch[2]) };

  return null;
}

export function GisAdminManager({
  locale,
  token,
  onStatusMessage,
}: {
  locale: LocaleCode;
  token: string;
  onStatusMessage: (msg: string) => void;
}) {
  const [categories, setCategories] = useState<any[]>([]);
  const [places, setPlaces] = useState<any[]>([]);
  const [layers, setLayers] = useState<any[]>([]);
  const [subTab, setSubTab] = useState<'places' | 'categories' | 'layers'>('places');

  // Formulaire Couche GeoJSON (Plan d'aménagement urbain)
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [layerForm, setLayerForm] = useState({
    code: '',
    nameFr: '',
    nameAr: '',
    nameEn: '',
    colorHex: '#0E57CC',
    isVisibleByDefault: true,
    sortOrder: 0,
    geoJsonText: '',
  });

  // Formulaire Catégorie
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState({
    code: '',
    nameFr: '',
    nameAr: '',
    nameEn: '',
    colorHex: '#0E57CC',
    badgeLabel: '📍',
    isVisible: true,
    sortOrder: 0,
  });

  // Formulaire Endroit
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [placeForm, setPlaceForm] = useState({
    categoryId: '',
    nameFr: '',
    nameAr: '',
    nameEn: '',
    descFr: '',
    descAr: '',
    descEn: '',
    addrFr: '',
    addrAr: '',
    addrEn: '',
    latitude: 32.9297,
    longitude: 10.4518,
    googleMapsUrl: '',
    isVisible: true,
  });

  // Mini-carte interactive de sélection Lat/Lng
  const pickerMapRef = useRef<HTMLDivElement>(null);
  const pickerMapInstance = useRef<any>(null);
  const pickerMarkerRef = useRef<any>(null);

  const loadGisData = async () => {
    try {
      const [cRes, pRes, lRes] = await Promise.all([
        apiFetch<{ categories: any[] }>('/gis/categories?includeHidden=true', { token }),
        apiFetch<{ places: any[] }>('/gis/places?includeHidden=true', { token }),
        apiFetch<{ layers: any[] }>('/gis/layers?includeHidden=true', { token }),
      ]);
      const cats = cRes.categories || [];
      setCategories(cats);
      setPlaces(pRes.places || []);
      setLayers(lRes.layers || []);
      setPlaceForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || cats[0]?.id || '',
      }));
    } catch (err) {
      onStatusMessage(`Erreur chargement SIG : ${err instanceof Error ? err.message : 'Erreur'}`);
    }
  };

  useEffect(() => {
    if (token) loadGisData();
  }, [token]);

  // Initialiser la mini-carte cliquable dans le formulaire Endroit
  useEffect(() => {
    if (subTab !== 'places' || !pickerMapRef.current) return;
    let disposed = false;

    import('leaflet').then((L) => {
      if (disposed || !pickerMapRef.current) return;
      const map = L.map(pickerMapRef.current).setView([placeForm.latitude, placeForm.longitude], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);

      map.on('click', (e: any) => {
        const lat = Number(e.latlng.lat.toFixed(6));
        const lng = Number(e.latlng.lng.toFixed(6));
        setPlaceForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
      });

      pickerMapInstance.current = map;
      pickerMarkerRef.current = L.marker([placeForm.latitude, placeForm.longitude]).addTo(map);
    });

    return () => {
      disposed = true;
      if (pickerMapInstance.current) {
        pickerMapInstance.current.remove();
        pickerMapInstance.current = null;
        pickerMarkerRef.current = null;
      }
    };
  }, [subTab]);

  // Synchroniser le marqueur aperçu (couleur + sigle de la catégorie) sur la mini-carte
  useEffect(() => {
    const map = pickerMapInstance.current;
    if (!map) return;
    const activeCat = categories.find((c) => c.id === placeForm.categoryId);
    const color = activeCat?.colorHex || '#02346D';
    const badge = activeCat?.badgeLabel || '📍';

    import('leaflet').then((L) => {
      if (!pickerMapInstance.current) return;
      const icon = L.divIcon({
        className: 'admin-gis-pin',
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        html: `<div style="width:34px;height:34px;border-radius:9999px;background:${color};border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:#fff;font-size:15px;font-weight:800;">${badge}</div>`,
      });
      if (pickerMarkerRef.current) {
        pickerMarkerRef.current.setLatLng([placeForm.latitude, placeForm.longitude]);
        pickerMarkerRef.current.setIcon(icon);
      } else {
        pickerMarkerRef.current = L.marker([placeForm.latitude, placeForm.longitude], { icon }).addTo(map);
      }
    });
  }, [placeForm.latitude, placeForm.longitude, placeForm.categoryId, categories]);

  // CRUD Catégories
  const resetCatForm = () => {
    setEditingCatId(null);
    setCatForm({
      code: '',
      nameFr: '',
      nameAr: '',
      nameEn: '',
      colorHex: '#0E57CC',
      badgeLabel: '📍',
      isVisible: true,
      sortOrder: categories.length + 1,
    });
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const generatedCode =
        catForm.code.trim() ||
        (catForm.nameFr || catForm.nameEn || 'CAT')
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '_')
          .slice(0, 24) +
          '_' +
          Date.now().toString().slice(-3);

      const payload = {
        code: generatedCode,
        nameJson: {
          fr: catForm.nameFr || catForm.nameAr || catForm.nameEn,
          ar: catForm.nameAr || catForm.nameFr || catForm.nameEn,
          en: catForm.nameEn || catForm.nameFr || catForm.nameAr,
        },
        colorHex: catForm.colorHex,
        badgeLabel: catForm.badgeLabel.trim() || '📍',
        isVisible: catForm.isVisible,
        sortOrder: Number(catForm.sortOrder) || 0,
      };

      if (editingCatId) {
        await apiFetch(`/gis/categories/${editingCatId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Catégorie SIG mise à jour.');
      } else {
        await apiFetch('/gis/categories', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Catégorie SIG créée avec succès.');
      }
      resetCatForm();
      loadGisData();
    } catch (err) {
      onStatusMessage(`Erreur catégorie SIG : ${err instanceof Error ? err.message : 'Erreur'}`);
    }
  };

  const handleEditCategory = (cat: any) => {
    setEditingCatId(cat.id);
    setCatForm({
      code: cat.code,
      nameFr: cat.nameJson?.fr || '',
      nameAr: cat.nameJson?.ar || '',
      nameEn: cat.nameJson?.en || '',
      colorHex: cat.colorHex,
      badgeLabel: cat.badgeLabel,
      isVisible: cat.isVisible,
      sortOrder: cat.sortOrder ?? 0,
    });
  };

  const handleDeleteCategory = async (id: string) => {
    await apiFetch(`/gis/categories/${id}`, { method: 'DELETE', token });
    onStatusMessage('Catégorie SIG et endroits associés supprimés.');
    loadGisData();
  };

  // CRUD Endroits
  const resetPlaceForm = () => {
    setEditingPlaceId(null);
    setPlaceForm({
      categoryId: categories[0]?.id || '',
      nameFr: '',
      nameAr: '',
      nameEn: '',
      descFr: '',
      descAr: '',
      descEn: '',
      addrFr: '',
      addrAr: '',
      addrEn: '',
      latitude: 32.9297,
      longitude: 10.4518,
      googleMapsUrl: '',
      isVisible: true,
    });
  };

  const handleSavePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        categoryId: placeForm.categoryId,
        nameJson: {
          fr: placeForm.nameFr || placeForm.nameAr || placeForm.nameEn,
          ar: placeForm.nameAr || placeForm.nameFr || placeForm.nameEn,
          en: placeForm.nameEn || placeForm.nameFr || placeForm.nameAr,
        },
        descriptionJson: {
          fr: placeForm.descFr || placeForm.descAr || placeForm.descEn,
          ar: placeForm.descAr || placeForm.descFr || placeForm.descEn,
          en: placeForm.descEn || placeForm.descFr || placeForm.descAr,
        },
        addressJson:
          placeForm.addrFr || placeForm.addrAr || placeForm.addrEn
            ? {
                fr: placeForm.addrFr || placeForm.addrAr || placeForm.addrEn,
                ar: placeForm.addrAr || placeForm.addrFr || placeForm.addrEn,
                en: placeForm.addrEn || placeForm.addrFr || placeForm.addrAr,
              }
            : undefined,
        latitude: Number(placeForm.latitude),
        longitude: Number(placeForm.longitude),
        googleMapsUrl: placeForm.googleMapsUrl.trim(),
        isVisible: placeForm.isVisible,
      };

      if (editingPlaceId) {
        await apiFetch(`/gis/places/${editingPlaceId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Endroit SIG mis à jour.');
      } else {
        await apiFetch('/gis/places', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatusMessage('Nouvel endroit ajouté sur la carte SIG.');
      }
      resetPlaceForm();
      loadGisData();
    } catch (err) {
      onStatusMessage(`Erreur endroit SIG : ${err instanceof Error ? err.message : 'Erreur'}`);
    }
  };

  const handleEditPlace = (p: any) => {
    setSubTab('places');
    setEditingPlaceId(p.id);
    setPlaceForm({
      categoryId: p.categoryId,
      nameFr: p.nameJson?.fr || '',
      nameAr: p.nameJson?.ar || '',
      nameEn: p.nameJson?.en || '',
      descFr: p.descriptionJson?.fr || '',
      descAr: p.descriptionJson?.ar || '',
      descEn: p.descriptionJson?.en || '',
      addrFr: p.addressJson?.fr || '',
      addrAr: p.addressJson?.ar || '',
      addrEn: p.addressJson?.en || '',
      latitude: p.latitude,
      longitude: p.longitude,
      googleMapsUrl: p.googleMapsUrl || '',
      isVisible: p.isVisible,
    });
    if (pickerMapInstance.current) {
      pickerMapInstance.current.setView([p.latitude, p.longitude], 15);
    }
  };

  const handleTogglePlaceVisibility = async (p: any) => {
    await apiFetch(`/gis/places/${p.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isVisible: !p.isVisible }),
    });
    loadGisData();
  };

  const handleDeletePlace = async (id: string) => {
    await apiFetch(`/gis/places/${id}`, { method: 'DELETE', token });
    onStatusMessage('Endroit SIG supprimé.');
    loadGisData();
  };

  // --- CRUD Couches GeoJSON / Plan d'Aménagement Urbain ---
  const resetLayerForm = () => {
    setEditingLayerId(null);
    setLayerForm({
      code: '',
      nameFr: '',
      nameAr: '',
      nameEn: '',
      colorHex: '#0E57CC',
      isVisibleByDefault: true,
      sortOrder: 0,
      geoJsonText: '',
    });
  };

  const handleGeoJsonFileChange = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const baseCode = (parsed.name || file.name.replace(/\.(geo)?json$/i, ''))
        .replace(/[^A-Za-z0-9_-]+/g, '_')
        .toUpperCase()
        .slice(0, 40);
      setLayerForm((prev) => ({
        ...prev,
        code: prev.code || baseCode || 'PAU_LAYER',
        nameFr: prev.nameFr || `Plan d'aménagement — ${parsed.name || file.name}`,
        geoJsonText: JSON.stringify(parsed),
      }));
      onStatusMessage(
        `Fichier GeoJSON chargé (${parsed.features?.length ?? 1} entité(s)). Cliquez sur Enregistrer pour importer.`
      );
    } catch {
      onStatusMessage('Fichier GeoJSON invalide (JSON illisible).');
    }
  };

  const handleSaveLayer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!layerForm.geoJsonText.trim()) {
        onStatusMessage('Veuillez importer un fichier .geojson ou coller un GeoJSON valide.');
        return;
      }
      const geoJsonData = JSON.parse(layerForm.geoJsonText);
      const payload = {
        code: layerForm.code.trim().toUpperCase(),
        nameJson: {
          fr: layerForm.nameFr.trim() || layerForm.code,
          ar: layerForm.nameAr.trim() || layerForm.nameFr.trim() || layerForm.code,
          en: layerForm.nameEn.trim() || layerForm.nameFr.trim() || layerForm.code,
        },
        colorHex: layerForm.colorHex,
        isVisibleByDefault: layerForm.isVisibleByDefault,
        sortOrder: Number(layerForm.sortOrder) || 0,
        geoJsonData,
      };

      if (editingLayerId) {
        const res = await apiFetch<{ meta?: { featureCount: number; reprojectedFromUtm32N: boolean } }>(
          `/gis/layers/${editingLayerId}`,
          {
            method: 'PATCH',
            token,
            body: JSON.stringify(payload),
          }
        );
        onStatusMessage(
          `Couche GeoJSON mise à jour${res.meta?.reprojectedFromUtm32N ? ' (reprojetée UTM 32N → WGS84)' : ''}.`
        );
      } else {
        const res = await apiFetch<{ meta?: { featureCount: number; reprojectedFromUtm32N: boolean } }>(
          '/gis/layers',
          {
            method: 'POST',
            token,
            body: JSON.stringify(payload),
          }
        );
        onStatusMessage(
          `Plan GeoJSON enregistré (${res.meta?.featureCount ?? 1} entité(s)${
            res.meta?.reprojectedFromUtm32N ? ', reprojeté UTM 32N → WGS84' : ''
          }).`
        );
      }
      resetLayerForm();
      loadGisData();
    } catch (err) {
      onStatusMessage(`Erreur couche GeoJSON : ${err instanceof Error ? err.message : 'Erreur'}`);
    }
  };

  const handleEditLayer = (lyr: any) => {
    setSubTab('layers');
    setEditingLayerId(lyr.id);
    setLayerForm({
      code: lyr.code || '',
      nameFr: lyr.nameJson?.fr || '',
      nameAr: lyr.nameJson?.ar || '',
      nameEn: lyr.nameJson?.en || '',
      colorHex: lyr.colorHex || '#0E57CC',
      isVisibleByDefault: lyr.isVisibleByDefault ?? true,
      sortOrder: lyr.sortOrder ?? 0,
      geoJsonText: JSON.stringify(lyr.geoJsonData || {}),
    });
  };

  const handleToggleLayerVisibility = async (lyr: any) => {
    await apiFetch(`/gis/layers/${lyr.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isVisibleByDefault: !lyr.isVisibleByDefault }),
    });
    loadGisData();
  };

  const handleDeleteLayer = async (id: string) => {
    await apiFetch(`/gis/layers/${id}`, { method: 'DELETE', token });
    onStatusMessage('Couche GeoJSON supprimée.');
    loadGisData();
  };

  return (
    <div className="space-y-6">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />

      {/* Navigation interne SIG */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('places')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'places' ? 'bg-[#02346D] text-white' : 'bg-[#EBF1FC] text-[#02346D]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Endroits sur la carte ({places.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'categories' ? 'bg-[#02346D] text-white' : 'bg-[#EBF1FC] text-[#02346D]'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Catégories, Couleurs & Sigles ({categories.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('layers')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'layers' ? 'bg-[#02346D] text-white' : 'bg-[#EBF1FC] text-[#02346D]'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Plans d’aménagement GeoJSON ({layers.length})</span>
          </button>
        </div>

        <a
          href={`/${locale}/services/gis`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3.5 py-2 rounded-xl bg-[#FFCE20] text-[#02346D] text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <span>Voir la carte publique</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* SECTION 1 : CATÉGORIES SIG */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-extrabold text-sm text-[#02346D]">
                {editingCatId ? 'Modifier la catégorie SIG' : 'Ajouter une catégorie SIG'}
              </h2>
              {editingCatId && (
                <button type="button" onClick={resetCatForm} className="text-slate-500 underline cursor-pointer">
                  Annuler
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Code unique</label>
                <input
                  type="text"
                  placeholder="EX: SCHOOLS"
                  value={catForm.code}
                  onChange={(e) => setCatForm({ ...catForm, code: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Ordre</label>
                <input
                  type="number"
                  value={catForm.sortOrder}
                  onChange={(e) => setCatForm({ ...catForm, sortOrder: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <input
              type="text"
              required
              placeholder="Nom Français *"
              value={catForm.nameFr}
              onChange={(e) => setCatForm({ ...catForm, nameFr: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="text"
              dir="rtl"
              placeholder="الاسم بالعربية"
              value={catForm.nameAr}
              onChange={(e) => setCatForm({ ...catForm, nameAr: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="text"
              placeholder="English Name"
              value={catForm.nameEn}
              onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />

            {/* Couleur & Sigle */}
            <div className="p-3.5 rounded-xl bg-[#EBF1FC]/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#02346D]">Aperçu du marqueur sur la carte :</span>
                <div
                  className="w-9 h-9 rounded-full border-2 border-white shadow-md flex items-center justify-center text-white text-sm font-extrabold"
                  style={{ backgroundColor: catForm.colorHex }}
                >
                  {catForm.badgeLabel || '📍'}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Couleur attribuée</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    value={catForm.colorHex}
                    onChange={(e) => setCatForm({ ...catForm, colorHex: e.target.value })}
                    className="w-9 h-8 rounded cursor-pointer border border-slate-200"
                  />
                  {QUICK_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCatForm({ ...catForm, colorHex: hex })}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        catForm.colorHex.toUpperCase() === hex ? 'border-slate-900 scale-110' : 'border-white'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  Petit sigle visible sur la carte (emoji ou 1-4 car.)
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={catForm.badgeLabel}
                  onChange={(e) => setCatForm({ ...catForm, badgeLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white mb-2"
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_BADGES.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setCatForm({ ...catForm, badgeLabel: b })}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#02346D] cursor-pointer"
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={catForm.isVisible}
                onChange={(e) => setCatForm({ ...catForm, isVisible: e.target.checked })}
              />
              <span>Catégorie visible sur la carte publique</span>
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#02346D] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingCatId ? 'Enregistrer la catégorie' : 'Créer la catégorie'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 space-y-3">
            <h3 className="font-extrabold text-sm text-[#02346D]">Catégories configurées ({categories.length})</h3>
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-3.5 rounded-xl bg-[#EBF1FC]/50 border border-slate-100 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-full border-2 border-white shadow-sm flex items-center justify-center text-white text-sm font-extrabold shrink-0"
                    style={{ backgroundColor: cat.colorHex }}
                  >
                    {cat.badgeLabel}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-[#02346D]">
                      {pickLocalized(cat.nameJson, locale)}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {cat.code} · {cat.colorHex} · {cat._count?.places ?? 0} endroit(s)
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleEditCategory(cat)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-[#02346D] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 2 : ENDROITS CATÉGORISÉS */}
      {subTab === 'places' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSavePlace}
            className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-extrabold text-sm text-[#02346D]">
                {editingPlaceId ? "Modifier l'endroit SIG" : 'Ajouter un endroit sur la carte'}
              </h2>
              {editingPlaceId && (
                <button type="button" onClick={resetPlaceForm} className="text-slate-500 underline cursor-pointer">
                  Annuler
                </button>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">Catégorie (Couleur & Sigle) *</label>
              <select
                required
                value={placeForm.categoryId}
                onChange={(e) => setPlaceForm({ ...placeForm, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.badgeLabel} {pickLocalized(c.nameJson, locale)} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Nom FR *"
                value={placeForm.nameFr}
                onChange={(e) => setPlaceForm({ ...placeForm, nameFr: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="text"
                dir="rtl"
                placeholder="الاسم AR"
                value={placeForm.nameAr}
                onChange={(e) => setPlaceForm({ ...placeForm, nameAr: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="text"
                placeholder="Name EN"
                value={placeForm.nameEn}
                onChange={(e) => setPlaceForm({ ...placeForm, nameEn: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <textarea
                rows={2}
                required
                placeholder="Descriptif FR *"
                value={placeForm.descFr}
                onChange={(e) => setPlaceForm({ ...placeForm, descFr: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <textarea
                rows={2}
                dir="rtl"
                placeholder="الوصف AR"
                value={placeForm.descAr}
                onChange={(e) => setPlaceForm({ ...placeForm, descAr: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <textarea
                rows={2}
                placeholder="Description EN"
                value={placeForm.descEn}
                onChange={(e) => setPlaceForm({ ...placeForm, descEn: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Adresse FR"
                value={placeForm.addrFr}
                onChange={(e) => setPlaceForm({ ...placeForm, addrFr: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="text"
                dir="rtl"
                placeholder="العنوان AR"
                value={placeForm.addrAr}
                onChange={(e) => setPlaceForm({ ...placeForm, addrAr: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="text"
                placeholder="Address EN"
                value={placeForm.addrEn}
                onChange={(e) => setPlaceForm({ ...placeForm, addrEn: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            {/* Google Maps + extraction auto Lat/Lng */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-600">
                Lien Google Maps (optionnel — généré automatiquement si vide)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://www.google.com/maps?q=32.9297,10.4518"
                  value={placeForm.googleMapsUrl}
                  onChange={(e) => setPlaceForm({ ...placeForm, googleMapsUrl: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    const coords = extractLatLngFromGoogleMaps(placeForm.googleMapsUrl);
                    if (coords) {
                      setPlaceForm({ ...placeForm, latitude: coords.lat, longitude: coords.lng });
                      if (pickerMapInstance.current) {
                        pickerMapInstance.current.setView([coords.lat, coords.lng], 15);
                      }
                      onStatusMessage('Coordonnées extraites du lien Google Maps.');
                    } else {
                      onStatusMessage('Impossible d’extraire @lat,lng de ce lien Google Maps.');
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Extraire GPS
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Latitude *</label>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={placeForm.latitude}
                  onChange={(e) => setPlaceForm({ ...placeForm, latitude: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Longitude *</label>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={placeForm.longitude}
                  onChange={(e) => setPlaceForm({ ...placeForm, longitude: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="font-bold text-[#02346D]">
                Cliquez sur la carte ci-dessous pour positionner l'endroit :
              </div>
              <div ref={pickerMapRef} className="w-full h-52 rounded-xl border border-slate-200 z-10" />
            </div>

            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={placeForm.isVisible}
                onChange={(e) => setPlaceForm({ ...placeForm, isVisible: e.target.checked })}
              />
              <span>Visible sur la carte publique</span>
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#02346D] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingPlaceId ? "Enregistrer les modifications" : "Ajouter l'endroit sur la carte"}</span>
            </button>
          </form>

          {/* Liste des endroits */}
          <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 space-y-3 max-h-[760px] overflow-y-auto">
            <h3 className="font-extrabold text-sm text-[#02346D]">
              Endroits enregistrés ({places.length})
            </h3>
            {places.map((p) => (
              <div
                key={p.id}
                className={`p-4 rounded-xl border space-y-2 ${
                  p.isVisible ? 'bg-[#EBF1FC]/50 border-slate-200' : 'bg-slate-50 border-slate-200 opacity-60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-white text-[11px] font-bold"
                    style={{ backgroundColor: p.category?.colorHex || '#02346D' }}
                  >
                    <span>{p.category?.badgeLabel || '📍'}</span>
                    <span>{pickLocalized(p.category?.nameJson, locale)}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePlaceVisibility(p)}
                      title={p.isVisible ? 'Masquer' : 'Afficher'}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 cursor-pointer"
                    >
                      {p.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditPlace(p)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-[#02346D] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlace(p.id)}
                      className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Supprimer
                    </button>
                  </div>
                </div>

                <div className="font-bold text-sm text-[#02346D]">
                  {pickLocalized(p.nameJson, locale)}
                </div>
                <p className="text-xs text-slate-600">{pickLocalized(p.descriptionJson, locale)}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                  <span className="font-mono">
                    {p.latitude}, {p.longitude}
                  </span>
                  {p.googleMapsUrl && (
                    <a
                      href={p.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#0E57CC] inline-flex items-center gap-1 hover:underline"
                    >
                      <span>Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3 : PLANS D'AMÉNAGEMENT URBAIN (COUCHES GEOJSON) */}
      {subTab === 'layers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveLayer}
            className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-extrabold text-sm text-[#02346D]">
                {editingLayerId
                  ? 'Modifier le plan GeoJSON'
                  : 'Importer un plan d’aménagement (GeoJSON)'}
              </h2>
              {editingLayerId && (
                <button
                  type="button"
                  onClick={resetLayerForm}
                  className="text-slate-500 hover:text-[#02346D] font-bold cursor-pointer"
                >
                  Annuler
                </button>
              )}
            </div>

            <div className="p-3 rounded-xl bg-[#EBF1FC]/60 border border-dashed border-[#0E57CC] space-y-2">
              <label className="font-bold text-[#02346D] flex items-center gap-1.5">
                <Upload className="w-4 h-4" />
                <span>Importer un fichier .geojson / .json (WGS84 ou UTM 32N auto-converti)</span>
              </label>
              <input
                type="file"
                accept=".geojson,.json,application/geo+json,application/json"
                onChange={(e) => handleGeoJsonFileChange(e.target.files?.[0] || null)}
                className="w-full text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Code unique</label>
                <input
                  type="text"
                  required
                  placeholder="ex: PAU_BIR30_2"
                  value={layerForm.code}
                  onChange={(e) => setLayerForm((f) => ({ ...f, code: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono uppercase"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Couleur du tracé</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={layerForm.colorHex}
                    onChange={(e) => setLayerForm((f) => ({ ...f, colorHex: e.target.value }))}
                    className="w-10 h-9 rounded border border-slate-200 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={layerForm.colorHex}
                    onChange={(e) => setLayerForm((f) => ({ ...f, colorHex: e.target.value }))}
                    className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                required
                placeholder="Nom du plan (Français)"
                value={layerForm.nameFr}
                onChange={(e) => setLayerForm((f) => ({ ...f, nameFr: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="text"
                dir="rtl"
                placeholder="اسم المثال العمراني (العربية)"
                value={layerForm.nameAr}
                onChange={(e) => setLayerForm((f) => ({ ...f, nameAr: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="text"
                placeholder="Plan name (English)"
                value={layerForm.nameEn}
                onChange={(e) => setLayerForm((f) => ({ ...f, nameEn: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="font-bold text-slate-600 block mb-1">
                Contenu GeoJSON ({layerForm.geoJsonText ? `${Math.round(layerForm.geoJsonText.length / 1024)} Ko` : 'vide'})
              </label>
              <textarea
                rows={4}
                placeholder='{"type":"FeatureCollection","features":[...]}'
                value={layerForm.geoJsonText}
                onChange={(e) => setLayerForm((f) => ({ ...f, geoJsonText: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-[11px]"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={layerForm.isVisibleByDefault}
                  onChange={(e) =>
                    setLayerForm((f) => ({ ...f, isVisibleByDefault: e.target.checked }))
                  }
                />
                <span>Afficher sur la carte publique</span>
              </label>
              <input
                type="number"
                min={0}
                value={layerForm.sortOrder}
                onChange={(e) => setLayerForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-200"
                title="Ordre d'affichage"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#02346D] hover:bg-[#012550] text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingLayerId ? 'Mettre à jour le plan' : 'Enregistrer le plan GeoJSON'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {layers.length === 0 && (
              <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
                Aucun plan d’aménagement GeoJSON importé pour le moment.
              </div>
            )}
            {layers.map((lyr) => {
              const featCount = Array.isArray(lyr.geoJsonData?.features)
                ? lyr.geoJsonData.features.length
                : 0;
              return (
                <div
                  key={lyr.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-5 h-5 rounded-md border border-slate-300 shrink-0"
                      style={{ backgroundColor: lyr.colorHex || '#02346D' }}
                    />
                    <div>
                      <div className="font-bold text-sm text-[#02346D]">
                        {pickLocalized(lyr.nameJson, locale)}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {lyr.code} · {featCount} entité(s) · ordre {lyr.sortOrder}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLayerVisibility(lyr)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {lyr.isVisibleByDefault ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <span>{lyr.isVisibleByDefault ? 'Visible' : 'Masqué'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditLayer(lyr)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#EBF1FC] text-[#02346D] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLayer(lyr.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Supprimer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
