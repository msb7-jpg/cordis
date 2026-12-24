/**
 * @module slices/liturgy/ui/components/LiturgyScheduleTabContent
 * @description Renderização do conteúdo ativo das abas da coluna esquerda (Roteiro, Letras, Mídias e Arquivos).
 */

import type { ScreenState } from '@cordis/core';
import { PptxFilesPanel } from '@slices/pptx/ui/components/PptxFilesPanel';
import { MediaGridPanel } from '@slices/media/ui/components/MediaGridPanel';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { LiturgyRoteiroTab } from './LiturgyRoteiroTab';
import { LiturgyLettersTab } from './LiturgyLettersTab';
import type { useLiturgyController } from '../hooks/useLiturgyController';
import type { useLeftColumnTabs, LeftColumnTab } from '../hooks/useLeftColumnTabs';
import type { LiturgyProjectionOptions, LiturgySongOptions } from '../types/liturgy-column-types';

interface LiturgyScheduleTabContentProps {
  projection: LiturgyProjectionOptions;
  songs: LiturgySongOptions;
  controller: ReturnType<typeof useLiturgyController>;
  tabs: ReturnType<typeof useLeftColumnTabs>;
  onAddSelectedSong?: () => void;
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

function renderLettersTab(props: LiturgyScheduleTabContentProps) {
  const { projection, songs, controller } = props;
  return (
    <LiturgyLettersTab
      songs={songs}
      liveSongId={projection.state.mode === 'SONG' ? projection.state.activeItemId : null}
      onAddSongToLiturgy={song =>
        controller.handleAddCustomItem({
          id: `item-song-${Date.now()}`,
          type: 'SONG',
          title: song.title,
          songId: song.id,
          artist: song.artist,
        })
      }
    />
  );
}

/**
 * Renderiza o painel correspondente à aba ativa da coluna esquerda.
 */
export function LiturgyScheduleTabContent(props: LiturgyScheduleTabContentProps) {
  const { projection, controller, tabs } = props;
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
        selectedLiturgyItemId={selectedLiturgyItemId}
        isItemLive={item => isLiturgyItemLive(state, item)}
        onSelectItem={onSelectItem}
        onProjectItem={onProjectItem}
        onOpenContextMenu={controller.handleOpenContextMenu}
        onDragStart={controller.handleDragStart}
        onDragOver={controller.handleDragOver}
        onDrop={controller.handleDrop}
        onOsFilesDrop={tabs.handleOsFilesDropOnRoteiro}
      />
    );
  }

  if (activeTab === 'LETRAS') {
    return renderLettersTab(props);
  }

  if (mediaFilter) {
    return (
      <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
        <MediaGridPanel
          filterType={mediaFilter}
          activeBackground={state.background}
          onProjectMedia={onProjectMedia}
          onSelectBackground={background => onSelectBackground?.(background)}
        />
      </div>
    );
  }

  if (activeTab === 'ARQUIVOS') {
    return (
      <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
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
      </div>
    );
  }

  return null;
}
