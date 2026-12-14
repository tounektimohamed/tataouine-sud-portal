'use client';

import { useEffect, useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Link2 } from 'lucide-react';

export interface FloatingToolbarState {
  visible: boolean;
  top: number;
  left: number;
  allowRich: boolean;
}

export function FloatingToolbar({
  state,
  onCommand,
  onAlignChange,
}: {
  state: FloatingToolbarState | null;
  onCommand: (cmd: 'bold' | 'italic' | 'createLink', value?: string) => void;
  onAlignChange?: (align: 'start' | 'center' | 'end') => void;
}) {
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');

  useEffect(() => {
    if (!state?.visible) setLinkPromptOpen(false);
  }, [state?.visible]);

  if (!state?.visible) return null;

  return (
    <div
      style={{ top: Math.max(8, state.top), left: Math.max(12, state.left) }}
      onMouseDown={(e) => e.preventDefault()} // Préserve la sélection texte
      className="fixed z-50 -translate-y-full bg-[#012550] text-white rounded-xl shadow-2xl border border-white/15 px-2 py-1.5 flex items-center gap-1"
    >
      {state.allowRich && (
        <>
          <button
            type="button"
            title="Gras"
            onClick={() => onCommand('bold')}
            className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Italique"
            onClick={() => onCommand('italic')}
            className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Insérer un lien"
            onClick={() => setLinkPromptOpen((v) => !v)}
            className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 bg-white/20 mx-0.5" />
        </>
      )}

      {onAlignChange && (
        <>
          <button
            type="button"
            title="Aligner au début"
            onClick={() => onAlignChange('start')}
            className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Centrer"
            onClick={() => onAlignChange('center')}
            className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Aligner à la fin"
            onClick={() => onAlignChange('end')}
            className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>
        </>
      )}

      {linkPromptOpen && (
        <div className="ms-2 flex items-center gap-1 bg-white rounded-lg px-2 py-0.5 text-slate-900">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            className="text-xs w-36 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (linkUrl.trim()) onCommand('createLink', linkUrl.trim());
              setLinkPromptOpen(false);
            }}
            className="text-[11px] font-bold bg-[#02346D] text-white px-2 py-0.5 rounded cursor-pointer"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
}
