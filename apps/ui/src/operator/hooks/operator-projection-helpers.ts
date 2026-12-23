/**
 * @module ui/operator/hooks/operator-projection-helpers
 * @description Funções puras de montagem de slides e comandos `PRESENT_ITEM` para o console do operador.
 */

import type { ActionCommand, SlideItem } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { TextNoteCategory } from '@slices/liturgy/contracts/note-slide-helpers';
import type { PptxPresentation, PptxRenderEngine } from '@slices/pptx/contracts/pptx-contracts';
import type { Song } from '@slices/songs/contracts/song-contracts';

const MEDIA_KIND = {
  AUDIO: 'AUDIO',
  VIDEO: 'VIDEO',
} as const;

/**
 * Item atualmente carregado no Workspace central do operador (desacoplado do Live).
 */
export type WorkspaceItem =
  | { type: 'SONG'; songId: string }
  | {
      type: 'PPTX';
      deckId?: string;
      slides: SlideItem[];
      title?: string;
      renderEngine?: PptxRenderEngine;
      renderWarning?: string;
    }
  | { type: 'BIBLE'; lookup: BibleLookupResponse | null }
  | {
      type: 'TEXT';
      itemId: string;
      title: string;
      rawContent: string[];
      slides: SlideItem[];
      category: TextNoteCategory;
    };

/**
 * Entrada flexível para projeção em tela cheia de imagens ou vídeos.
 */
export interface MediaProjectInput {
  id: string;
  title?: string;
  name?: string;
  mediaSrc?: string;
  path?: string;
  type?: string;
  mediaType?: string;
}

function formatSingleVerseReference(book: string, chapter: number, verseNumber: number, version: string): string {
  return `${book} ${chapter}:${verseNumber} · ${version}`;
}

/**
 * Monta o vetor indexado `SlideItem[]` a partir de uma consulta bíblica (suportando Dual Version - RF-14).
 *
 * @param lookup - Resposta da consulta bíblica.
 * @returns Lista de slides prontos para o `ForegroundLayer`.
 */
function buildBibleSlides(lookup: BibleLookupResponse): SlideItem[] {
  return lookup.verses.map((verseItem, verseIndex) => {
    const secondaryVerse = lookup.secondaryVerses?.[verseIndex];
    return {
      content: [verseItem.text],
      secondaryContent: secondaryVerse ? [secondaryVerse.text] : undefined,
      reference: formatSingleVerseReference(lookup.book, lookup.chapter, verseItem.verse, lookup.version),
      secondaryReference:
        secondaryVerse && lookup.dualVersion
          ? formatSingleVerseReference(lookup.book, lookup.chapter, secondaryVerse.verse, lookup.dualVersion)
          : undefined,
    };
  });
}

/**
 * Normaliza slides de uma apresentação PPTX para `SlideItem[]`.
 *
 * @param deck - Apresentação PPTX bruta ou lista já convertida.
 * @returns Lista de `SlideItem` pronta para inspeção ou projeção.
 */
export function convertPptxDeckSlides(
  deck: PptxPresentation | { id?: string; title?: string; slides: SlideItem[] },
): SlideItem[] {
  const firstSlide = deck.slides[0];
  if (firstSlide && 'textLines' in firstSlide) {
    const pptxSlides = deck.slides as unknown as Array<{ textLines?: string[]; imageUrl?: string }>;
    return pptxSlides.map((slide, slideIdx) => ({
      content: slide.textLines || [],
      imageUrl: slide.imageUrl,
      reference: `${deck.title || 'Apresentação'} (${slideIdx + 1}/${deck.slides.length})`,
    }));
  }
  return deck.slides as SlideItem[];
}

/**
 * Monta o comando `PRESENT_ITEM` para uma estrofe (ou capa) de música.
 *
 * @param song - Música completa carregada.
 * @param stanzaIndex - Índice do slide (0 = capa, 1..N = estrofes).
 * @returns Comando `ActionCommand` pronto para despacho ou null se o índice for inválido.
 */
export function buildSongPresentCommand(song: Song, stanzaIndex: number): ActionCommand | null {
  const coverSlide: SlideItem = {
    content: [song.title],
    secondaryContent: song.artist ? [song.artist] : undefined,
    reference: 'CAPA',
  };

  const stanzaSlides: SlideItem[] = song.sections.map(sec => ({
    content: sec.lines,
    reference: '',
  }));

  const songSlides: SlideItem[] = [coverSlide, ...stanzaSlides];
  const targetSlide = songSlides[stanzaIndex];
  if (!targetSlide) return null;

  return {
    type: 'PRESENT_ITEM',
    itemId: song.id,
    mode: 'SONG',
    background: song.defaultBackground,
    foreground: {
      title: song.title,
      reference: targetSlide.reference,
      content: targetSlide.content,
      secondaryContent: targetSlide.secondaryContent,
      slides: songSlides,
      slideIndex: stanzaIndex,
      totalSlides: songSlides.length,
    },
  };
}

