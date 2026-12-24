/**
 * @module slices/pptx/ui/components/PptxFilesToolbar
 * @description Barra de ferramentas e breadcrumb de pastas para o painel de apresentações PPTX/PDF.
 */

import type { RefObject } from 'react';
import { FolderPlus, FolderOpen, RefreshCw, Upload } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { FileInput } from '@ui/components/ui/file-input';
import { SearchInput } from '@ui/components/ui/input';
import { Surface } from '@ui/components/ui/surface';
import { MediaFolderBreadcrumbs } from '@slices/media/ui/components/MediaFolderBreadcrumbs';

/** Propriedades da barra de ferramentas do painel de arquivos PPTX/PDF. */
interface PptxFilesToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  currentFolder: string;
  onSelectFolder: (folder: string) => void;
  immediateChildFoldersCount: number;
  selectedCount: number;
  isUploading: boolean;
  dropTargetFolder: string | null;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onUploadFiles: (files: FileList) => void;
  onCreateFolder: () => void;
  onOpenLocalFolder: () => void;
  onRescan: () => void;
}

/**
 * Renderiza barra de busca, ações de pasta/importação e navegação breadcrumb de apresentações.
 */
export function PptxFilesToolbar({
  searchQuery,
  onSearchChange,
  currentFolder,
  onSelectFolder,
  immediateChildFoldersCount,
  selectedCount,
  isUploading,
  dropTargetFolder,
  onDropTargetChange,
  onFolderDropMove,
  fileInputRef,
  onUploadFiles,
  onCreateFolder,
  onOpenLocalFolder,
  onRescan,
}: PptxFilesToolbarProps) {
  const showBreadcrumbs = Boolean(currentFolder) || immediateChildFoldersCount > 0 || selectedCount > 0;

  return (
    <>
      <Surface
        tone="canvas"
        border="bottom"
        padding="bar-sm"
        gap="xs"
        className="flex flex-wrap items-center justify-between shrink-0"
      >
        <SearchInput
          size="sm"
          containerClassName="flex-1 min-w-22"
          placeholder="Filtrar..."
          value={searchQuery}
          onChange={event => onSearchChange(event.target.value)}
        />

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={onCreateFolder}
            title="Nova Pasta"
            aria-label="Nova Pasta"
          >
            <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={onOpenLocalFolder}
            title="Abrir Pasta Local no Explorador do Computador"
            aria-label="Abrir Pasta Local"
          >
            <FolderOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={onRescan}
            title="Atualizar / Reescanear Pasta"
            aria-label="Atualizar Pasta"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>

          <FileInput
            ref={fileInputRef}
            accept=".pptx,.pdf"
            multiple
            onChange={event => {
              if (event.target.files?.length) {
                onUploadFiles(event.target.files);
                event.target.value = '';
              }
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            title="Importar arquivos .pptx ou .pdf"
            className="shrink-0"
          >
            <Upload className="h-3 w-3" strokeWidth={1.75} />
            <span>{isUploading ? 'Enviando...' : 'Importar'}</span>
          </Button>
        </div>
      </Surface>

      {showBreadcrumbs && (
        <MediaFolderBreadcrumbs
          currentFolder={currentFolder}
          onSelectFolder={onSelectFolder}
          selectedCount={selectedCount}
          dropTargetFolder={dropTargetFolder}
          onDropTargetChange={onDropTargetChange}
          onFolderDropMove={onFolderDropMove}
        />
      )}
    </>
  );
}
