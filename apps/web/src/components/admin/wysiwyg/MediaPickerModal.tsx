'use client';

import { useEffect, useState } from 'react';
import { Image as ImageIcon, Upload, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';

export function MediaPickerModal({
  open,
  token,
  onClose,
  onSelect,
}: {
  open: boolean;
  token: string;
  onClose: () => void;
  onSelect: (url: string, mediaId?: string) => void;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const loadMedia = async () => {
    try {
      const res = await apiFetch<{ items: any[] }>('/media', { token });
      setItems(res.items || []);
    } catch {
      setItems([]);
    }
  };

  useEffect(() => {
    if (open) loadMedia();
  }, [open]);

  if (!open) return null;

  const uploadFile = async (file: File) => {
    setError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ item: { id?: string; url: string } }>('/media', {
        method: 'POST',
        token,
        body: fd,
      });
      await loadMedia();
      onSelect(res.item.url, res.item.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur upload image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-lg text-[#02346D] flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            <span>Médiathèque & Remplacement d'image</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Zone Drag & Drop */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) uploadFile(file);
          }}
          className={`flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed cursor-pointer transition ${
            dragging ? 'border-[#02346D] bg-[#EBF1FC]' : 'border-slate-300 hover:border-[#02346D]'
          }`}
        >
          <Upload className="w-6 h-6 text-[#02346D]" />
          <div className="text-sm font-bold text-[#02346D]">
            {uploading ? 'Import en cours...' : 'Glissez-déposez une image ici ou cliquez pour choisir'}
          </div>
          <div className="text-xs text-slate-500">PNG, JPG ou WebP (max 8 Mo)</div>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadFile(file);
            }}
          />
        </label>

        {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold">{error}</div>}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.url, item.id);
                onClose();
              }}
              className="group rounded-xl border border-slate-200 hover:border-[#02346D] overflow-hidden text-start cursor-pointer"
            >
              <img src={item.url} alt={item.originalName} className="w-full h-24 object-cover bg-slate-100" />
              <div className="p-2 text-[11px] font-semibold text-slate-700 truncate group-hover:text-[#02346D]">
                {item.originalName}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
