/**
 * @module slices/remote/ui/components/remote-liturgy-projector
 * @description Resolve e despacha projeção remota de itens do roteiro (`SONG`, `BIBLE`, `PPTX`, `TEXT`).
 */

import type { ActionCommand } from '@cordis/core';
import { bibleService } from '@slices/bible/ui/services/bible-service';
import type { LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { pptxService } from '@slices/pptx/ui/services/pptx-service';
import { songsService } from '@slices/songs/ui/services/songs-service';

type DispatchCommand = (command: ActionCommand) => void;

const REMOTE_PROJECTABLE_TYPES: ReadonlySet<LiturgyItem['type']> = new Set(['TEXT', 'SONG', 'BIBLE', 'PPTX']);

/**
 * Determina se um item do roteiro pode ser projetado diretamente pelo controle remoto móvel.
 *
 * @param item - Item do roteiro litúrgico.
 * @returns Verdadeiro quando o tipo suporta projeção remota direta.
 */
export function canProjectRemoteLiturgyItem(item: LiturgyItem): boolean {
  return REMOTE_PROJECTABLE_TYPES.has(item.type);
}

async function projectSongItem(
  item: Extract<LiturgyItem, { type: 'SONG' }>,
  dispatch: DispatchCommand,
): Promise<boolean> {
  const song = await songsService.getById(item.songId);
  const slides = [
    { content: [song.title, ...(song.artist ? [song.artist] : [])], reference: 'Capa' },
    ...song.sections.map((section, idx) => ({ content: section.lines, reference: `Estrofe ${idx + 1}` })),
  ];
  const firstSlide = slides[0];
  if (!firstSlide) return false;
  dispatch({
    type: 'PRESENT_ITEM',
    itemId: song.id,
    mode: 'SONG',
    background: song.defaultBackground,
    foreground: { title: song.title, content: firstSlide.content, slides, slideIndex: 0, totalSlides: slides.length },
  });
  return true;
}

async function projectBibleItem(
  item: Extract<LiturgyItem, { type: 'BIBLE' }>,
  dispatch: DispatchCommand,
): Promise<boolean> {
  const lookup = await bibleService.lookup(item.reference, item.version || 'ACF', undefined, item.dualVersion);
  if (!lookup) return false;
  const slides = lookup.verses.map(verseItem => ({
    content: [verseItem.text],
    reference: `${lookup.reference} (v.${verseItem.verse}) [${lookup.version}]`,
  }));
  const firstSlide = slides[0];
  if (!firstSlide) return false;
  dispatch({
    type: 'PRESENT_ITEM',
    itemId: `bible_${lookup.reference}`,
    mode: 'BIBLE',
    foreground: {
      title: lookup.reference,
      reference: firstSlide.reference,
      content: firstSlide.content,
      slides,
      slideIndex: 0,
      totalSlides: slides.length,
    },
  });
  return true;
}

async function projectPptxItem(
  item: Extract<LiturgyItem, { type: 'PPTX' }>,
  dispatch: DispatchCommand,
): Promise<boolean> {
  const decks = await pptxService.listAll();
  const deck = decks.find(
    entry => entry.id === item.fileSrc || entry.filename === item.fileSrc || entry.title === item.title,
  );
  if (!deck) return false;
  const slides = deck.slides.map(slide => ({
    content: slide.textLines,
    imageUrl: slide.imageUrl,
    reference: `${deck.title} (${slide.index + 1}/${deck.slides.length})`,
  }));
  const firstSlide = slides[0];
  if (!firstSlide) return false;
  dispatch({
    type: 'PRESENT_ITEM',
    itemId: deck.id,
    mode: 'PPTX',
    foreground: {
      title: deck.title,
      reference: firstSlide.reference,
      content: firstSlide.content,
      imageUrl: firstSlide.imageUrl,
      slides,
      slideIndex: 0,
      totalSlides: slides.length,
    },
  });
  return true;
}

/**
 * Projeta um item suportado do roteiro a partir do controle remoto móvel.
 *
 * @param item - Item do roteiro litúrgico.
 * @param dispatch - Despachante de comandos da FSM.
 * @returns Verdadeiro se o item foi carregado e enviado para projeção.
 */
export async function projectRemoteLiturgyItem(item: LiturgyItem, dispatch: DispatchCommand): Promise<boolean> {
  if (item.type === 'TEXT') {
    dispatch({
      type: 'PRESENT_ITEM',
      itemId: item.id,
      mode: 'TEXT',
      foreground: { title: item.title, content: item.content, slideIndex: 0, totalSlides: 1 },
    });
    return true;
  }
  if (item.type === 'SONG') return projectSongItem(item, dispatch);
  if (item.type === 'BIBLE') return projectBibleItem(item, dispatch);
  if (item.type === 'PPTX') return projectPptxItem(item, dispatch);
  return false;
}
