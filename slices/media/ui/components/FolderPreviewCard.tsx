/**
 * @module slices/media/ui/components/FolderPreviewCard
 * @description Cartão de pasta unificado com até 3 miniaturas espiando pelo topo (Imagens, Vídeos, Áudio e Arquivos/Slides).
 */

import { Card } from '@ui/components/ui/card';
import { Folder, Music, Presentation } from '@ui/components/ui/icons';
import { Surface } from '@ui/components/ui/surface';
import type { FolderPreviewEntry } from '../types/folder-preview-types';

/** Propriedades do cartão de pasta com miniaturas empilhadas. */
interface FolderPreviewCardProps {
  name: string;
  itemCount: number;
  previews: FolderPreviewEntry[];
  isDropTarget?: boolean;
  onSelect: () => void;
  onDragOver: (event: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (event: React.DragEvent) => void;
  onContextMenu: (event: React.MouseEvent) => void;
}

const PEEK_OFFSETS = [
  'left-2 right-6 top-1 -rotate-2 opacity-75',
  'left-4 right-4 top-0.5 rotate-1 opacity-90',
  'left-6 right-2 top-1.5 rotate-3 opacity-100',
] as const;

function PeekItem({ entry, offsetClass }: { entry: FolderPreviewEntry; offsetClass: string }) {
  if (entry.src) {
    return (
      <div className={`pointer-events-none absolute h-9 ${offsetClass}`}>
        <Surface tone="elevated" border="subtle" radius="sm" shadow="sm" overflow="hidden" className="h-full w-full">
          <img src={entry.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </Surface>
      </div>
    );
  }
  const Icon = entry.kind === 'audio' ? Music : Presentation;
  return (
    <div className={`pointer-events-none absolute h-9 ${offsetClass}`}>
      <Surface
        tone="elevated"
        border="subtle"
        radius="sm"
        shadow="sm"
        className="flex h-full w-full items-center justify-center"
      >
        <Icon className="h-3.5 w-3.5 text-subtle-foreground" strokeWidth={1.5} />
      </Surface>
    </div>
  );
}

/**
 * Renderiza uma pasta com aspecto de arquivo real mostrando previews do conteúdo espiando pelo topo.
 */
export function FolderPreviewCard({
  name,
  itemCount,
  previews,
  isDropTarget = false,
  onSelect,
  onDragOver,
  onDragLeave,
  onDrop,
  onContextMenu,
}: FolderPreviewCardProps) {
  const visiblePreviews = previews.slice(0, 3);
  const hasPreviews = visiblePreviews.length > 0;
  const countLabel = itemCount === 1 ? '1 item' : `${itemCount} itens`;

  return (
    <Card
      variant={isDropTarget ? 'active' : 'recessed'}
      padding="none"
      interactive
      data-slot="folder-preview-card"
      onClick={onSelect}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onContextMenu={onContextMenu}
      className="relative flex h-20 flex-col justify-end overflow-hidden"
    >
      {hasPreviews && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-1 top-1.5 h-10">
          {visiblePreviews.map((entry, index) => (
            <PeekItem
              key={entry.key}
              entry={entry}
              offsetClass={PEEK_OFFSETS[Math.min(index, PEEK_OFFSETS.length - 1)] ?? PEEK_OFFSETS[0]}
            />
          ))}
        </div>
      )}

      <Surface
        tone={isDropTarget ? 'accent' : 'base'}
        border="top"
        padding="px-sm"
        gap="sm"
        className="relative z-10 flex h-10 items-center"
      >
        <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-foreground-secondary">{name}</p>
          <p className="truncate text-2xs text-subtle-foreground">{countLabel}</p>
        </div>
      </Surface>
    </Card>
  );
}
