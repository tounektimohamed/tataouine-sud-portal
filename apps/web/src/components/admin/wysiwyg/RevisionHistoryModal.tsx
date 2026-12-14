'use client';

import { useEffect, useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';

export function RevisionHistoryModal({
  open,
  pageId,
  token,
  onClose,
  onRestored,
}: {
  open: boolean;
  pageId: string;
  token: string;
  onClose: () => void;
  onRestored: (restoredPage: any) => void;
}) {
  const [revisions, setRevisions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !pageId) return;
    setLoading(true);
    apiFetch<{ revisions: any[] }>(`/pages/${pageId}/revisions`, { token })
      .then((res) => setRevisions(res.revisions || []))
      .catch(() => setRevisions([]))
      .finally(() => setLoading(false));
  }, [open, pageId, token]);

  if (!open) return null;

  const handleRestore = async (revId: string) => {
    const res = await apiFetch<{ page: any }>(`/pages/${pageId}/restore/${revId}`, {
      method: 'POST',
      token,
    });
    onRestored(res.page);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-extrabold text-lg text-[#02346D] flex items-center gap-2">
            <History className="w-5 h-5" />
            <span>Historique des révisions CMS</span>
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 py-6 text-center">Chargement des révisions...</p>
        ) : revisions.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">Aucune révision enregistrée pour cette page.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {revisions.map((rev) => (
              <div
                key={rev.id}
                className="p-3.5 rounded-xl bg-[#EBF1FC]/60 border border-slate-200 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-extrabold text-[#02346D]">
                    Version #{rev.version} · {Array.isArray(rev.blocksJson) ? rev.blocksJson.length : 0} bloc(s)
                  </div>
                  <div className="text-slate-500">
                    {rev.author?.fullName || 'CMS'} — {new Date(rev.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRestore(rev.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#02346D] text-white font-bold inline-flex items-center gap-1 hover:bg-[#012550] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurer</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
