'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { BLOCK_CATALOG, type CmsBlockDraft } from './types';

export function QuickInsertDivider({
  insertAtIndex,
  previewMode,
  onInsert,
}: {
  insertAtIndex: number;
  previewMode: boolean;
  onInsert: (index: number, block: CmsBlockDraft) => void;
}) {
  const [open, setOpen] = useState(false);

  if (previewMode) return null;

  return (
    <div className="relative my-2 flex items-center justify-center group/ins">
      <div className="absolute inset-x-4 h-px bg-blue-300/40 group-hover/ins:bg-blue-500/70 transition" />
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative z-10 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-blue-300 text-[#02346D] text-[11px] font-bold shadow-xs opacity-60 group-hover/ins:opacity-100 hover:bg-[#02346D] hover:text-white transition cursor-pointer"
      >
        {open ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
        <span>Ajouter un bloc ici</span>
      </button>

      {open && (
        <div className="absolute top-full mt-2 z-40 w-[520px] max-w-[92vw] bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {BLOCK_CATALOG.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => {
                onInsert(insertAtIndex, item.createDefault());
                setOpen(false);
              }}
              className="text-start p-3 rounded-xl border border-slate-100 hover:border-[#02346D] hover:bg-[#EBF1FC]/60 transition cursor-pointer"
            >
              <div className="font-bold text-xs text-[#02346D]">{item.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{item.description}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
