/**
 * @module slices/pptx/ui/components/PptxFilesToolbar
 * @description Barra de ferramentas e breadcrumb de pastas para o painel de apresentações PPTX/PDF.
 */

import { FolderPlus, FolderOpen, Upload } from '@ui/components/ui/icons';
import { RefreshButton } from '@ui/components/ui/refresh-button';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { FileInput } from '@ui/components/ui/file-input';
import { SearchInput } from '@ui/components/ui/input';
import { Surface } from '@ui/components/ui/surface';
import { LibrarySelectionBar } from '@slices/media/ui/components/grid/LibrarySelectionBar';
import { MediaFolderBreadcrumbs } from '@slices/media/ui/components/grid/MediaFolderBreadcrumbs';
import type { PptxFilesToolbarActions, PptxFilesToolbarState } from '../../types/pptx-files-types';
import { PptxBatchRerenderMenu } from './PptxBatchRerenderMenu';

/** Propriedades da barra de ferramentas do painel de arquivos PPTX/PDF. */
interface PptxFilesToolbarProps {
  state: PptxFilesToolbarState;
  actions: PptxFilesToolbarActions;
}

/**
 * Renderiza barra de busca, ações de pasta/importação e navegação breadcrumb de apresentações.
 */
export function PptxFilesToolbar({ state, actions }: PptxFilesToolbarProps) {
  const { searchQuery, currentFolder, isUploading, dropTargetFolder, fileInputRef } = state;
  const {
    onSearchChange,
    onSelectFolder,
    onDropTargetChange,
    onFolderDropMove,
    onUploadFiles,
    onCreateFolder,
    onOpenLocalFolder,
    onRescan,
  } = actions;

  const showBreadcrumbs = Boolean(currentFolder);

  return (
    <>
      <div className="@container shrink-0">
        <Surface tone="canvas" border="bottom" padding="bar-sm" gap="xs" className="flex items-center justify-between">
          <SearchInput
            size="sm"
            containerClassName="flex-1 min-w-14"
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
            <RefreshButton
              variant="secondary"
              size="icon-sm"
              onClick={onRescan}
              title="Atualizar / Reescanear Pasta"
              aria-label="Atualizar Pasta"
            />
            <PptxBatchRerenderMenu />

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
            <StatefulButton
              variant="secondary"
              size="sm"
              status={isUploading ? 'pending' : 'idle'}
              pendingLabel={<span className="hidden @[340px]:inline">Enviando...</span>}
              onClick={() => fileInputRef.current?.click()}
              aria-label={isUploading ? 'Enviando...' : 'Importar'}
              title="Importar arquivos .pptx ou .pdf"
              className="shrink-0"
            >
              <Upload className="h-3 w-3" strokeWidth={1.75} />
              <span className="hidden @[340px]:inline">Importar</span>
            </StatefulButton>
          </div>
        </Surface>
      </div>

      {showBreadcrumbs && (
        <MediaFolderBreadcrumbs
          currentFolder={currentFolder}
          rootLabel="Arquivos"
          onSelectFolder={onSelectFolder}
          dropTargetFolder={dropTargetFolder}
          onDropTargetChange={onDropTargetChange}
          onFolderDropMove={onFolderDropMove}
        />
      )}

      <LibrarySelectionBar selectedCount={state.selectedCount} onClearSelection={actions.onClearSelection} />
    </>
  );
}
