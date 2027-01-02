/**
 * @module ui/operator/components/OperatorWorkspacePanel
 * @description Coluna central do console do operador exibindo preview de PPTX, Bíblia ou Música.
 */

import { Loader2 } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { BibleWorkspacePanel } from '@slices/bible/ui/components/workspace/BibleWorkspacePanel';
import { TextNoteWorkspacePanel } from '@slices/liturgy/ui/components/notes/TextNoteWorkspacePanel';
import { SongStanzaGrid } from '@slices/songs/ui/components/editor/SongStanzaGrid';
import { EmptyState } from '@ui/components/ui/empty-state';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import type { WorkspaceItem } from '../utils/operator-projection-helpers';
import type {
  WorkspaceBibleOptions,
  WorkspaceSongOptions,
  WorkspaceTextPptxOptions,
} from '../types/operator-workspace-types';
import { PptxWorkspacePanel } from './PptxWorkspacePanel';
import { isWorkspaceItemLive, resolvePptxData, resolveTargetBible } from './operator-workspace-view-helpers';

interface OperatorWorkspacePanelProps {
  state: ScreenState;
  workspaceItem: WorkspaceItem | null;
  workspaceFocusedIndex: number;
  setWorkspaceFocusedIndex: (updater: number | ((prev: number) => number)) => void;
  dispatch: (cmd: ActionCommand) => void;
  songs: WorkspaceSongOptions;
  bible: WorkspaceBibleOptions;
  handlers: WorkspaceTextPptxOptions;
}

function renderTextNoteWorkspace(
  textItem: Extract<WorkspaceItem, { type: 'TEXT' }>,
  props: OperatorWorkspacePanelProps,
) {
  const { state, workspaceFocusedIndex, setWorkspaceFocusedIndex, handlers } = props;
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
        handlers.onProjectTextSlide(textItem, slideIdx);
      }}
      onEditNote={() =>
        handlers.onEditNote({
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
  const { state, workspaceFocusedIndex, setWorkspaceFocusedIndex, songs } = props;
  const { currentSong, isLoadingSongDetail, onProjectSongStanza, onEditSong } = songs;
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
        onProjectSongStanza(currentSong, stanzaIdx);
      }}
      onEditSong={onEditSong}
    />
  );
}

function resolveSongWorkspaceKey(props: OperatorWorkspacePanelProps): string {
  if (props.songs.isLoadingSongDetail) return 'song-loading';
  return props.songs.currentSong?.id ?? 'song-empty';
}

function renderPptxWorkspace(
  pptxData: NonNullable<ReturnType<typeof resolvePptxData>>,
  props: OperatorWorkspacePanelProps,
) {
  const { state, workspaceItem, workspaceFocusedIndex, setWorkspaceFocusedIndex, dispatch, handlers } = props;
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
      onDeckRerendered={handlers.onDeckRerendered}
    />
  );
}

function renderBibleWorkspace(lookup: BibleLookupResponse | null, props: OperatorWorkspacePanelProps) {
  const { state, workspaceFocusedIndex, setWorkspaceFocusedIndex, bible } = props;
  return (
    <BibleWorkspacePanel
      activeBible={lookup}
      liveItemId={state.activeItemId}
      liveSlideIndex={state.foreground.slideIndex}
      isBibleLive={state.mode === 'BIBLE'}
      focusedIndex={workspaceFocusedIndex}
      dualVersion={bible.dualBibleVersion}
      onChangeDualVersion={bible.onChangeDualVersion}
      onProjectVerse={(targetLookup, verseIdx) => {
        setWorkspaceFocusedIndex(verseIdx);
        bible.onProjectBibleVerse(targetLookup, verseIdx);
      }}
      onSelectVerse={verseIdx => setWorkspaceFocusedIndex(verseIdx)}
      onAddVerseToLiturgy={bible.onAddBibleToLiturgy}
      onOpenBibleStudio={bible.onOpenBibleStudio}
    />
  );
}

function resolveWorkspaceView(props: OperatorWorkspacePanelProps): { key: string; content: React.ReactNode } {
  const pptxData = resolvePptxData(props.workspaceItem, props.state);
  if (pptxData) {
    return {
      key: `pptx:${pptxData.pptxItem?.deckId ?? pptxData.deckTitle}`,
      content: renderPptxWorkspace(pptxData, props),
    };
  }
  if (props.workspaceItem?.type === 'TEXT') {
    return { key: `text:${props.workspaceItem.itemId}`, content: renderTextNoteWorkspace(props.workspaceItem, props) };
  }
  const bibleTarget = resolveTargetBible(props.workspaceItem, props.bible.activeBible);
  if (bibleTarget.shouldShowExplorer) {
    return {
      key: `bible:${bibleTarget.lookup?.reference ?? 'explorer'}`,
      content: renderBibleWorkspace(bibleTarget.lookup, props),
    };
  }
  return {
    key: `song:${resolveSongWorkspaceKey(props)}`,
    content: (
      <Surface as="section" tone="canvas" overflow="hidden" className="flex h-full min-h-0 flex-col">
        <ScrollArea className="flex-1 min-h-0">
          <div className="flex flex-col p-4">{renderSongWorkspace(props)}</div>
        </ScrollArea>
      </Surface>
    ),
  };
}

/**
 * Renderiza o conteúdo ativo no Workspace central (PPTX, Texto, Bíblia ou Música) com transição suave.
 */
export function OperatorWorkspacePanel(props: OperatorWorkspacePanelProps) {
  const { key, content } = resolveWorkspaceView(props);
  return (
    <PresencePanel
      contentKey={key}
      direction="up"
      speed="micro"
      mode="enter-only"
      className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"
    >
      {content}
    </PresencePanel>
  );
}
