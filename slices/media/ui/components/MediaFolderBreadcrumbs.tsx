/**
 * @module slices/media/ui/components/MediaFolderBreadcrumbs
 * @description Barra de navegação breadcrumb de subpastas com suporte a soltar itens arrastados.
 */

import { ChevronRight, Folder } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';

/** Propriedades da barra de breadcrumbs de pastas de mídia. */
interface MediaFolderBreadcrumbsProps {
  currentFolder: string;
  onSelectFolder: (folder: string) => void;
  selectedCount: number;
  dropTargetFolder: string | null;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
}

/**
 * Renderiza trilha clicável de pastas e contador de itens selecionados.
 */
export function MediaFolderBreadcrumbs({
  currentFolder,
  onSelectFolder,
  selectedCount,
  dropTargetFolder,
  onDropTargetChange,
  onFolderDropMove,
}: MediaFolderBreadcrumbsProps) {
  const breadcrumbs = currentFolder ? currentFolder.split('/') : [];

  return (
    <Surface
      tone="base-subtle"
      border="bottom"
      padding="x-sm"
      gap="sm"
      textSize="2xs"
      textTone="muted"
      className="flex items-center justify-between shrink-0"
    >
      <div className="flex items-center gap-1 overflow-x-auto">
        {currentFolder && (
          <Button
            size="icon-xs"
            variant={dropTargetFolder === '' ? 'accent' : 'ghost'}
            aria-label="Voltar para pasta principal"
            title="Pasta principal"
            onClick={() => onSelectFolder('')}
            onDragOver={event => {
              if (event.dataTransfer.types.includes('application/cordis-move-ids')) {
                event.preventDefault();
                onDropTargetChange('');
              }
            }}
            onDragLeave={() => onDropTargetChange(null)}
            onDrop={event => onFolderDropMove(event, '')}
          >
            <Folder className="h-3 w-3" />
          </Button>
        )}
        {breadcrumbs.map((segment, index) => {
          const path = breadcrumbs.slice(0, index + 1).join('/');
          return (
            <span key={path} className="flex shrink-0 items-center gap-1">
              {index > 0 && <ChevronRight className="h-2.5 w-2.5 text-faint-foreground" />}
              <Button
                size="xs"
                variant={dropTargetFolder === path ? 'accent' : path === currentFolder ? 'subtle' : 'ghost'}
                onClick={() => onSelectFolder(path)}
                onDragOver={event => {
                  if (event.dataTransfer.types.includes('application/cordis-move-ids')) {
                    event.preventDefault();
                    onDropTargetChange(path);
                  }
                }}
                onDragLeave={() => onDropTargetChange(null)}
                onDrop={event => onFolderDropMove(event, path)}
              >
                {segment}
              </Button>
            </span>
          );
        })}
      </div>
      {selectedCount > 0 && (
        <Badge variant="accent" size="xs">
          {selectedCount} sel.
        </Badge>
      )}
    </Surface>
  );
}
