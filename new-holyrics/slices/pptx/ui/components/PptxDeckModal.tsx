/**
 * @module slices/pptx/ui/components/PptxDeckModal
 * @description Modal de Ingestão Nativa e Projeção de Apresentações PowerPoint (`.pptx`) e PDF (RF-21).
 */

import { useSignal } from '@preact/signals-react';
import { Presentation, Upload, Play, Trash2 } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@lumen/core';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { FileInput } from '@ui/components/ui/file-input';
import { ListItem } from '@ui/components/ui/list-item';
import { Modal, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import { SlidePreviewCard } from '@slices/navigation/ui/components/SlidePreviewCard';
import { usePptxDeckModal } from '../hooks/usePptxDeckModal';

/** Propriedades do modal de apresentações PPTX e PDF. */
interface PptxDeckModalProps {
  isOpen: boolean;
  state?: ScreenState;
  onClose: () => void;
  dispatch: (command: ActionCommand) => void;
}

/**
 * Modal de gerenciamento e projeção de apresentações PPTX/PDF (RF-21).
 */
export function PptxDeckModal({ isOpen, state, onClose, dispatch }: PptxDeckModalProps) {
  const confirmDeleteDeckId = useSignal<string | null>(null);
  const {
    decks,
    selectedDeck,
    isUploading,
    fileInputRef,
    selectDeck,
    handleFileChange,
    handleProjectSlide,
    handleDeleteDeck,
  } = usePptxDeckModal(isOpen, onClose, dispatch);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" height="fixed-lg" testId="pptx-deck-modal">
      <ModalHeader
        icon={<Presentation className="h-4 w-4" strokeWidth={1.75} />}
        title="Apresentações PowerPoint (.pptx) & PDF"
        onClose={onClose}
      />

      <div className="grid flex-1 min-h-0 grid-cols-12 overflow-hidden">
        <Surface
          as="aside"
          tone="canvas-subtle"
          border="right"
          padding="md"
          gap="md"
          overflow="y-auto"
          className="col-span-4 flex flex-col"
        >
          <Surface
            tone="base"
            border="dashed"
            padding="sm"
            radius="lg"
            gap="sm"
            textSize="xs"
            className="flex flex-col"
          >
            <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
              <Upload className="h-3.5 w-3.5" />
              <span>Importar .pptx ou .pdf</span>
            </span>
            <FileInput ref={fileInputRef} accept=".pptx,.pdf" disabled={isUploading} onChange={handleFileChange} />
            <Button variant="secondary" size="sm" disabled={isUploading} onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" />
              <span>{isUploading ? 'Enviando...' : 'Selecionar Arquivo'}</span>
            </Button>
          </Surface>

          <div className="flex flex-col gap-1.5" role="list">
            {decks.map(deck => (
              <ListItem
                key={deck.id}
                role="listitem"
                variant="bordered"
                size="md"
                active={selectedDeck?.id === deck.id}
                onSelect={() => selectDeck(deck)}
                trailing={
                  <Button
                    size={confirmDeleteDeckId.value === deck.id ? 'xs' : 'icon-sm'}
                    variant={confirmDeleteDeckId.value === deck.id ? 'destructive' : 'ghost'}
                    aria-label={`Excluir ${deck.title}`}
                    title={confirmDeleteDeckId.value === deck.id ? 'Clique novamente para excluir' : 'Excluir'}
                    onClick={() => {
                      if (confirmDeleteDeckId.value !== deck.id) {
                        confirmDeleteDeckId.value = deck.id;
                        return;
                      }
                      confirmDeleteDeckId.value = null;
                      void handleDeleteDeck(deck.id);
                    }}
                  >
                    {confirmDeleteDeckId.value === deck.id ? <span>Excluir?</span> : <Trash2 className="h-3.5 w-3.5" />}
                  </Button>
                }
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{deck.title}</p>
                  <p className="text-2xs text-muted-foreground">
                    {deck.slides.length} slides • {deck.format}
                  </p>
                </div>
              </ListItem>
            ))}
          </div>
        </Surface>

        <section className="col-span-8 flex min-h-0 flex-col gap-3 overflow-y-auto p-4">
          {selectedDeck ? (
            <>
              <Surface border="bottom" padding="b-md" gap="md" className="flex items-center justify-between">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-foreground-strong">{selectedDeck.title}</h3>
                  <p className="text-xs text-muted-foreground">Clique em qualquer slide para projetar no telão</p>
                </div>
                <Button size="sm" className="shrink-0" onClick={() => handleProjectSlide(selectedDeck, 0, true)}>
                  <Play className="h-3.5 w-3.5" />
                  <span>Iniciar Apresentação</span>
                </Button>
              </Surface>

              <div className="grid grid-cols-1 gap-3">
                {selectedDeck.slides.map((slide, idx) => {
                  const isLiveSlide =
                    state?.mode === 'PPTX' &&
                    state.activeItemId === selectedDeck.id &&
                    state.foreground.slideIndex === idx;
                  return (
                    <SlidePreviewCard
                      key={slide.index}
                      variant="detailed"
                      slideNumber={idx + 1}
                      lines={slide.textLines}
                      imageUrl={slide.imageUrl}
                      isLive={isLiveSlide}
                      onClick={() => handleProjectSlide(selectedDeck, idx)}
                    />
                  );
                })}
              </div>
            </>
          ) : (
            <EmptyState title="Selecione ou importe uma apresentação PPTX/PDF." className="m-auto" />
          )}
        </section>
      </div>
    </Modal>
  );
}