/**
 * Monta o comando `PRESENT_ITEM` para um versículo bíblico específico.
 *
 * @param lookup - Resposta da consulta bíblica.
 * @param verseIndex - Índice do versículo a projetar.
 * @returns Comando `ActionCommand` ou null se o versículo não existir.
 */
export function buildBiblePresentCommand(lookup: BibleLookupResponse, verseIndex: number): ActionCommand | null {
  const bibleSlides = buildBibleSlides(lookup);
  const targetSlide = bibleSlides[verseIndex];
  if (!targetSlide) return null;

  return {
    type: 'PRESENT_ITEM',
    itemId: `bible_${lookup.reference}`,
    mode: 'BIBLE',
    foreground: {
      title: lookup.reference,
      reference: targetSlide.reference,
      secondaryReference: targetSlide.secondaryReference,
      content: targetSlide.content,
      secondaryContent: targetSlide.secondaryContent,
      slides: bibleSlides,
      slideIndex: verseIndex,
      totalSlides: bibleSlides.length,
    },
  };
}

/**
 * Monta o comando `PRESENT_ITEM` para mídia visual em tela cheia e indica se é vídeo.
 *
 * @param media - Metadados da mídia selecionada.
 * @returns Objeto com o comando e flag `isVideo`, ou null quando for áudio.
 */
export function buildMediaPresentCommand(
  media: MediaProjectInput,
): { command: ActionCommand; isVideo: boolean } | null {
  const isAudio = media.mediaType === MEDIA_KIND.AUDIO || media.type === MEDIA_KIND.AUDIO;
  if (isAudio) return null;

  const isVideo = media.mediaType === MEDIA_KIND.VIDEO || media.type === MEDIA_KIND.VIDEO;
  const streamUrl = media.mediaSrc ? media.mediaSrc : `/api/media/stream/${encodeURIComponent(media.id)}`;
  const title = media.name || media.title || 'Mídia';

  return {
    isVideo,
    command: {
      type: 'PRESENT_ITEM',
      itemId: media.id,
      mode: 'MEDIA',
      background: {
        type: isVideo ? 'video' : 'image',
        source: streamUrl,
        loop: false,
        muted: false,
      },
      foreground: {
        title,
        content: [],
        slides: [],
        slideIndex: 0,
        totalSlides: 0,
      },
    },
  };
}

/**
 * Monta o comando `PRESENT_ITEM` para um slide específico de anotação de culto (`mode: 'TEXT'`).
 *
 * @param item - Item `TEXT` carregado no Workspace.
 * @param slideIndex - Índice do slide alvo.
 * @returns Comando `ActionCommand` pronto para despacho ou null se não houver slides.
 */
export function buildTextNotePresentCommand(
  item: Extract<WorkspaceItem, { type: 'TEXT' }>,
  slideIndex: number,
): ActionCommand | null {
  if (item.slides.length === 0) return null;
  const targetIndex = Math.max(0, Math.min(slideIndex, item.slides.length - 1));
  const targetSlide = item.slides[targetIndex];
  if (!targetSlide) return null;

  return {
    type: 'PRESENT_ITEM',
    itemId: item.itemId,
    mode: 'TEXT',
    foreground: {
      title: item.title,
      content: targetSlide.content,
      slides: item.slides,
      slideIndex: targetIndex,
      totalSlides: item.slides.length,
    },
  };
}

/**
 * Monta o comando `PRESENT_ITEM` para um slide específico de apresentação PPTX no Workspace.
 *
 * @param item - Item PPTX carregado no Workspace.
 * @param focusedIndex - Índice do slide focado.
 * @returns Comando `ActionCommand` pronto para despacho ou null se não houver slides.
 */
export function buildPptxPresentCommand(
  item: Extract<WorkspaceItem, { type: 'PPTX' }>,
  focusedIndex: number,
): ActionCommand | null {
  if (item.slides.length === 0) return null;
  const targetIndex = Math.max(0, Math.min(focusedIndex, item.slides.length - 1));
  const targetSlide = item.slides[targetIndex];
  return {
    type: 'PRESENT_ITEM',
    itemId: item.deckId || 'pptx_deck',
    mode: 'PPTX',
    foreground: {
      title: item.title || 'Apresentação',
      reference: targetSlide?.reference,
      content: targetSlide?.content || [],
      imageUrl: targetSlide?.imageUrl,
      slides: item.slides,
      slideIndex: targetIndex,
      totalSlides: item.slides.length,
    },
  };
}
