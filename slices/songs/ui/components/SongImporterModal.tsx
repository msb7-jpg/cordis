/**
 * @module slices/songs/ui/components/SongImporterModal
 * @description Editor Visual de Músicas (estilo MusicView.java) com preview 16:9 em tempo real, fundo associado, busca online sem API key e importação .zip.
 */

import { CheckCircle2, AlertCircle, FileArchive, Globe, Music, Upload } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { FileInput } from '@ui/components/ui/file-input';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import type { Song } from '../../contracts/song-contracts';
import { useSongImporterController, type SongImporterTab } from '../hooks/useSongImporterController';
import { SongEditorTab } from './SongEditorTab';
import { SongOnlineSearchTab } from './SongOnlineSearchTab';

/**
 * Propriedades do modal unificado de edição, busca online e importação de músicas.
 */
interface SongImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImported?: (savedSong?: Song) => void;
  songToEdit?: Song | null;
}

const IMPORTER_TABS: Array<{ id: SongImporterTab; label: string; icon?: typeof Globe }> = [
  { id: 'EDITOR', label: 'Editor / Nova Música' },
  { id: 'ONLINE', label: 'Buscar na Internet', icon: Globe },
  { id: 'BACKUP', label: 'Importar Backup (.zip)', icon: FileArchive },
];

function renderImporterTabBody(
  activeTab: SongImporterTab,
  controller: ReturnType<typeof useSongImporterController>,
  songToEdit?: Song | null,
) {
  if (activeTab === 'EDITOR') {
    return (
      <SongEditorTab
        data={{
          title: controller.title.value,
          artist: controller.artist.value,
          rawLyrics: controller.rawLyrics.value,
          selectedBgId: controller.selectedBgId.value,
          mediaItems: controller.mediaItems.value,
          liveSlides: controller.liveSlides.value,
          selectedMediaBg: controller.selectedMediaBg.value,
          isEditing: Boolean(songToEdit),
        }}
        actions={{
          onChangeTitle: value => {
            controller.title.value = value;
          },
          onChangeArtist: value => {
            controller.artist.value = value;
          },
          onChangeLyrics: value => {
            controller.rawLyrics.value = value;
          },
          onChangeSelectedBgId: value => {
            controller.selectedBgId.value = value;
          },
          onSave: () => void controller.handleSaveEditorSong(),
        }}
        isSaving={controller.isSaving.value}
      />
    );
  }

  if (activeTab === 'ONLINE') {
    return (
      <SongOnlineSearchTab
        query={controller.onlineQuery.value}
        results={controller.onlineResults.value}
        isSearching={controller.isSearchingOnline.value}
        isFetchingLyrics={controller.isFetchingLyrics.value}
        isSaving={controller.isSaving.value}
        previewSong={controller.previewOnlineSong.value}
        onChangeQuery={value => {
          controller.onlineQuery.value = value;
        }}
        onSearch={event => void controller.handleSearchOnline(event)}
        onSelectResult={musId => void controller.handleFetchOnlineSong(musId)}
        onLoadIntoEditor={controller.handleLoadOnlineIntoEditor}
        onSaveDirect={song => void controller.handleSaveOnlineDirect(song)}
      />
    );
  }

  return (
    <Surface
      tone="canvas-subtle"
      border="dashed"
      radius="xl"
      padding="lg"
      gap="md"
      className="flex flex-col items-start"
    >
      <span className="text-sm font-semibold text-foreground-soft">Importar Backup Completo do Holyrics (.zip)</span>
      <p className="text-muted-foreground">
        Selecione um arquivo de backup (.zip) exportado do Holyrics para importar todas as músicas automaticamente para
        o acervo.
      </p>
      <FileInput
        ref={controller.zipInputRef}
        accept=".zip"
        onChange={controller.handleZipFileSelect}
        disabled={controller.isSaving.value}
      />
      <Button
        variant="secondary"
        disabled={controller.isSaving.value}
        onClick={() => controller.zipInputRef.current?.click()}
      >
        <Upload className="h-3.5 w-3.5" />
        <span>{controller.isSaving.value ? 'Importando...' : 'Selecionar Backup (.zip)'}</span>
      </Button>
    </Surface>
  );
}

function renderStatusBanner(status: { type: 'success' | 'error'; text: string } | null) {
  if (!status) return null;
  const isError = status.type === 'error';
  return (
    <Surface
      tone={isError ? 'destructive' : 'positive'}
      border={isError ? 'destructive' : 'positive'}
      radius="lg"
      padding="bar-sm"
      gap="sm"
      className="mt-4 flex items-center"
    >
      {isError ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
      <span>{status.text}</span>
    </Surface>
  );
}

/**
 * Modal unificado de Edição Visual de Músicas, Busca Online e Importação de Backup.
 */
export function SongImporterModal({ isOpen, onClose, onImported, songToEdit }: SongImporterModalProps) {
  const controller = useSongImporterController(isOpen, songToEdit, onImported);

  const activeTab = controller.activeTab.value;
  const selectTab = (tab: SongImporterTab) => {
    controller.activeTab.value = tab;
    controller.status.value = null;
  };
  const modalTitle = songToEdit
    ? `Editar Música: ${controller.title.value || songToEdit.title}`
    : 'Acervo & Editor de Músicas';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" testId="song-importer-modal">
      <ModalHeader
        icon={<Music className="h-4 w-4" strokeWidth={1.75} />}
        title={modalTitle}
        onClose={onClose}
        actions={
          songToEdit ? undefined : (
            <SegmentedControl tone="recessed">
              {IMPORTER_TABS.map(tab => {
                const Icon = tab.icon;
                return (
                  <SegmentedControlItem key={tab.id} active={activeTab === tab.id} onClick={() => selectTab(tab.id)}>
                    {Icon && <Icon className="h-3.5 w-3.5" />}
                    <span>{tab.label}</span>
                  </SegmentedControlItem>
                );
              })}
            </SegmentedControl>
          )
        }
      />

      <ModalBody padding="lg">
        <div className="text-xs">
          {renderImporterTabBody(activeTab, controller, songToEdit)}
          {renderStatusBanner(controller.status.value)}
        </div>
      </ModalBody>
    </Modal>
  );
}
