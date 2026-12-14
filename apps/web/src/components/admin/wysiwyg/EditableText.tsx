'use client';

import { useEffect, useRef } from 'react';
import type { FloatingToolbarState } from './FloatingToolbar';

export function EditableText({
  value,
  onCommit,
  as = 'span',
  className = '',
  previewMode = false,
  allowRich = false,
  placeholder = 'Cliquez pour éditer...',
  onShowToolbar,
  onHideToolbar,
  onSelectElement,
}: {
  value: string;
  onCommit: (nextVal: string) => void;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  className?: string;
  previewMode?: boolean;
  allowRich?: boolean;
  placeholder?: string;
  onShowToolbar?: (state: FloatingToolbarState) => void;
  onHideToolbar?: () => void;
  onSelectElement?: () => void;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const lastCommittedRef = useRef(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement === el) return;
    lastCommittedRef.current = value;
    if (allowRich) {
      if (el.innerHTML !== value) el.innerHTML = value || '';
    } else {
      if (el.innerText !== value) el.innerText = value || '';
    }
  }, [value, allowRich]);

  if (previewMode) {
    const Tag = as;
    return allowRich ? (
      <Tag className={className} dangerouslySetInnerHTML={{ __html: value }} />
    ) : (
      <Tag className={className}>{value}</Tag>
    );
  }

  const updateToolbarPosition = () => {
    const el = ref.current;
    if (!el || !onShowToolbar) return;
    const rect = el.getBoundingClientRect();
    onShowToolbar({
      visible: true,
      top: rect.top - 8,
      left: rect.left,
      allowRich,
    });
  };

  const handleBlur = () => {
    const el = ref.current;
    if (!el) return;
    const raw = allowRich ? el.innerHTML : el.innerText;
    const normalized = raw.trim() === '' ? '' : raw;
    if (normalized !== lastCommittedRef.current) {
      lastCommittedRef.current = normalized;
      onCommit(normalized);
    }
    setTimeout(() => {
      onHideToolbar?.();
    }, 120);
  };

  const Tag = as as any;
  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onFocus={() => {
        onSelectElement?.();
        updateToolbarPosition();
      }}
      onMouseUp={updateToolbarPosition}
      onKeyUp={updateToolbarPosition}
      onBlur={handleBlur}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        onSelectElement?.();
      }}
      className={`${className} outline-none rounded transition-shadow hover:outline-dashed hover:outline-2 hover:outline-blue-500/70 focus:outline-solid focus:outline-2 focus:outline-[#FFCE20] empty:before:content-[attr(data-placeholder)] empty:before:opacity-50`}
    />
  );
}
