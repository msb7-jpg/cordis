/**
 * @module slices/pptx/ui/hooks/usePptxDeckModal
 * @description Hook controlador para o modal de apresentações PPTX e PDF com TanStack Query v5 (RF-21).
 */

import { useRef, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import type { ActionCommand } from '@cordis/core';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { pptxService, encodeFileToBase64 } from '../services/pptx-service';
import { pptxQueryKeys, usePptxDecksQuery } from '../queries/pptx-queries';
import { renderPdfFileToPresentation } from '../utils/pdf-renderer';

/** Resultado exposto pelo hook de controle do modal PPTX. */
interface UsePptxDeckModalResult {
  decks: PptxPresentation[];
  selectedDeck: PptxPresentation | null;
  isUploading: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  selectDeck: (deck: PptxPresentation) => void;
  handleFileChange: (event: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleProjectSlide: (deck: PptxPresentation, slideIndex: number, closeAfter?: boolean) => void;
  handleDeleteDeck: (id: string) => Promise<void>;
}

const EMPTY_DECKS: PptxPresentation[] = [];

/**
 * Gerencia carregamento, upload, projeção e exclusão de apresentações no modal PPTX/PDF.
 *
 * @param isOpen - Indica se o modal está aberto.
 * @param onClose - Callback para fechar o modal.
 * @param dispatch - Despachante de comandos da FSM.
 * @returns Estado reativo e manipuladores do modal.
 */
export function usePptxDeckModal(
  isOpen: boolean,
  onClose: () => void,
  dispatch: (command: ActionCommand) => void,
): UsePptxDeckModalResult {
  const queryClient = useQueryClient();
  const decksQuery = usePptxDecksQuery(isOpen);
  const decks = decksQuery.data ?? EMPTY_DECKS;
  const selectedDeck = useSignal<PptxPresentation | null>(null);
  const isUploading = useSignal(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveSelected =
    selectedDeck.value && decks.some(deck => deck.id === selectedDeck.value?.id)
      ? selectedDeck.value
      : (decks[0] ?? null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    isUploading.value = true;
    try {
      const base64Data = await encodeFileToBase64(file);
      let created: PptxPresentation;
      if (file.name.toLowerCase().endsWith('.pdf')) {
        try {
          const rendered = await renderPdfFileToPresentation(file);
          created = await pptxService.ingestPresentation(rendered, base64Data);
        } catch {
          created = await pptxService.ingestFile(file.name, base64Data);
        }
      } else {
        created = await pptxService.ingestFile(file.name, base64Data);
      }
      selectedDeck.value = created;
      void queryClient.invalidateQueries({ queryKey: pptxQueryKeys.all });
    } finally {
      isUploading.value = false;
    }
  };

  const handleProjectSlide = (deck: PptxPresentation, slideIndex: number, closeAfter = false) => {
    const slides = deck.slides.map(slide => ({
      content: slide.textLines,
      imageUrl: slide.imageUrl,
      reference: `${deck.title} (${slide.index + 1}/${deck.slides.length})`,
    }));
    const targetSlide = slides[slideIndex] ?? slides[0];
    if (!targetSlide) return;

    dispatch({
      type: 'PRESENT_ITEM',
      itemId: deck.id,
      mode: 'PPTX',
      foreground: {
        title: deck.title,
        reference: targetSlide.reference,
        content: targetSlide.content,
        imageUrl: targetSlide.imageUrl,
        slides,
        slideIndex,
        totalSlides: slides.length,
      },
    });

    if (closeAfter) {
      onClose();
    }
  };

  const handleDeleteDeck = async (id: string) => {
    const remaining = await pptxService.deletePresentation(id);
    if (selectedDeck.value?.id === id) {
      selectedDeck.value = remaining[0] ?? null;
    }
    void queryClient.invalidateQueries({ queryKey: pptxQueryKeys.all });
  };

  return {
    decks,
    selectedDeck: effectiveSelected,
    isUploading: isUploading.value,
    fileInputRef,
    selectDeck: (deck: PptxPresentation) => {
      selectedDeck.value = deck;
    },
    handleFileChange,
    handleProjectSlide,
    handleDeleteDeck,
  };
}
