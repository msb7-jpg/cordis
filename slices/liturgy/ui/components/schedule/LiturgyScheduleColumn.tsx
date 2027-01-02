/**
 * @module slices/liturgy/ui/components/LiturgyScheduleColumn
 * @description Coluna 1 (Esquerda) do operador com abas de acesso rápido (Roteiro | Letras | Imagens | Vídeos | Áudio | Arquivos), Drag & Drop universal e menu de contexto.
 */

import { Surface } from '@ui/components/ui/surface';
import { isInternalCordisDrag } from '@slices/media/ui/utils/media-grid-card-helpers';
import { LiturgyContextMenu } from './LiturgyContextMenu';
import { LiturgyNoteModal } from '../notes/LiturgyNoteModal';
import { QuickTextModal } from '../notes/QuickTextModal';
import { LiturgyColumnTabsBar } from './LiturgyColumnTabsBar';
import { LiturgyScheduleTabContent } from './LiturgyScheduleTabContent';
import { LiturgyTabProvider, type LiturgyTabContextValue } from '../../context/LiturgyTabContext';
import { useLiturgyController } from '../../hooks/useLiturgyController';
import { useLiturgyDeleteShortcut } from '../../hooks/useLiturgyDeleteShortcut';
import { useLeftColumnTabs } from '../../hooks/useLeftColumnTabs';
import type {
  LiturgyProjectionOptions,
  LiturgySongOptions,
  LiturgyBibleOptions,
} from '../../types/liturgy-column-types';

/**
 * Propriedades da coluna esquerda do operador (roteiro, letras, mídias e apresentações).
 */
interface LiturgyScheduleColumnProps {
  projection: LiturgyProjectionOptions;
  songs: LiturgySongOptions;
  bible: LiturgyBibleOptions;
}

/**
 * Coluna 1 interativa do roteiro do culto e navegador de mídias/arquivos com Drag & Drop universal.
 *
 * @param props - Propriedades da Coluna 1.
 * @returns Elemento JSX com abas Roteiro, Letras, Imagens, Vídeos, Áudio e Arquivos.
 */
export function LiturgyScheduleColumn(props: LiturgyScheduleColumnProps) {
  const { projection, songs, bible } = props;
  const { selectedSong } = songs;
  const { activeBible, onOpenBibleExplorer } = bible;
  const { onSelectItem, onProjectItem } = projection;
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
    if (!isInternalCordisDrag(event.dataTransfer) && event.dataTransfer.files?.length > 0) {
      event.preventDefault();
      void tabs.handleOsFilesDropOnRoteiro(event.dataTransfer.files);
    } else {
      controller.handleDrop(event);
    }
    tabs.selectTab('ROTEIRO');
  };

  const activeTab = tabs.activeTab.value;

  useLiturgyDeleteShortcut({
    enabled: activeTab === 'ROTEIRO',
    selectedItemId: projection.selectedLiturgyItemId,
    items: controller.liturgy?.items ?? [],
    onRemoveItem: controller.handleRemoveItem,
  });

  return (
    <Surface
      as="section"
      tone="canvas"
      border="right"
      padding="md"
      overflow="hidden"
      className="relative flex h-full min-h-0 flex-col select-none"
      onContextMenu={event => {
        if (activeTab === 'ROTEIRO') controller.handleOpenContextMenu(event, null);
      }}
    >
      <LiturgyColumnTabsBar
        activeTab={activeTab}
        isRoteiroDropHover={tabs.isRoteiroDropHover.value}
        onSelectTab={tabs.selectTab}
        onRoteiroDragOver={tabs.handleRoteiroTabDragOver}
        onRoteiroDragLeave={tabs.handleRoteiroTabDragLeave}
        onRoteiroDrop={handleRoteiroTabDrop}
      />

      <LiturgyTabProvider value={{ projection, songs, bible } satisfies LiturgyTabContextValue}>
        <LiturgyScheduleTabContent controller={controller} tabs={tabs} />
      </LiturgyTabProvider>

      {controller.contextMenu.isOpen && (
        <LiturgyContextMenu
          target={{
            posX: controller.contextMenu.posX,
            posY: controller.contextMenu.posY,
            targetItem: controller.contextMenu.item,
            hasSelectedSong: Boolean(selectedSong),
            hasSelectedBible: Boolean(activeBible),
          }}
          actions={{
            onClose: controller.handleCloseContextMenu,
            onProjectItem: item => (onProjectItem ? onProjectItem(item) : onSelectItem?.(item)),
            onOpenInBible: item => {
              onSelectItem?.(item);
              onOpenBibleExplorer?.();
            },
            onEditNote: controller.handleEditNote,
            onDuplicateItem: controller.handleDuplicateItem,
            onMoveItemUp: controller.handleMoveItemUp,
            onMoveItemDown: controller.handleMoveItemDown,
            onDeleteItem: controller.handleRemoveItem,
            onAddSelectedSong: handleAddSelectedSong,
            onAddSelectedBible: handleAddSelectedBible,
            onOpenBibleExplorer,
            onOpenQuickText: () => controller.setIsQuickTextOpen(true),
            onAddCountdown: controller.handleAddCountdown,
            onAddNote: controller.handleAddNote,
            onAddMediaTab: () => tabs.selectTab('IMAGENS'),
            onAddFileTab: () => tabs.selectTab('ARQUIVOS'),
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
