/**
 * @module ui/operator/components/OperatorWorkspacePanel
 * @description Coluna central do console do operador exibindo preview de PPTX, Bíblia ou Música.
 */

import { Loader2 } from 'lucide-react';
import type { ActionCommand, ScreenState } from '@lumen/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { BibleVerseGrid } from '@slices/bible/ui/components/BibleVerseGrid';
import type { LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { TextNoteWorkspacePanel } from '@slices/liturgy/ui/components/TextNoteWorkspacePanel';
import type { Song } from '@slices/songs/contracts/song-contracts';
import { SongStanzaGrid } from '@slices/songs/ui/components/SongStanzaGrid';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Surface } from '@ui/components/ui/surface';
import type { WorkspaceItem } from '../hooks/operator-projection-helpers';
import { PptxWorkspacePanel } from './PptxWorkspacePanel';

interface OperatorWorkspacePanelProps {
  state: ScreenState;
  workspaceItem: WorkspaceItem | null;
  workspaceFocusedIndex: number;
  setWorkspaceFocusedIndex: (updater: number | ((prev: number) => number)) => void;
  activeBible: BibleLookupResponse | null;
  dualBibleVersion: string | null;
  currentSong: Song | null | undefined;
  isLoadingSongDetail: boolean;
  dispatch: (cmd: ActionCommand) => void;
  onChangeDualVersion: (nextDualVersion: string | null) => Promise<void>;
  onProjectBibleVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onProjectSongStanza: (song: Song, stanzaIndex: number) => void;
  onProjectTextSlide: (item: Extract<WorkspaceItem, { type: 'TEXT' }>, slideIndex: number) => void;
  onEditSong: (song: Song) => void;
  onEditNote: (note: Extract<LiturgyItem, { type: 'TEXT' }>) => void;
  onDeckRerendered?: (deck: import('@slices/pptx/contracts/pptx-contracts').PptxPresentation) => void;
}

function matchesWorkspaceItemId(workspaceItem: WorkspaceItem, activeItemId: string | null): boolean {
  if (workspaceItem.type === 'SONG') return activeItemId === workspaceItem.songId;
  if (workspaceItem.type === 'BIBLE') return activeItemId === `bible_${workspaceItem.lookup.reference}`;
  if (workspaceItem.type === 'TEXT') return activeItemId === workspaceItem.itemId;
  return !workspaceItem.deckId || activeItemId === workspaceItem.deckId;
}

function isWorkspaceItemLive(workspaceItem: WorkspaceItem | null, state: ScreenState): boolean {
  if (!workspaceItem) return state.mode !== 'EMPTY';
  return state.mode === workspaceItem.type && matchesWorkspaceItemId(workspaceItem, state.activeItemId);
}

function resolvePptxData(workspaceItem: WorkspaceItem | null, state: ScreenState) {
  if (workspaceItem?.type === 'PPTX') {
    return {
      slides: workspaceItem.slides,
      deckTitle: workspaceItem.title || 'Apresentação',
      pptxItem: workspaceItem,
    };
  }
  if (!workspaceItem && state.mode === 'PPTX' && state.foreground.slides?.length) {
    return {
      slides: state.foreground.slides,
      deckTitle: state.foreground.title || 'Apresentação',
      pptxItem: null,
    };
  }
  return null;
}

function resolveTargetBible(
  workspaceItem: WorkspaceItem | null,
  activeBible: BibleLookupResponse | null,
): BibleLookupResponse | null {
  if (workspaceItem?.type === 'BIBLE') return workspaceItem.lookup;
  return workspaceItem ? null : activeBible;
}

/**
 * Renderiza o conteúdo ativo no Workspace central (PPTX, Bíblia ou Música).
 */
export function OperatorWorkspacePanel({
  state,
  workspaceItem,
  workspaceFocusedIndex,
  setWorkspaceFocusedIndex,
  activeBible,
  dualBibleVersion,
  currentSong,
  isLoadingSongDetail,
  dispatch,
  onChangeDualVersion,
  onProjectBibleVerse,
  onProjectSongStanza,
  onProjectTextSlide,
  onEditSong,
  onEditNote,
  onDeckRerendered,
}: OperatorWorkspacePanelProps) {
  const pptxData = resolvePptxData(workspaceItem, state);
  if (pptxData) {
    return (
      <PptxWorkspacePanel
        slides={pptxData.slides}
        deckTitle={pptxData.deckTitle}
        pptxItem={pptxData.pptxItem}
        liveSlideIndex={state.foreground.slideIndex}
        isLive={isWorkspaceItemLive(workspaceItem, state)}
        workspaceFocusedIndex={workspaceFocusedIndex}
        setWorkspaceFocusedIndex={setWorkspaceFocusedIndex}
        dispatch={dispatch}
        onDeckRerendered={onDeckRerendered}
      />
    );
  }

  if (workspaceItem?.type === 'TEXT') {
    return (
      <TextNoteWorkspacePanel
        title={workspaceItem.title}
        category={workspaceItem.category}
        slides={workspaceItem.slides}
        isLiveOnScreen={isWorkspaceItemLive(workspaceItem, state)}
        activeSlideIndex={state.foreground.slideIndex}
        focusedIndex={workspaceFocusedIndex}
        onSelectSlide={slideIdx => setWorkspaceFocusedIndex(slideIdx)}
        onProjectSlide={slideIdx => {
          setWorkspaceFocusedIndex(slideIdx);
          onProjectTextSlide(workspaceItem, slideIdx);
        }}
        onEditNote={() =>
          onEditNote({
            id: workspaceItem.itemId,
            type: 'TEXT',
            title: workspaceItem.title,
            content: workspaceItem.rawContent,
            category: workspaceItem.category,
          })
        }
      />
    );
  }

  const targetBible = resolveTargetBible(workspaceItem, activeBible);
  if (targetBible) {
    return (
      <Surface as="section" tone="canvas" padding="md" overflow="y-auto" className="flex h-full flex-col">
        <BibleVerseGrid
          activeBible={targetBible}
          activeSlideIndex={state.foreground.slideIndex}
          isLiveOnScreen={state.mode === 'BIBLE' && state.activeItemId === `bible_${targetBible.reference}`}
          focusedIndex={workspaceFocusedIndex}
          dualVersion={dualBibleVersion}
          onChangeDualVersion={onChangeDualVersion}
          onSelectVerse={verseIdx => setWorkspaceFocusedIndex(verseIdx)}
          onProjectVerse={verseIdx => {
            setWorkspaceFocusedIndex(verseIdx);
            onProjectBibleVerse(targetBible, verseIdx);
          }}
        />
      </Surface>
    );
  }

  return (
    <Surface as="section" tone="canvas" padding="md" overflow="y-auto" className="flex h-full flex-col">
      {isLoadingSongDetail ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : currentSong ? (
        <SongStanzaGrid
          song={currentSong}
          activeSlideIndex={state.foreground.slideIndex}
          isLiveOnScreen={state.mode === 'SONG' && state.activeItemId === currentSong.id}
          focusedIndex={workspaceFocusedIndex}
          onSelectStanza={stanzaIdx => setWorkspaceFocusedIndex(stanzaIdx)}
          onProjectStanza={stanzaIdx => {
            setWorkspaceFocusedIndex(stanzaIdx);
            onProjectSongStanza(currentSong, stanzaIdx);
          }}
          onEditSong={onEditSong}
        />
      ) : (
        <EmptyState
          title="Selecione uma música, passagem bíblica ou apresentação para preparar no workspace"
          className="flex-1"
        />
      )}
    </Surface>
  );
}
