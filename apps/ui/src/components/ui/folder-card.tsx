/**
 * @module ui/components/ui/folder-card
 * @description Cartão de pasta estilo macOS dark mode com aba superior, pocket translúcido e leque de miniaturas no hover.
 */

import type { ComponentProps, ReactNode } from 'react';
import { Folder } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';

/** Item visual renderizado dentro do leque de previews do `FolderCard`. */
export interface FolderCardPreviewItem {
  key: string;
  content: ReactNode;
}

/** Propriedades do cartão de pasta estilo macOS com previews em leque. */
export interface FolderCardProps extends Omit<ComponentProps<'button'>, 'title'> {
  name: string;
  subtitle: string;
  previews: FolderCardPreviewItem[];
  isDropTarget?: boolean;
}

const MAX_STACK_CLASS = 4;

const REST_AND_HOVER_FAN: Record<number, readonly string[]> = {
  1: ['inset-x-6 top-2 rotate-0 group-hover:-translate-y-2 group-hover:scale-[1.03]'],
  2: [
    'left-4 right-9 top-2.5 -rotate-5 group-hover:-translate-x-1 group-hover:-translate-y-2.5 group-hover:-rotate-8',
    'left-9 right-4 top-2 rotate-5 group-hover:translate-x-1 group-hover:-translate-y-3 group-hover:rotate-8',
  ],
  3: [
    'left-3 right-11 top-3 -rotate-7 opacity-90 group-hover:-translate-x-1 group-hover:-translate-y-2.5 group-hover:-rotate-11 group-hover:opacity-100',
    'left-11 right-3 top-3 rotate-7 opacity-90 group-hover:translate-x-1 group-hover:-translate-y-2.5 group-hover:rotate-11 group-hover:opacity-100',
    'inset-x-6 top-1.5 rotate-0 group-hover:-translate-y-3.5 group-hover:scale-[1.03]',
  ],
  4: [
    'left-2.5 right-12 top-3 -rotate-8 opacity-85 group-hover:-translate-x-1 group-hover:-translate-y-2 group-hover:-rotate-12 group-hover:opacity-100',
    'left-12 right-2.5 top-3 rotate-8 opacity-85 group-hover:translate-x-1 group-hover:-translate-y-2 group-hover:rotate-12 group-hover:opacity-100',
    'left-5 right-8 top-2 -rotate-3 opacity-95 group-hover:-translate-x-0.5 group-hover:-translate-y-3 group-hover:-rotate-5',
    'left-8 right-5 top-1.5 rotate-3 opacity-95 group-hover:translate-x-0.5 group-hover:-translate-y-3.5 group-hover:rotate-5',
  ],
};

/**
 * Renderiza uma pasta física estilizada (aba superior + pocket fosco + miniaturas empilhadas com fan-out no hover).
 */
export function FolderCard({
  name,
  subtitle,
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
          'relative flex h-24 w-full flex-col justify-end rounded-lg rounded-tl-none border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isDropTarget
            ? 'border-accent-strong/80 bg-accent/10 ring-1 ring-accent-strong/40'
            : 'border-border-strong/50 bg-elevated/90 shadow-md group-hover:border-border-strong/80 group-hover:shadow-lg',
        )}
      >
        {/* Inner dark pocket well */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-1 bottom-9 rounded-md bg-canvas/70"
        />

        {/* Fanned preview thumbnails */}
        {stackCount > 0 && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-14">
            {visible.map((entry, idx) => (
              <span
                key={entry.key}
                className={cn(
                  'absolute flex h-12 items-center justify-center overflow-hidden rounded-md border border-border-strong/70 bg-surface shadow-md',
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

        {/* Frosted translucent front flap/pocket */}
        <span
          className={cn(
            'relative z-30 flex h-11 w-full items-center gap-2 rounded-b-lg border-t px-2.5 backdrop-blur-md',
            'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isDropTarget
              ? 'border-accent-strong/60 bg-accent/20'
              : 'border-border-strong/60 bg-surface/92 group-hover:bg-surface/85',
          )}
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-foreground/10" />
          <Folder
            className={cn(
              'h-3.5 w-3.5 shrink-0 transition-colors',
              isDropTarget ? 'text-accent' : 'text-muted-foreground group-hover:text-foreground-soft',
            )}
            strokeWidth={1.75}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium leading-tight text-foreground-strong">{name}</span>
            <span className="block truncate text-2xs leading-tight text-muted-foreground">{subtitle}</span>
          </span>
        </span>
      </span>
    </button>
  );
}
