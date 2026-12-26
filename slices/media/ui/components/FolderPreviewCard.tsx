/**
 * @module slices/media/ui/components/FolderPreviewCard
 * @description Adaptador de pasta com miniaturas espiando sobre o primitivo `FolderCard` estilo macOS.
 */

import { FolderCard, type FolderCardPreviewItem } from '@ui/components/ui/folder-card';
import { Music, Presentation } from '@ui/components/ui/icons';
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

function renderPreviewContent(entry: FolderPreviewEntry) {
  if (entry.src) {
    return <img src={entry.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />;
  }
  const Icon = entry.kind === 'audio' ? Music : Presentation;
  return (
    <span className="flex h-full w-full items-start justify-center pt-3.5">
      <Icon className="h-4.5 w-4.5 text-muted-foreground" strokeWidth={1.5} />
    </span>
  );
}

/**
 * Renderiza uma pasta física estilizada (aba superior + miniaturas em leque + pocket de vidro cristalino).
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
  const previewItems: FolderCardPreviewItem[] = previews.map(entry => ({
    key: entry.key,
    content: renderPreviewContent(entry),
  }));

  return (
    <FolderCard
      name={name}
      count={itemCount}
      previews={previewItems}
      isDropTarget={isDropTarget}
      onClick={onSelect}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onContextMenu={onContextMenu}
    />
  );
}
