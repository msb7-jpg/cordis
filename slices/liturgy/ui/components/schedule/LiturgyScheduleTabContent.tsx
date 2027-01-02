/**
 * @module slices/liturgy/ui/components/LiturgyScheduleTabContent
 * @description Renderização do conteúdo ativo das abas da coluna esquerda (Roteiro, Letras, Mídias e Arquivos).
 */

import { PptxFilesPanel } from '@slices/pptx/ui/components/files/PptxFilesPanel';
import { MediaGridPanel } from '@slices/media/ui/components/grid/MediaGridPanel';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { LiturgyRoteiroTab } from './LiturgyRoteiroTab';
import { LiturgyLettersTab } from './LiturgyLettersTab';
import { useLiturgyTabContext } from '../../context/LiturgyTabContext';
import type { useLiturgyController } from '../../hooks/useLiturgyController';
import type { useLeftColumnTabs, LeftColumnTab } from '../../hooks/useLeftColumnTabs';
import { resolveLiveLiturgyItemId } from '../../utils/liturgy-live-matcher';

interface LiturgyScheduleTabContentProps {
  controller: ReturnType<typeof useLiturgyController>;
  tabs: ReturnType<typeof useLeftColumnTabs>;
}

const MEDIA_TAB_FILTER: Partial<Record<LeftColumnTab, 'IMAGE' | 'VIDEO' | 'AUDIO'>> = {
  IMAGENS: 'IMAGE',
  VIDEOS: 'VIDEO',
  AUDIO: 'AUDIO',
};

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
    onProjectPptxDeck,
  } = projection;
  const activeTab = tabs.activeTab.value;
  const direction = tabs.slideDirection.value;
  const mediaFilter = MEDIA_TAB_FILTER[activeTab];

  if (activeTab === 'ROTEIRO') {
    const items = controller.liturgy?.items || [];
    const liveLiturgyItemId = resolveLiveLiturgyItemId(state, items);
    return (
      <PresencePanel
        contentKey="ROTEIRO"
        direction={direction}
        distance={12}
        speed="fast"
        mode="enter-only"
        className="flex flex-1 min-h-0 flex-col overflow-hidden"
      >
        <LiturgyRoteiroTab
          items={items}
          isLoading={controller.isLoading}
          draggedIndex={controller.draggedIndex}
          dropTargetIndex={controller.dropTargetIndex}
          selectedLiturgyItemId={selectedLiturgyItemId}
          isItemLive={item => item.id === liveLiturgyItemId}
          onSelectItem={onSelectItem}
          onProjectItem={onProjectItem}
          onOpenContextMenu={controller.handleOpenContextMenu}
          drag={{
            onDragStart: controller.handleDragStart,
            onDragOver: controller.handleDragOver,
            onDragEnd: controller.handleDragEnd,
            onDrop: controller.handleDrop,
            onOsFilesDrop: tabs.handleOsFilesDropOnRoteiro,
            onReorderItems: controller.handleReorderItems,
          }}
        />
      </PresencePanel>
    );
  }

  if (activeTab === 'LETRAS') {
    return (
      <LiturgyLettersTab liveSongId={state.mode === 'SONG' ? state.activeItemId : null} contentDirection={direction} />
    );
  }

  if (mediaFilter) {
    return (
      <MediaGridPanel
        filterType={mediaFilter}
        contentDirection={direction}
        activeBackground={state.background}
        onProjectMedia={onProjectMedia}
        onSelectBackground={background => onSelectBackground?.(background)}
      />
    );
  }

  if (activeTab === 'ARQUIVOS') {
    return (
      <PptxFilesPanel
        contentDirection={direction}
        onSelectDeck={onSelectPptxDeck}
        onProjectDeck={onProjectPptxDeck}
        onAddToLiturgy={deck => {
          controller.handleAddCustomItem({
            id: `item-pptx-${Date.now()}`,
            type: 'PPTX',
            title: deck.title,
            fileSrc: deck.id,
            slidesCount: deck.slides.length,
          });
          tabs.selectTab('ROTEIRO');
        }}
      />
    );
  }

  return null;
}

/**
 * Renderiza o painel correspondente à aba ativa da coluna esquerda mantendo a barra de filtros estável.
 */
export function LiturgyScheduleTabContent(props: LiturgyScheduleTabContentProps) {
  const { projection } = useLiturgyTabContext();
  return <>{renderTabBody(props, projection)}</>;
}
