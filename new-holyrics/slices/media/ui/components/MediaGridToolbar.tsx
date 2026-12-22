/**
 * @module slices/media/ui/components/MediaGridToolbar
 * @description Barra de filtros, busca, ações de pasta/upload e breadcrumb da grade de mídias.
 */

import type { RefObject } from 'react';
import { Film, Image as ImageIcon, Upload, FolderPlus, FolderOpen, RefreshCw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { FileInput } from '@ui/components/ui/file-input';
import { SearchInput } from '@ui/components/ui/input';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import { RECOMMENDED_VIDEO_FORMAT_HINT } from '../../contracts/media-contracts';
import { resolveMediaAcceptTypes, type MediaGridFilterType } from '../hooks/media-grid-helpers';
import { MediaFolderBreadcrumbs } from './MediaFolderBreadcrumbs';

/** Propriedades da barra de ferramentas da grade de mídias. */
interface MediaGridToolbarProps {
  filterType: MediaGridFilterType;
  selectedType: MediaGridFilterType;
  onSelectType: (nextType: MediaGridFilterType) => void;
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

function MediaTypeFilterTabs({
  selectedType,
  onSelectType,
}: {
  selectedType: MediaGridFilterType;
  onSelectType: (nextType: MediaGridFilterType) => void;
}) {
  const isAll = selectedType === 'VISUAL' || selectedType === 'ALL';
  return (
    <SegmentedControl>
      <SegmentedControlItem active={isAll} onClick={() => onSelectType('VISUAL')}>
        Todos
      </SegmentedControlItem>
      <SegmentedControlItem active={selectedType === 'VIDEO'} onClick={() => onSelectType('VIDEO')}>
        <Film className="h-3 w-3" strokeWidth={1.75} />
        <span>Vídeos</span>
      </SegmentedControlItem>
      <SegmentedControlItem active={selectedType === 'IMAGE'} onClick={() => onSelectType('IMAGE')}>
        <ImageIcon className="h-3 w-3" strokeWidth={1.75} />
        <span>Imagens</span>
      </SegmentedControlItem>
    </SegmentedControl>
  );
}

/**
 * Renderiza filtros de categoria, campo de busca, ações de diretório e breadcrumbs da grade de mídias.
 */
export function MediaGridToolbar({
  filterType,
  selectedType,
  onSelectType,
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
}: MediaGridToolbarProps) {
  const showTypeTabs = filterType === 'ALL' || filterType === 'VISUAL';
  const showBreadcrumbs = Boolean(currentFolder) || immediateChildFoldersCount > 0 || selectedCount > 0;
  const uploadTitle =
    selectedType === 'VIDEO' ? `Importar vídeos (${RECOMMENDED_VIDEO_FORMAT_HINT})` : 'Importar arquivos do computador';

  return (
    <>
      <Surface
        tone="canvas"
        border="bottom"
        padding="bar-sm"
        gap="xs"
        className="flex flex-wrap items-center justify-between shrink-0"
      >
        {showTypeTabs && <MediaTypeFilterTabs selectedType={selectedType} onSelectType={onSelectType} />}

        <SearchInput
          size="xs"
          containerClassName="flex-1 min-w-22"
          placeholder="Filtrar..."
          value={searchQuery}
          onChange={event => onSearchChange(event.target.value)}
        />

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="secondary"
            size="icon-xs"
            onClick={onCreateFolder}
            title="Nova Pasta"
            aria-label="Nova Pasta"
          >
            <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
          <Button
            variant="secondary"
            size="icon-xs"
            onClick={onOpenLocalFolder}
            title="Abrir Pasta Local no Explorador do Computador"
            aria-label="Abrir Pasta Local"
          >
            <FolderOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
          <Button
            variant="secondary"
            size="icon-xs"
            onClick={onRescan}
            title="Atualizar / Reescanear Pasta"
            aria-label="Atualizar Pasta"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>

          <FileInput
            ref={fileInputRef}
            multiple
            accept={resolveMediaAcceptTypes(selectedType)}
            onChange={event => {
              if (event.target.files?.length) {
                onUploadFiles(event.target.files);
                event.target.value = '';
              }
            }}
          />
          <Button
            variant="secondary"
            size="xs"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            title={uploadTitle}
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
