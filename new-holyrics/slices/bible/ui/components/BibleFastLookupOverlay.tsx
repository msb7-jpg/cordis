/**
 * @module slices/bible/ui/components/BibleFastLookupOverlay
 * @description Painel interno de Busca Rápida 3 passos (Livro → Capítulo → Versículo/Intervalo) no estilo Holyrics.
 */

import { ArrowLeft, X, Zap } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { BibleBookSummary } from '../../contracts/bible-contracts';
import type { FastLookupState } from '../hooks/fast-lookup-machine';
import { useBibleFastLookup, type FastLookupCommitAction } from '../hooks/useBibleFastLookup';
import { BibleFastLookupPreview } from './BibleFastLookupPreview';
import { BibleShortcutHint } from './BibleShortcutHint';

interface BibleFastLookupOverlayProps {
  isOpen: boolean;
  books: readonly BibleBookSummary[];
  version: string;
  onClose: () => void;
  onCommit: (
    payload: {
      book: BibleBookSummary;
      chapter: number;
      verseStart?: number;
      verseEnd?: number;
    },
    action: FastLookupCommitAction,
  ) => void;
}

const STEP_PLACEHOLDERS = {
  BOOK: 'Livro ou referência completa (ex: Jó, 1 Co, joao 3:16)...',
  CHAPTER: 'Capítulo (Enter/Espaço) ou capítulo:versículo (ex: 3:16)...',
  VERSE: 'Versículo ou intervalo (ex: 16 ou 1-10)...',
} as const;

function StepTile({
  active,
  completed,
  title,
  value,
}: {
  active: boolean;
  completed: boolean;
  title: string;
  value: string;
}) {
  return (
    <Surface
      tone={active ? 'elevated' : 'canvas'}
      border={active ? 'strong' : 'all'}
      radius="md"
      padding="sm"
      gap="2xs"
      textSize="xs"
      weight="semibold"
      textTone={completed ? 'default' : 'subtle'}
      className="flex min-w-0 flex-col"
    >
      <Label size="2xs" tone="muted" uppercase>
        {title}
      </Label>
      <span>{value}</span>
    </Surface>
  );
}

function buildStepValues(state: FastLookupState, maxVerses: number) {
  const chapterVal =
    state.chapter !== null ? String(state.chapter) : state.selectedBook ? `1–${state.selectedBook.chaptersCount}` : '—';
  const verseRange =
    state.verseStart !== null
      ? state.verseEnd !== null && state.verseEnd > state.verseStart
        ? `${state.verseStart}-${state.verseEnd}`
        : String(state.verseStart)
      : 'Todos';
  const verseVal = state.step === 'VERSE' ? verseRange : maxVerses > 0 ? `1–${maxVerses}` : '—';
  return {
    book: state.selectedBook ? state.selectedBook.name : '—',
    chapter: chapterVal,
    verse: verseVal,
  };
}

/**
 * Overlay compacto de Busca Rápida inspirado no `BibleFastSearchView.java` do Holyrics, adaptado ao Slate Pro Studio.
 */
export function BibleFastLookupOverlay({ isOpen, books, version, onClose, onCommit }: BibleFastLookupOverlayProps) {
  const fast = useBibleFastLookup({ isOpen, books, version, onClose, onCommit });
  if (!isOpen) return null;

  const { state, maxVerses } = fast;
  const values = buildStepValues(state, maxVerses);

  return (
    <Surface
      tone="base"
      border="strong"
      radius="lg"
      padding="md"
      gap="md"
      shadow="lg"
      data-testid="bible-fast-lookup-overlay"
      className="mx-4 mt-3 flex shrink-0 flex-col"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Zap className="h-3.5 w-3.5 text-foreground-secondary" strokeWidth={1.75} />
          <span className="text-xs font-semibold text-foreground">Busca Rápida (3 passos)</span>
          <Badge variant="secondary" size="xs">
            {version}
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          {state.step !== 'BOOK' && (
            <Button variant="ghost" size="xs" onClick={fast.handleStepBack}>
              <ArrowLeft className="h-3 w-3" />
              <span>Voltar</span>
            </Button>
          )}
          <Button variant="ghost" size="icon-xs" aria-label="Fechar Busca Rápida" onClick={onClose}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <StepTile
          active={state.step === 'BOOK'}
          completed={state.selectedBook !== null}
          title="1. Livro"
          value={values.book}
        />
        <StepTile
          active={state.step === 'CHAPTER'}
          completed={state.chapter !== null}
          title="2. Capítulo"
          value={values.chapter}
        />
        <StepTile
          active={state.step === 'VERSE'}
          completed={state.verseStart !== null}
          title="3. Versículo / X–Y"
          value={values.verse}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Input
          autoFocus
          variant="recessed"
          size="lg"
          value={state.input}
          placeholder={STEP_PLACEHOLDERS[state.step]}
          aria-label={STEP_PLACEHOLDERS[state.step]}
          onChange={event => fast.handleInputChange(event.target.value)}
          onKeyDown={fast.handleKeyDown}
        />
        {state.errorMessage && <span className="text-caption text-destructive-foreground">{state.errorMessage}</span>}
        {state.step === 'BOOK' && state.candidates.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {state.candidates.map((book, idx) => (
              <Button
                key={book.number}
                size="xs"
                variant={idx === state.candidateIndex ? 'subtle' : 'outline'}
                onClick={() => fast.handlePickCandidate(book)}
              >
                <span>{book.name}</span>
              </Button>
            ))}
          </div>
        )}
        {state.step === 'VERSE' && state.selectedBook && state.chapter !== null && (
          <BibleFastLookupPreview
            bookName={state.selectedBook.name}
            chapter={state.chapter}
            verses={fast.previewVerses}
            verseStart={state.verseStart}
            verseEnd={state.verseEnd}
            isLoading={fast.isLoadingVerses}
            onPickVerse={fast.handlePickPreviewVerse}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-2xs text-subtle-foreground">
          <BibleShortcutHint shortcut="Enter" label="Abrir" />
          <BibleShortcutHint shortcut="Ctrl+Enter" label="Projetar" />
          <BibleShortcutHint shortcut="Alt+Enter" label="Roteiro" />
          <BibleShortcutHint shortcut="Backspace" label="Voltar" />
        </div>
        {state.step === 'VERSE' && (
          <div className="flex items-center gap-1.5">
            <Button size="xs" variant="secondary" onClick={() => fast.commitCurrent('ADD_TO_LITURGY')}>
              + Roteiro
            </Button>
            <Button size="xs" variant="default" onClick={() => fast.commitCurrent('PROJECT')}>
              Projetar
            </Button>
          </div>
        )}
      </div>
    </Surface>
  );
}
