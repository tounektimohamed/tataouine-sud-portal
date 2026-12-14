'use client';

import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react';

export function BlockWrapper({
  index,
  total,
  blockType,
  isVisible,
  isSelected,
  previewMode,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onToggleVisibility,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  children,
}: {
  index: number;
  total: number;
  blockType: string;
  isVisible: boolean;
  isSelected: boolean;
  previewMode: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onToggleVisibility: () => void;
  onDelete: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  children: React.ReactNode;
}) {
  if (previewMode) {
    return isVisible ? <>{children}</> : null;
  }

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        onDragStart();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver(e);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`group/block relative transition-all ${
        isSelected
          ? 'ring-2 ring-blue-600 ring-offset-2 rounded-2xl'
          : 'hover:outline-dashed hover:outline-2 hover:outline-blue-400/80 hover:rounded-2xl'
      } ${!isVisible ? 'opacity-45 grayscale' : ''}`}
    >
      {/* Barre d'actions flottante au survol ou sélection */}
      <div
        className={`absolute top-2 end-3 z-30 flex items-center gap-1 bg-[#02346D] text-white rounded-xl px-2 py-1 shadow-lg text-[11px] font-bold transition-opacity ${
          isSelected ? 'opacity-100' : 'opacity-0 group-hover/block:opacity-100'
        }`}
      >
        <span className="cursor-grab active:cursor-grabbing px-1 text-[#FFCE20] inline-flex items-center gap-1">
          <GripVertical className="w-3.5 h-3.5" />
          <span>{blockType}</span>
        </span>
        <span className="w-px h-3.5 bg-white/20 mx-0.5" />
        <button
          type="button"
          disabled={index === 0}
          onClick={(e) => {
            e.stopPropagation();
            onMoveUp();
          }}
          title="Monter"
          className="p-1 rounded hover:bg-white/15 disabled:opacity-30 cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={(e) => {
            e.stopPropagation();
            onMoveDown();
          }}
          title="Descendre"
          className="p-1 rounded hover:bg-white/15 disabled:opacity-30 cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate();
          }}
          title="Dupliquer"
          className="p-1 rounded hover:bg-white/15 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleVisibility();
          }}
          title={isVisible ? 'Masquer' : 'Afficher'}
          className="p-1 rounded hover:bg-white/15 cursor-pointer"
        >
          {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-amber-300" />}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          title="Supprimer le bloc"
          className="p-1 rounded hover:bg-red-500/80 text-red-200 hover:text-white cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {children}
    </div>
  );
}
