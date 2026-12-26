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
    <span className="flex h-full w-full items-start justify-center pt-2.5">
      <Icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
    </span>
  );
}

/**
 * Renderiza uma pasta física estilizada (aba superior + pocket fosco + miniaturas em leque no hover).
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
  const countLabel = itemCount === 1 ? '1 item' : `${itemCount} itens`;
  const previewItems: FolderCardPreviewItem[] = previews.map(entry => ({
    key: entry.key,
    content: renderPreviewContent(entry),
  }));

  return (
    <FolderCard
      name={name}
      subtitle={countLabel}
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
