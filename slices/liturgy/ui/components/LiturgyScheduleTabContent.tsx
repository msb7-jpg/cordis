/**
 * @module slices/liturgy/ui/components/LiturgyScheduleTabContent
 * @description Renderização do conteúdo ativo das abas da coluna esquerda (Roteiro, Letras, Mídias e Arquivos).
 */

import type { ScreenState, BackgroundLayer } from '@cordis/core';
import type { SongSearchResult } from '@slices/songs/contracts/song-contracts';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import { PptxFilesPanel } from '@slices/pptx/ui/components/PptxFilesPanel';
import { MediaGridPanel } from '@slices/media/ui/components/MediaGridPanel';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { LiturgyRoteiroTab } from './LiturgyRoteiroTab';
import { LiturgyLettersTab } from './LiturgyLettersTab';
import type { useLiturgyController } from '../hooks/useLiturgyController';
import type { useLeftColumnTabs, LeftColumnTab } from '../hooks/useLeftColumnTabs';

interface LiturgyScheduleTabContentProps {
  state: ScreenState;
  controller: ReturnType<typeof useLiturgyController>;
  tabs: ReturnType<typeof useLeftColumnTabs>;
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
  onOpenSongImporter?: () => void;
  onOpenSongHistory?: () => void;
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
  const { state, controller } = props;
  return (
    <LiturgyLettersTab
      songs={props.songs ?? []}
      songQuery={props.songQuery ?? ''}
      isLoadingSongs={props.isLoadingSongs ?? false}
      selectedSongId={props.selectedSongId}
      liveSongId={state.mode === 'SONG' ? state.activeItemId : null}
      bibleLookupResult={props.bibleLookupResult}
      onChangeSongQuery={props.onChangeSongQuery}
      onSelectSong={props.onSelectSong}
      onProjectSong={props.onProjectSong}
      onSelectBible={props.onSelectBible}
      onAddBibleToLiturgy={lookup =>
        controller.handleAddCustomItem({
          id: `item-bible-${Date.now()}`,
          type: 'BIBLE',
          title: `Leitura: ${lookup.reference}`,
          reference: lookup.reference,
          version: lookup.version,
          dualVersion: lookup.dualVersion,
        })
      }
      onOpenSongImporter={props.onOpenSongImporter}
      onOpenSongHistory={props.onOpenSongHistory}
    />
  );
}

/**
 * Renderiza o painel correspondente à aba ativa da coluna esquerda.
 */
export function LiturgyScheduleTabContent(props: LiturgyScheduleTabContentProps) {
  const { state, controller, tabs, onSelectItem, onProjectItem } = props;
  const activeTab = tabs.activeTab.value;
  const mediaFilter = MEDIA_TAB_FILTER[activeTab];

  if (activeTab === 'ROTEIRO') {
    return (
      <LiturgyRoteiroTab
        items={controller.liturgy?.items || []}
        isLoading={controller.isLoading}
        draggedIndex={controller.draggedIndex}
        selectedLiturgyItemId={props.selectedLiturgyItemId}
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
          onProjectMedia={props.onProjectMedia}
          onSelectBackground={background => props.onSelectBackground?.(background)}
        />
      </div>
    );
  }

  if (activeTab === 'ARQUIVOS') {
    return (
      <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
        <PptxFilesPanel
          onSelectDeck={props.onSelectPptxDeck}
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
