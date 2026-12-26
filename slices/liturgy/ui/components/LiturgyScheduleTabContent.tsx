/**
 * @module slices/liturgy/ui/components/LiturgyScheduleTabContent
 * @description Renderização do conteúdo ativo das abas da coluna esquerda (Roteiro, Letras, Mídias e Arquivos).
 */

import type { ScreenState } from '@cordis/core';
import { PptxFilesPanel } from '@slices/pptx/ui/components/PptxFilesPanel';
import { MediaGridPanel } from '@slices/media/ui/components/MediaGridPanel';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { LiturgyRoteiroTab } from './LiturgyRoteiroTab';
import { LiturgyLettersTab } from './LiturgyLettersTab';
import { useLiturgyTabContext } from '../context/LiturgyTabContext';
import type { useLiturgyController } from '../hooks/useLiturgyController';
import type { useLeftColumnTabs, LeftColumnTab } from '../hooks/useLeftColumnTabs';

interface LiturgyScheduleTabContentProps {
  controller: ReturnType<typeof useLiturgyController>;
  tabs: ReturnType<typeof useLeftColumnTabs>;
}

const MEDIA_TAB_FILTER: Partial<Record<LeftColumnTab, 'IMAGE' | 'VIDEO' | 'AUDIO'>> = {
  IMAGENS: 'IMAGE',
  VIDEOS: 'VIDEO',
  AUDIO: 'AUDIO',
};

function isLiturgyItemLive(state: ScreenState, item: LiturgyItem): boolean {
  if (state.activeItemId === item.id) return true;
  if (item.type === 'SONG' && state.mode === 'SONG' && state.activeItemId === item.songId) return true;
  return item.type === 'BIBLE' && state.mode === 'BIBLE' && state.activeItemId === `bible_${item.reference}`;
}

function renderTabBody(
  props: LiturgyScheduleTabContentProps,
  projection: ReturnType<typeof useLiturgyTabContext>['projection'],
) {
  const { controller, tabs } = props;
  const {
    state,
    selectedLiturgyItemId,
    onSelectItem,
    onProjectItem,
    onProjectMedia,
    onSelectBackground,
    onSelectPptxDeck,
  } = projection;
  const activeTab = tabs.activeTab.value;
  const mediaFilter = MEDIA_TAB_FILTER[activeTab];

  if (activeTab === 'ROTEIRO') {
    return (
      <LiturgyRoteiroTab
        items={controller.liturgy?.items || []}
        isLoading={controller.isLoading}
        draggedIndex={controller.draggedIndex}
        dropTargetIndex={controller.dropTargetIndex}
        selectedLiturgyItemId={selectedLiturgyItemId}
        isItemLive={item => isLiturgyItemLive(state, item)}
        onSelectItem={onSelectItem}
        onProjectItem={onProjectItem}
        onOpenContextMenu={controller.handleOpenContextMenu}
        drag={{
          onDragStart: controller.handleDragStart,
          onDragOver: controller.handleDragOver,
          onDragEnd: controller.handleDragEnd,
          onDrop: controller.handleDrop,
          onOsFilesDrop: tabs.handleOsFilesDropOnRoteiro,
        }}
      />
    );
  }

  if (activeTab === 'LETRAS') {
    return <LiturgyLettersTab liveSongId={state.mode === 'SONG' ? state.activeItemId : null} />;
  }

  if (mediaFilter) {
    return (
      <MediaGridPanel
        key={mediaFilter}
        filterType={mediaFilter}
        activeBackground={state.background}
        onProjectMedia={onProjectMedia}
        onSelectBackground={background => onSelectBackground?.(background)}
      />
    );
  }

  if (activeTab === 'ARQUIVOS') {
    return (
      <PptxFilesPanel
        onSelectDeck={onSelectPptxDeck}
        onAddToLiturgy={deck => {
          controller.handleAddCustomItem({
            id: `item-pptx-${Date.now()}`,
            type: 'PPTX',
            title: deck.title,
            fileSrc: deck.id,
            slidesCount: deck.slides.length,
          });
          tabs.activeTab.value = 'ROTEIRO';
        }}
      />
    );
  }

  return null;
}

/**
 * Renderiza o painel correspondente à aba ativa da coluna esquerda com transição suave.
 */
export function LiturgyScheduleTabContent(props: LiturgyScheduleTabContentProps) {
  const { projection } = useLiturgyTabContext();
  const activeTab = props.tabs.activeTab.value;

  return (
    <PresencePanel
      contentKey={activeTab}
      direction="up"
      speed="fast"
      mode="enter-only"
      className="flex flex-1 min-h-0 flex-col overflow-hidden"
    >
      {renderTabBody(props, projection)}
    </PresencePanel>
  );
}
