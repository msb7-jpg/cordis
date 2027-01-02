/**
 * @module slices/media/ui/components/MediaGridToolbar
 * @description Barra de filtros, busca, ações de pasta/upload e breadcrumb da grade de mídias.
 */

import { Film, Image as ImageIcon, Upload, FolderPlus, FolderOpen } from '@ui/components/ui/icons';
import { RefreshButton } from '@ui/components/ui/refresh-button';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { FileInput } from '@ui/components/ui/file-input';
import { SearchInput } from '@ui/components/ui/input';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import { RECOMMENDED_VIDEO_FORMAT_HINT } from '../../../contracts/media-contracts';
import { resolveMediaAcceptTypes, type MediaGridFilterType } from '../../utils/media-grid-helpers';
import type { MediaGridToolbarState, MediaGridToolbarActions } from '../../types/media-grid-types';
import { LibrarySelectionBar } from './LibrarySelectionBar';
import { MediaFolderBreadcrumbs } from './MediaFolderBreadcrumbs';

/** Propriedades da barra de ferramentas da grade de mídias. */
interface MediaGridToolbarProps {
  state: MediaGridToolbarState;
  actions: MediaGridToolbarActions;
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

function resolveRootLabel(filterType?: MediaGridFilterType): string {
  if (filterType === 'IMAGE') return 'Imagens';
  if (filterType === 'VIDEO') return 'Vídeos';
  if (filterType === 'AUDIO') return 'Áudios';
  return 'Mídias';
}

/**
 * Renderiza filtros de categoria, campo de busca, ações de diretório e breadcrumbs da grade de mídias.
 */
export function MediaGridToolbar({ state, actions }: MediaGridToolbarProps) {
  const { filterType, selectedType, searchQuery, currentFolder, isUploading, dropTargetFolder, fileInputRef } = state;
  const showTypeTabs = filterType === 'ALL' || filterType === 'VISUAL';
  const showBreadcrumbs = Boolean(currentFolder);
  const uploadTitle =
    selectedType === 'VIDEO' ? `Importar vídeos (${RECOMMENDED_VIDEO_FORMAT_HINT})` : 'Importar arquivos do computador';

  return (
    <>
      <div className="@container shrink-0">
        <Surface tone="canvas" border="bottom" padding="bar-sm" gap="xs" className="flex items-center justify-between">
          {showTypeTabs && <MediaTypeFilterTabs selectedType={selectedType} onSelectType={actions.onSelectType} />}

          <SearchInput
            size="sm"
            containerClassName="flex-1 min-w-14"
            placeholder="Filtrar..."
            value={searchQuery}
            onChange={event => actions.onSearchChange(event.target.value)}
          />

          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={actions.onCreateFolder}
              title="Nova Pasta"
              aria-label="Nova Pasta"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={actions.onOpenLocalFolder}
              title="Abrir Pasta Local no Explorador do Computador"
              aria-label="Abrir Pasta Local"
            >
              <FolderOpen className="h-3.5 w-3.5" />
            </Button>
            <RefreshButton
              variant="secondary"
              size="icon-sm"
              onClick={actions.onRescan}
              title="Atualizar / Reescanear Pasta"
              aria-label="Atualizar Pasta"
            />

            <FileInput
              ref={fileInputRef}
              multiple
              accept={resolveMediaAcceptTypes(selectedType)}
              onChange={event => {
                if (event.target.files?.length) {
                  actions.onUploadFiles(event.target.files);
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
              title={uploadTitle}
              className="shrink-0"
            >
              <Upload className="h-3 w-3" />
              <span className="hidden @[340px]:inline">Importar</span>
            </StatefulButton>
          </div>
        </Surface>
      </div>

      {showBreadcrumbs && (
        <MediaFolderBreadcrumbs
          currentFolder={currentFolder}
          rootLabel={resolveRootLabel(filterType)}
          onSelectFolder={actions.onSelectFolder}
          dropTargetFolder={dropTargetFolder}
          onDropTargetChange={actions.onDropTargetChange}
          onFolderDropMove={actions.onFolderDropMove}
        />
      )}

      <LibrarySelectionBar selectedCount={state.selectedCount} onClearSelection={actions.onClearSelection} />
    </>
  );
}
