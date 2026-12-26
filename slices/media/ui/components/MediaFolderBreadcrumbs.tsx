/**
 * @module slices/media/ui/components/MediaFolderBreadcrumbs
 * @description Trilha de pastas aninhadas usando primitivos shadcn `Breadcrumb` com colapso (`...`) e drag-and-drop.
 */

import { Fragment } from 'react';
import { useSignal } from '@preact/signals-react';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@ui/components/ui/breadcrumb';
import { Folder } from '@ui/components/ui/icons';
import { PopoverMenuPresence } from '@ui/components/ui/popover-menu';
import { Surface } from '@ui/components/ui/surface';

const MAX_VISIBLE_SEGMENTS = 3;

/** Propriedades da barra de breadcrumbs de pastas de mídia e arquivos. */
interface MediaFolderBreadcrumbsProps {
  currentFolder: string;
  rootLabel?: string;
  onSelectFolder: (folder: string) => void;
  dropTargetFolder: string | null;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
}

function getDropProps(
  targetPath: string,
  onDropTargetChange: (folder: string | null) => void,
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void,
) {
  return {
    onDragOver: (event: React.DragEvent) => {
      if (!event.dataTransfer.types.includes('application/cordis-move-ids')) return;
      event.preventDefault();
      onDropTargetChange(targetPath);
    },
    onDragLeave: () => onDropTargetChange(null),
    onDrop: (event: React.DragEvent) => onFolderDropMove(event, targetPath),
  };
}

function CollapsedAncestorsMenu({
  hiddenAncestors,
  dropTargetFolder,
  onSelectFolder,
  onDropTargetChange,
  onFolderDropMove,
}: {
  hiddenAncestors: Array<{ name: string; path: string }>;
  dropTargetFolder: string | null;
  onSelectFolder: (folder: string) => void;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
}) {
  const isOpen = useSignal(false);

  return (
    <BreadcrumbItem className="relative">
      <BreadcrumbLink
        variant="icon"
        aria-label="Mostrar pastas ocultas"
        aria-expanded={isOpen.value}
        onClick={() => {
          isOpen.value = !isOpen.value;
        }}
      >
        <BreadcrumbEllipsis />
      </BreadcrumbLink>
      <PopoverMenuPresence isOpen={isOpen.value} align="left" width="sm">
        <div className="flex flex-col px-1">
          {hiddenAncestors.map(ancestor => (
            <BreadcrumbLink
              key={ancestor.path}
              variant="menu"
              active={dropTargetFolder === ancestor.path}
              onClick={() => {
                isOpen.value = false;
                onSelectFolder(ancestor.path);
              }}
              {...getDropProps(ancestor.path, onDropTargetChange, onFolderDropMove)}
            >
              <Folder className="h-3 w-3 shrink-0 text-muted-foreground" strokeWidth={1.75} />
              <span className="truncate">{ancestor.name}</span>
            </BreadcrumbLink>
          ))}
        </div>
      </PopoverMenuPresence>
    </BreadcrumbItem>
  );
}

/**
 * Renderiza trilha de pastas com `Breadcrumb` (shadcn), raiz clicável, dropdown em `...` acima de 3 níveis e drop em cada segmento.
 */
export function MediaFolderBreadcrumbs({
  currentFolder,
  rootLabel = 'Mídias',
  onSelectFolder,
  dropTargetFolder,
  onDropTargetChange,
  onFolderDropMove,
}: MediaFolderBreadcrumbsProps) {
  const segments = currentFolder ? currentFolder.split('/').filter(Boolean) : [];
  if (segments.length === 0) return null;

  const isCollapsed = segments.length > MAX_VISIBLE_SEGMENTS;
  const visibleStartIndex = isCollapsed ? segments.length - (MAX_VISIBLE_SEGMENTS - 1) : 0;
  const allEntries = segments.map((name, index) => ({
    name,
    path: segments.slice(0, index + 1).join('/'),
  }));
  const hiddenAncestors = allEntries.slice(0, visibleStartIndex);
  const visibleEntries = allEntries.slice(visibleStartIndex);

  return (
    <Surface
      tone="base-subtle"
      border="bottom"
      padding="x-sm"
      data-testid="folder-breadcrumbs"
      className="flex shrink-0 items-center"
    >
      <Breadcrumb className="w-full">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              active={dropTargetFolder === ''}
              title={`Voltar para ${rootLabel}`}
              aria-label={`Voltar para ${rootLabel}`}
              onClick={() => onSelectFolder('')}
              {...getDropProps('', onDropTargetChange, onFolderDropMove)}
            >
              <Folder className="h-3 w-3 shrink-0" strokeWidth={1.75} />
              <span>{rootLabel}</span>
            </BreadcrumbLink>
          </BreadcrumbItem>

          {hiddenAncestors.length > 0 && (
            <>
              <BreadcrumbSeparator />
              <CollapsedAncestorsMenu
                hiddenAncestors={hiddenAncestors}
                dropTargetFolder={dropTargetFolder}
                onSelectFolder={onSelectFolder}
                onDropTargetChange={onDropTargetChange}
                onFolderDropMove={onFolderDropMove}
              />
            </>
          )}

          {visibleEntries.map(entry => {
            const isCurrent = entry.path === currentFolder;
            return (
              <Fragment key={entry.path}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {isCurrent ? (
                    <BreadcrumbPage dropActive={dropTargetFolder === entry.path} title={entry.name}>
                      {entry.name}
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink
                      active={dropTargetFolder === entry.path}
                      title={entry.path}
                      onClick={() => onSelectFolder(entry.path)}
                      {...getDropProps(entry.path, onDropTargetChange, onFolderDropMove)}
                    >
                      {entry.name}
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </Surface>
  );
}
