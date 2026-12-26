/**
 * @module slices/media/ui/components/MediaFolderBreadcrumbs
 * @description Trilha de pastas aninhadas com colapso automático (`..`) acima de 3 níveis e suporte a drag-and-drop.
 */

import { ChevronRight } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';

const MAX_VISIBLE_SEGMENTS = 3;

/** Propriedades da barra de breadcrumbs de pastas de mídia e arquivos. */
interface MediaFolderBreadcrumbsProps {
  currentFolder: string;
  onSelectFolder: (folder: string) => void;
  dropTargetFolder: string | null;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
}

/**
 * Renderiza trilha clicável (`Pasta Pai > Pasta Filho > Atual`) colapsando para `..` acima de 3 níveis.
 */
export function MediaFolderBreadcrumbs({
  currentFolder,
  onSelectFolder,
  dropTargetFolder,
  onDropTargetChange,
  onFolderDropMove,
}: MediaFolderBreadcrumbsProps) {
  const segments = currentFolder ? currentFolder.split('/').filter(Boolean) : [];
  if (segments.length === 0) return null;

  const isCollapsed = segments.length > MAX_VISIBLE_SEGMENTS;
  const visibleStartIndex = isCollapsed ? segments.length - MAX_VISIBLE_SEGMENTS : 0;
  const parentFolder = segments.slice(0, -1).join('/');
  const visibleSegments = segments.slice(visibleStartIndex);

  const handleDragOver = (event: React.DragEvent, targetFolder: string) => {
    if (!event.dataTransfer.types.includes('application/cordis-move-ids')) return;
    event.preventDefault();
    onDropTargetChange(targetFolder);
  };

  return (
    <Surface
      tone="base-subtle"
      border="bottom"
      padding="x-sm"
      gap="xs"
      textSize="2xs"
      textTone="muted"
      data-testid="folder-breadcrumbs"
      className="flex shrink-0 items-center overflow-hidden"
    >
      <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
        <Button
          size="xs"
          variant={dropTargetFolder === parentFolder ? 'accent' : 'ghost'}
          aria-label="Voltar para pasta anterior"
          title={parentFolder ? `Voltar para ${parentFolder}` : 'Voltar para a raiz'}
          onClick={() => onSelectFolder(parentFolder)}
          onDragOver={event => handleDragOver(event, parentFolder)}
          onDragLeave={() => onDropTargetChange(null)}
          onDrop={event => onFolderDropMove(event, parentFolder)}
        >
          ..
        </Button>

        {visibleSegments.map((segment, offset) => {
          const absoluteIndex = visibleStartIndex + offset;
          const path = segments.slice(0, absoluteIndex + 1).join('/');
          const isCurrent = path === currentFolder;
          const variant = dropTargetFolder === path ? 'accent' : isCurrent ? 'subtle' : 'ghost';
          return (
            <span key={path} className="flex shrink-0 items-center gap-1">
              <ChevronRight className="h-2.5 w-2.5 text-faint-foreground" />
              <Button
                size="xs"
                variant={variant}
                aria-current={isCurrent ? 'location' : undefined}
                onClick={() => onSelectFolder(path)}
                onDragOver={event => handleDragOver(event, path)}
                onDragLeave={() => onDropTargetChange(null)}
                onDrop={event => onFolderDropMove(event, path)}
              >
                {segment}
              </Button>
            </span>
          );
        })}
      </div>
    </Surface>
  );
}
