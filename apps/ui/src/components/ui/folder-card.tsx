/**
 * @module ui/components/ui/folder-card
 * @description Cartão de pasta compacto estilo macOS dark mode com aba superior, vidro cristalino (N2) e contagem com ícone de camadas.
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
    'left-1 right-8 top-2.5 -rotate-5 opacity-90 group-hover:-translate-x-0.5 group-hover:-translate-y-2 group-hover:-rotate-8 group-hover:opacity-100',
    'left-8 right-1 top-2.5 rotate-5 opacity-90 group-hover:translate-x-0.5 group-hover:-translate-y-2 group-hover:rotate-8 group-hover:opacity-100',
    'inset-x-2.5 top-1 rotate-0 group-hover:-translate-y-3 group-hover:scale-[1.02]',
  ],
  4: [
    'left-1 right-9 top-3 -rotate-6 opacity-85 group-hover:-translate-x-0.5 group-hover:-translate-y-1.5 group-hover:-rotate-9 group-hover:opacity-100',
    'left-9 right-1 top-3 rotate-6 opacity-85 group-hover:translate-x-0.5 group-hover:-translate-y-1.5 group-hover:rotate-9 group-hover:opacity-100',
    'left-3 right-5 top-1.5 -rotate-2 opacity-95 group-hover:-translate-x-0.5 group-hover:-translate-y-2.5 group-hover:-rotate-4',
    'left-5 right-3 top-1 rotate-2 opacity-95 group-hover:translate-x-0.5 group-hover:-translate-y-3 group-hover:rotate-4',
  ],
};

/**
 * Renderiza uma pasta física compacta (aba superior + miniaturas em leque + pocket de vidro cristalino com nome e contagem).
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

  return (
    <button
      type={type}
      data-slot="folder-preview-card"
      data-preview-count={stackCount}
      className={cn(
        'group relative z-0 flex w-full flex-col pt-2.5 text-left outline-none select-none cursor-pointer hover:z-40',
        'focus-visible:ring-1 focus-visible:ring-border-focus focus-visible:rounded-lg',
        className,
      )}
      {...props}
    >
      {/* Back ear tab */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-0 left-0 h-3 w-12 rounded-t-md border-t border-x transition-colors duration-200',
          isDropTarget
            ? 'border-accent-strong/70 bg-accent/20'
            : 'border-border-strong/50 bg-elevated group-hover:border-border-strong/80',
        )}
      />

      {/* Folder back body */}
      <span
        className={cn(
          'relative flex h-23 w-full flex-col justify-end rounded-lg rounded-tl-none border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isDropTarget
            ? 'border-accent-strong/80 bg-accent/10 ring-1 ring-accent-strong/40'
            : 'border-border-strong/50 bg-elevated/90 shadow-md group-hover:border-border-strong/80 group-hover:shadow-lg',
        )}
      >
        {/* Fanned preview thumbnails extending behind crystal glass pocket */}
        {stackCount > 0 && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
            {visible.map((entry, idx) => (
              <span
                key={entry.key}
                className={cn(
                  'absolute flex h-20 items-center justify-center overflow-hidden rounded-md border border-border-strong/60 bg-surface shadow-md',
                  'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                  idx === stackCount - 1 ? 'z-20' : 'z-10',
                  slotClasses[idx] ?? '',
                )}
              >
                {entry.content}
              </span>
            ))}
          </span>
        )}

        {/* Compact crystal glass front pocket (no redundant folder icon, no "itens" word) */}
        <span
          className={cn(
            'relative z-30 flex h-7.5 w-full items-center justify-between gap-2 rounded-b-lg border-t px-2.5',
            'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isDropTarget ? 'border-accent-strong/60 bg-accent/25 backdrop-blur-md' : 'glass-pocket',
          )}
        >
          <span className="glass-pocket-text min-w-0 truncate text-xs font-medium text-foreground-strong">{name}</span>
          <span
            aria-label={`${count} ${count === 1 ? 'item' : 'itens'}`}
            className="glass-pocket-text inline-flex shrink-0 items-center gap-1 text-caption font-medium tabular-nums text-foreground-soft/90"
          >
            <Layers className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{count}</span>
          </span>
        </span>
      </span>
    </button>
  );
}
