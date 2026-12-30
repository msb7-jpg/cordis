/**
 * @module slices/songs/ui/components/SongImporterModal
 * @description Editor Visual de Músicas com preview 16:9 em tempo real, seletor de fundo in-place, busca online e backup .zip.
 */

import { useSignal } from '@preact/signals-react';
import { ArrowLeft, FileArchive, Globe, Image, Music, Save } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import type { Song } from '../../contracts/song-contracts';
import { useSongImporterController, type SongImporterTab } from '../hooks/useSongImporterController';
import { SongBackgroundPickerView } from './SongBackgroundPickerView';
import { SongBackupImportTab } from './SongBackupImportTab';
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
  defaultThemeBgId?: string | null;
}

const IMPORTER_TABS: Array<{ id: SongImporterTab; label: string; icon?: typeof Globe }> = [
  { id: 'EDITOR', label: 'Editor / Nova Música' },
  { id: 'ONLINE', label: 'Buscar na Internet', icon: Globe },
  { id: 'BACKUP', label: 'Importar Backup (.zip)', icon: FileArchive },
];

function renderImporterTabBody(
  activeTab: SongImporterTab,
  controller: ReturnType<typeof useSongImporterController>,
  onOpenBgPicker: () => void,
  songToEdit?: Song | null,
  defaultThemeBgId?: string | null,
) {
  if (activeTab === 'EDITOR') {
    return (
      <SongEditorTab
        data={{
          title: controller.title.value,
          artist: controller.artist.value,
          rawLyrics: controller.rawLyrics.value,
          selectedBgId: controller.selectedBgId.value,
          defaultThemeBgId,
          mediaItems: controller.mediaItems.value,
          liveSlides: controller.liveSlides.value,
          selectedMediaBg: controller.selectedMediaBg.value,
          isEditing: Boolean(songToEdit),
        }}
        actions={{
          onChangeTitle: value => (controller.title.value = value),
          onChangeArtist: value => (controller.artist.value = value),
          onChangeLyrics: value => (controller.rawLyrics.value = value),
          onChangeSelectedBgId: value => (controller.selectedBgId.value = value),
          onSave: () => void controller.handleSaveEditorSong(),
        }}
        isSaving={controller.isSaving.value}
        onOpenBgPicker={onOpenBgPicker}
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
        onChangeQuery={value => (controller.onlineQuery.value = value)}
        onSearch={event => void controller.handleSearchOnline(event)}
        onSelectResult={musId => void controller.handleFetchOnlineSong(musId)}
        onLoadIntoEditor={controller.handleLoadOnlineIntoEditor}
        onSaveDirect={song => void controller.handleSaveOnlineDirect(song)}
      />
    );
  }
  return (
    <SongBackupImportTab
      zipInputRef={controller.zipInputRef}
      isSaving={controller.isSaving.value}
      onSelectFile={controller.handleZipFileSelect}
    />
  );
}

/**
 * Modal unificado de Edição Visual de Músicas, Busca Online, Backup e seleção de fundo in-place.
 */
export function SongImporterModal({
  isOpen,
  onClose,
  onImported,
  songToEdit,
  defaultThemeBgId,
}: SongImporterModalProps) {
  const controller = useSongImporterController(isOpen, songToEdit, onImported);
  const isPickingBg = useSignal(false);
  const draftBgId = useSignal('');

  const activeTab = controller.activeTab.value;
  const openBgPicker = () => {
    draftBgId.value = controller.selectedBgId.value;
    isPickingBg.value = true;
  };
  const closeBgPicker = () => {
    isPickingBg.value = false;
  };
  const confirmBgSelection = (bgId: string) => {
    controller.selectedBgId.value = bgId;
    isPickingBg.value = false;
  };
  const modalTitle = isPickingBg.value
    ? 'Escolher Fundo da Música'
    : songToEdit
      ? `Editar Música: ${controller.title.value || songToEdit.title}`
      : 'Acervo & Editor de Músicas';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-xl" testId="song-importer-modal">
      <ModalHeader
        icon={isPickingBg.value ? <Image className="h-4 w-4" /> : <Music className="h-4 w-4" />}
        title={modalTitle}
        onClose={onClose}
        actions={
          isPickingBg.value ? (
            <Button variant="ghost" size="xs" onClick={closeBgPicker}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar</span>
            </Button>
          ) : songToEdit ? undefined : (
            <SegmentedControl size="sm" tone="recessed">
              {IMPORTER_TABS.map(tab => {
                const Icon = tab.icon;
                return (
                  <SegmentedControlItem
                    key={tab.id}
                    size="sm"
                    active={activeTab === tab.id}
                    onClick={() => (controller.activeTab.value = tab.id)}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5" />}
                    <span>{tab.label}</span>
                  </SegmentedControlItem>
                );
              })}
            </SegmentedControl>
          )
        }
      />

      <ModalBody padding="none" scrollable={false} className="flex flex-col">
        <PresencePanel
          contentKey={isPickingBg.value ? 'BG_PICKER' : activeTab}
          direction="up"
          speed="fast"
          mode="enter-only"
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex min-h-0 flex-1 flex-col text-xs">
            {isPickingBg.value ? (
              <SongBackgroundPickerView
                mediaItems={controller.mediaItems.value}
                draftBgId={draftBgId.value}
                defaultThemeBgId={defaultThemeBgId}
                previewLines={controller.liveSlides.value[0]}
                onChangeDraftBgId={mediaId => (draftBgId.value = mediaId)}
                onConfirmBgId={confirmBgSelection}
              />
            ) : (
              renderImporterTabBody(activeTab, controller, openBgPicker, songToEdit, defaultThemeBgId)
            )}
          </div>
        </PresencePanel>
      </ModalBody>

      {isPickingBg.value ? (
        <ModalFooter>
          <Button variant="ghost" size="sm" onClick={closeBgPicker}>
            Voltar
          </Button>
          <Button size="sm" onClick={() => confirmBgSelection(draftBgId.value)}>
            Aplicar Fundo
          </Button>
        </ModalFooter>
      ) : (
        activeTab === 'EDITOR' && (
          <ModalFooter>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Fechar
            </Button>
            <StatefulButton
              size="sm"
              status={controller.isSaving.value ? 'pending' : 'idle'}
              pendingLabel="Salvando..."
              disabled={!controller.title.value.trim() || controller.liveSlides.value.length === 0}
              onClick={() => void controller.handleSaveEditorSong()}
            >
              <Save className="h-3.5 w-3.5" />
              <span>{songToEdit ? 'Salvar Alterações' : 'Salvar Música no Acervo'}</span>
            </StatefulButton>
          </ModalFooter>
        )
      )}
    </Modal>
  );
}
