/**
 * @module slices/liturgy/ui/components/LiturgyScheduleColumn
 * @description Coluna 1 (Esquerda) do operador com abas de acesso rápido (Roteiro | Letras | Imagens | Vídeos | Áudio | Arquivos), Drag & Drop universal e menu de contexto.
 */

import type { ScreenState, BackgroundLayer } from '@cordis/core';
import { Surface } from '@ui/components/ui/surface';
import type { Song, SongSearchResult } from '@slices/songs/contracts/song-contracts';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { LiturgyContextMenu } from './LiturgyContextMenu';
import { LiturgyNoteModal } from './LiturgyNoteModal';
import { QuickTextModal } from './QuickTextModal';
import { LiturgyColumnTabsBar } from './LiturgyColumnTabsBar';
import { LiturgyScheduleTabContent } from './LiturgyScheduleTabContent';
import { useLiturgyController } from '../hooks/useLiturgyController';
import { useLeftColumnTabs } from '../hooks/useLeftColumnTabs';

/**
 * Propriedades da coluna esquerda do operador (roteiro, letras, mídias e apresentações).
 */
interface LiturgyScheduleColumnProps {
  state: ScreenState;
  selectedSong?: Song | null;
  activeBible?: BibleLookupResponse | null;
  selectedLiturgyItemId?: string | null;
  onSelectItem?: (item: LiturgyItem) => void;
  onProjectItem?: (item: LiturgyItem) => void;
  onProjectMedia?: (item: MediaItem) => void;
  onSelectBackground?: (background: BackgroundLayer) => void;
  onSelectPptxDeck?: (deck: PptxPresentation) => void;
  songs?: SongSearchResult[];
  songQuery?: string;
  onChangeSongQuery?: (query: string) => void;
  isLoadingSongs?: boolean;
  selectedSongId?: string | null;
  bibleLookupResult?: BibleLookupResponse | null;
  onSelectSong?: (songId: string) => void;
  onProjectSong?: (songId: string) => void;
  onSelectBible?: (lookup: BibleLookupResponse) => void;
  onOpenBibleExplorer?: () => void;
  onOpenSongImporter?: () => void;
  onOpenSongHistory?: () => void;
}

/**
 * Coluna 1 interativa do roteiro do culto e navegador de mídias/arquivos com Drag & Drop universal.
 *
 * @param props - Propriedades da Coluna 1.
 * @returns Elemento JSX com abas Roteiro, Letras, Imagens, Vídeos, Áudio e Arquivos.
 */
export function LiturgyScheduleColumn(props: LiturgyScheduleColumnProps) {
  const { selectedSong, activeBible, onSelectItem, onProjectItem } = props;
  const controller = useLiturgyController();
  const tabs = useLeftColumnTabs(controller.handleAddCustomItem);

  const handleAddSelectedSong = () => {
    if (!selectedSong) return;
    controller.handleAddCustomItem({
      id: `item-song-${Date.now()}`,
      type: 'SONG',
      title: selectedSong.title,
      songId: selectedSong.id,
      artist: selectedSong.artist,
    });
  };

  const handleAddSelectedBible = () => {
    if (!activeBible) return;
    controller.handleAddCustomItem({
      id: `item-bible-${Date.now()}`,
      type: 'BIBLE',
      title: `Leitura: ${activeBible.reference}`,
      reference: activeBible.reference,
      version: activeBible.version,
    });
  };

  const handleRoteiroTabDrop = (event: React.DragEvent) => {
    tabs.isRoteiroDropHover.value = false;
    tabs.clearHoverTimer();
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      event.preventDefault();
      void tabs.handleOsFilesDropOnRoteiro(event.dataTransfer.files);
    } else {
      controller.handleDrop(event);
    }
    tabs.activeTab.value = 'ROTEIRO';
  };

  const activeTab = tabs.activeTab.value;

  return (
    <Surface
      as="section"
      tone="canvas"
      border="right"
      padding="md"
      overflow="hidden"
      className="relative flex flex-col select-none"
      onContextMenu={event => {
        if (activeTab === 'ROTEIRO') controller.handleOpenContextMenu(event, null);
      }}
    >
      <LiturgyColumnTabsBar
        activeTab={activeTab}
        isRoteiroDropHover={tabs.isRoteiroDropHover.value}
        onSelectTab={nextTab => {
          tabs.activeTab.value = nextTab;
        }}
        onRoteiroDragOver={tabs.handleRoteiroTabDragOver}
        onRoteiroDragLeave={tabs.handleRoteiroTabDragLeave}
        onRoteiroDrop={handleRoteiroTabDrop}
      />

      <LiturgyScheduleTabContent {...props} controller={controller} tabs={tabs} />

      {controller.contextMenu.isOpen && (
        <LiturgyContextMenu
          posX={controller.contextMenu.posX}
          posY={controller.contextMenu.posY}
          targetItem={controller.contextMenu.item}
          hasSelectedSong={Boolean(selectedSong)}
          hasSelectedBible={Boolean(activeBible)}
          onClose={controller.handleCloseContextMenu}
          onProjectItem={item => (onProjectItem ? onProjectItem(item) : onSelectItem?.(item))}
          onEditNote={controller.handleEditNote}
          onDuplicateItem={controller.handleDuplicateItem}
          onMoveItemUp={controller.handleMoveItemUp}
          onMoveItemDown={controller.handleMoveItemDown}
          onDeleteItem={controller.handleRemoveItem}
          onAddSelectedSong={handleAddSelectedSong}
          onAddSelectedBible={handleAddSelectedBible}
          onOpenBibleExplorer={props.onOpenBibleExplorer}
          onOpenQuickText={() => controller.setIsQuickTextOpen(true)}
          onAddCountdown={controller.handleAddCountdown}
          onAddNote={controller.handleAddNote}
          onAddMediaTab={() => {
            tabs.activeTab.value = 'IMAGENS';
          }}
          onAddFileTab={() => {
            tabs.activeTab.value = 'ARQUIVOS';
          }}
        />
      )}

      <QuickTextModal isOpen={controller.isQuickTextOpen} onClose={() => controller.setIsQuickTextOpen(false)} />
      <LiturgyNoteModal
        isOpen={controller.isNoteModalOpen}
        noteToEdit={controller.editingNoteItem}
        onClose={controller.closeNoteModal}
        onSave={noteItem => {
          controller.handleSaveNoteItem(noteItem);
          onSelectItem?.(noteItem);
        }}
      />
    </Surface>
  );
}
