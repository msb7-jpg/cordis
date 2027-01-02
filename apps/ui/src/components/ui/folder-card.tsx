/**
 * @module ui/components/ui/folder-card
 * @description Cartão de pasta compacto padronizado com os cards de arquivo (`h-20`, barra `h-6` Smoke Glass S1, `text-caption` Geist e `Layers`).
 */

import type { ComponentProps, ReactNode } from 'react';
import { Layers } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';

/** Item visual renderizado dentro do leque de previews do `FolderCard`. */
export interface FolderCardPreviewItem {
  key: string;
  content: ReactNode;
}

/** Propriedades do cartão de pasta estilo macOS com previews em leque. */
export interface FolderCardProps extends Omit<ComponentProps<'button'>, 'title'> {
  name: string;
  count: number;
  previews: FolderCardPreviewItem[];
  isDropTarget?: boolean;
}

const MAX_STACK_CLASS = 4;

const REST_AND_HOVER_FAN: Record<number, readonly string[]> = {
  1: ['inset-x-2 top-1.5 rotate-0 group-hover:-translate-y-1.5 group-hover:scale-[1.02]'],
  2: [
    'left-1.5 right-6 top-2 -rotate-4 group-hover:-translate-x-0.5 group-hover:-translate-y-2 group-hover:-rotate-6',
    'left-6 right-1.5 top-1.5 rotate-4 group-hover:translate-x-0.5 group-hover:-translate-y-2.5 group-hover:rotate-6',
  ],
  3: [
    'left-1 right-8 top-2 -rotate-4 opacity-90 group-hover:-translate-x-0.5 group-hover:-translate-y-2 group-hover:-rotate-7 group-hover:opacity-100',
    'left-8 right-1 top-2 rotate-4 opacity-90 group-hover:translate-x-0.5 group-hover:-translate-y-2 group-hover:rotate-7 group-hover:opacity-100',
    'inset-x-2.5 top-1 rotate-0 group-hover:-translate-y-2.5 group-hover:scale-[1.02]',
  ],
  4: [
    'left-1 right-9 top-2.5 -rotate-5 opacity-85 group-hover:-translate-x-0.5 group-hover:-translate-y-1.5 group-hover:-rotate-8 group-hover:opacity-100',
    'left-9 right-1 top-2.5 rotate-5 opacity-85 group-hover:translate-x-0.5 group-hover:-translate-y-1.5 group-hover:rotate-8 group-hover:opacity-100',
    'left-3 right-5 top-1.5 -rotate-2 opacity-95 group-hover:-translate-x-0.5 group-hover:-translate-y-2.5 group-hover:-rotate-4',
    'left-5 right-3 top-1 rotate-2 opacity-95 group-hover:translate-x-0.5 group-hover:-translate-y-3 group-hover:rotate-4',
  ],
};

/**
 * Renderiza uma pasta física com mesma altura (`h-20`), barra (`h-6`) e tipografia (`text-caption`) dos cards de arquivo.
 */
export function FolderCard({
  name,
  count,
  previews,
  isDropTarget = false,
  className,
  type = 'button',
  ...props
}: FolderCardProps) {
  const stackCount = Math.min(Math.max(previews.length, 0), MAX_STACK_CLASS);
  const visible = previews.slice(0, stackCount);
  const slotClasses = REST_AND_HOVER_FAN[stackCount] ?? [];
  const countTooltip = `${count} ${count === 1 ? 'arquivo' : 'arquivos'}`;

  return (
    <button
      type={type}
      data-slot="folder-preview-card"
      data-preview-count={stackCount}
      title={`${name} — ${countTooltip}`}
      className={cn(
        'group relative z-0 flex w-full flex-col pt-2 text-left outline-none select-none cursor-pointer hover:z-40',
        'focus-visible:ring-1 focus-visible:ring-border-focus focus-visible:rounded-xl',
        className,
      )}
      {...props}
    >
      {/* Back ear tab */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-0 left-0 h-2.5 w-11 rounded-t-md border-t border-x transition-colors duration-200',
          isDropTarget
            ? 'border-accent-strong/70 bg-accent/20'
            : 'border-border-strong bg-elevated group-hover:border-border-focus',
        )}
      />

      {/* Folder body matching single-file card height (h-20) */}
      <span
        className={cn(
          'relative flex h-20 w-full flex-col justify-end rounded-xl rounded-tl-none border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isDropTarget
            ? 'border-accent-strong/80 bg-accent/10 ring-1 ring-accent-strong/40'
            : 'border-border-strong bg-elevated group-hover:border-border-focus',
        )}
      >
        {/* Fanned preview thumbnails (clipped at bottom edge to prevent tilted corners from leaking) */}
        {stackCount > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-6 bottom-0 overflow-hidden rounded-b-[11px]"
          >
            <span className="absolute inset-x-0 top-6 bottom-0">
              {visible.map((entry, idx) => (
                <span
                  key={entry.key}
                  className={cn(
                    'absolute flex h-17 items-center justify-center overflow-hidden rounded-md border border-border-strong bg-surface shadow-md',
                    'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    'transform-gpu backface-hidden [outline:1px_solid_transparent]',
                    idx === stackCount - 1 ? 'z-20' : 'z-10',
                    slotClasses[idx] ?? '',
                  )}
                >
                  {entry.content}
                </span>
              ))}
            </span>
          </span>
        )}

        {/* Unified h-6 Smoke Glass S1 bottom bar matching MediaGridCard & PptxDeckRow */}
        <span
          className={cn(
            'relative z-30 flex h-6 w-full items-center justify-between gap-1.5 rounded-b-[11px] px-1.5',
            'transition-colors duration-200',
            isDropTarget ? 'border-t border-accent-strong/60 bg-accent/25 backdrop-blur-md' : 'glass-card-bar',
          )}
        >
          <span className="min-w-0 truncate text-caption font-medium leading-none text-foreground-strong">{name}</span>
          <span
            title={countTooltip}
            aria-label={countTooltip}
            className="inline-flex shrink-0 items-center gap-0.5 text-2xs font-medium leading-none tabular-nums text-muted-foreground"
          >
            <Layers className="h-2.5 w-2.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{count}</span>
          </span>
        </span>
      </span>
    </button>
  );
}
