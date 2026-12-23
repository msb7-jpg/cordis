/**
 * @module ui/operator/components/OperatorWorkspacePanel
 * @description Coluna central do console do operador exibindo preview de PPTX, Bíblia ou Música.
 */

import { Loader2 } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { BibleWorkspacePanel } from '@slices/bible/ui/components/BibleWorkspacePanel';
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
  onSelectBible: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectBibleVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onAddBibleToLiturgy: (reference: string, version: string, dualVersion?: string) => void;
  onOpenBibleStudio?: () => void;
  onProjectSongStanza: (song: Song, stanzaIndex: number) => void;
  onProjectTextSlide: (item: Extract<WorkspaceItem, { type: 'TEXT' }>, slideIndex: number) => void;
  onEditSong: (song: Song) => void;
  onEditNote: (note: Extract<LiturgyItem, { type: 'TEXT' }>) => void;
  onDeckRerendered?: (deck: import('@slices/pptx/contracts/pptx-contracts').PptxPresentation) => void;
}

function matchesWorkspaceItemId(workspaceItem: WorkspaceItem, activeItemId: string | null): boolean {
  if (workspaceItem.type === 'SONG') return activeItemId === workspaceItem.songId;
  if (workspaceItem.type === 'BIBLE') {
    return workspaceItem.lookup !== null && activeItemId === `bible_${workspaceItem.lookup.reference}`;
  }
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
): { shouldShowExplorer: boolean; lookup: BibleLookupResponse | null } {
  if (workspaceItem?.type === 'BIBLE') return { shouldShowExplorer: true, lookup: workspaceItem.lookup };
  if (!workspaceItem && activeBible) return { shouldShowExplorer: true, lookup: activeBible };
  return { shouldShowExplorer: false, lookup: null };
}

function renderTextNoteWorkspace(
  textItem: Extract<WorkspaceItem, { type: 'TEXT' }>,
  props: OperatorWorkspacePanelProps,
) {
  const { state, workspaceFocusedIndex, setWorkspaceFocusedIndex, onProjectTextSlide, onEditNote } = props;
  return (
    <TextNoteWorkspacePanel
      title={textItem.title}
      category={textItem.category}
      slides={textItem.slides}
      isLiveOnScreen={isWorkspaceItemLive(textItem, state)}
      activeSlideIndex={state.foreground.slideIndex}
      focusedIndex={workspaceFocusedIndex}
      onSelectSlide={slideIdx => setWorkspaceFocusedIndex(slideIdx)}
      onProjectSlide={slideIdx => {
        setWorkspaceFocusedIndex(slideIdx);
        onProjectTextSlide(textItem, slideIdx);
      }}
      onEditNote={() =>
        onEditNote({
          id: textItem.itemId,
          type: 'TEXT',
          title: textItem.title,
          content: textItem.rawContent,
          category: textItem.category,
        })
      }
    />
  );
}

function renderSongWorkspace(props: OperatorWorkspacePanelProps) {
  const { state, currentSong, isLoadingSongDetail, workspaceFocusedIndex, setWorkspaceFocusedIndex } = props;
  if (isLoadingSongDetail) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!currentSong) {
    return (
      <EmptyState
        title="Selecione uma música, passagem bíblica ou apresentação para preparar no workspace"
        className="flex-1"
      />
    );
  }
  return (
    <SongStanzaGrid
      song={currentSong}
      activeSlideIndex={state.foreground.slideIndex}
      isLiveOnScreen={state.mode === 'SONG' && state.activeItemId === currentSong.id}
      focusedIndex={workspaceFocusedIndex}
      onSelectStanza={stanzaIdx => setWorkspaceFocusedIndex(stanzaIdx)}
      onProjectStanza={stanzaIdx => {
        setWorkspaceFocusedIndex(stanzaIdx);
        props.onProjectSongStanza(currentSong, stanzaIdx);
      }}
      onEditSong={props.onEditSong}
    />
  );
}

/**
 * Renderiza o conteúdo ativo no Workspace central (PPTX, Texto, Bíblia ou Música).
 */
export function OperatorWorkspacePanel(props: OperatorWorkspacePanelProps) {
  const { state, workspaceItem, workspaceFocusedIndex, setWorkspaceFocusedIndex, activeBible, dispatch } = props;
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
        onDeckRerendered={props.onDeckRerendered}
      />
    );
  }

  if (workspaceItem?.type === 'TEXT') {
    return renderTextNoteWorkspace(workspaceItem, props);
  }

  const bibleTarget = resolveTargetBible(workspaceItem, activeBible);
  if (bibleTarget.shouldShowExplorer) {
    return (
      <BibleWorkspacePanel
        activeBible={bibleTarget.lookup}
        liveItemId={state.activeItemId}
        liveSlideIndex={state.foreground.slideIndex}
        isBibleLive={state.mode === 'BIBLE'}
        focusedIndex={workspaceFocusedIndex}
        dualVersion={props.dualBibleVersion}
        onChangeDualVersion={props.onChangeDualVersion}
        onProjectVerse={(lookup, verseIdx) => {
          setWorkspaceFocusedIndex(verseIdx);
          props.onProjectBibleVerse(lookup, verseIdx);
        }}
        onSelectVerse={verseIdx => setWorkspaceFocusedIndex(verseIdx)}
        onAddVerseToLiturgy={props.onAddBibleToLiturgy}
        onOpenBibleStudio={props.onOpenBibleStudio}
      />
    );
  }

  return (
    <Surface as="section" tone="canvas" padding="md" overflow="y-auto" className="flex h-full flex-col">
      {renderSongWorkspace(props)}
    </Surface>
  );
}
