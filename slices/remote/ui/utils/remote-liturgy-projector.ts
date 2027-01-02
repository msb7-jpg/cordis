/**
 * @module slices/remote/ui/components/remote-liturgy-projector
 * @description Resolve e despacha projeção remota de itens do roteiro (`SONG`, `BIBLE`, `PPTX`, `TEXT`).
 */

import type { ActionCommand } from '@cordis/core';
import { resolveSongBackgroundOverride } from '@slices/hitems';
import { buildBiblePresentationSlides } from '@slices/bible/contracts/bible-slide-helpers';
import { bibleService } from '@slices/bible/ui/services/bible-service';
import type { LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { parseNoteContentToSlides } from '@slices/liturgy/contracts/note-slide-helpers';
import { pptxService } from '@slices/pptx/ui/services/pptx-service';
import { songsService } from '@slices/songs/ui/services/songs-service';
import { stageService } from '@slices/stage/ui/services/stage-service';

type DispatchCommand = (command: ActionCommand) => void;

const REMOTE_PROJECTABLE_TYPES: ReadonlySet<LiturgyItem['type']> = new Set([
  'TEXT',
  'SONG',
  'BIBLE',
  'PPTX',
  'COUNTDOWN',
]);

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
    {
      content: [song.title],
      secondaryContent: song.artist ? [song.artist] : undefined,
      reference: 'CAPA',
    },
    ...song.sections.map(section => ({ content: section.lines, reference: '' })),
  ];
  const firstSlide = slides[0];
  if (!firstSlide) return false;
  dispatch({
    type: 'PRESENT_ITEM',
    itemId: song.id,
    mode: 'SONG',
    background: resolveSongBackgroundOverride(item.backgroundOverride, item.backgroundOverrideType, song.defaultBackground),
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
  const slides = buildBiblePresentationSlides(lookup);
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
 * Inicia ou reinicia um item de contagem regressiva com sua duração total.
 *
 * @param item - Item `COUNTDOWN` do roteiro litúrgico.
 * @returns Verdadeiro após enviar o comando de início ao daemon.
 */
export async function projectCountdownItem(item: Extract<LiturgyItem, { type: 'COUNTDOWN' }>): Promise<boolean> {
  await stageService.controlTimer({
    action: 'start',
    mode: 'DURATION',
    durationSeconds: item.targetDurationSeconds || 300,
    label: item.title,
    textBefore: item.description || 'Início em',
    projectOnScreen: true,
  });
  return true;
}

/**
 * Retoma um cronômetro pausado a partir do tempo restante preservado no daemon.
 *
 * @param item - Item `COUNTDOWN` do roteiro litúrgico.
 * @returns Verdadeiro após enviar o comando de retomada ao daemon.
 */
export async function resumeCountdownItem(item: Extract<LiturgyItem, { type: 'COUNTDOWN' }>): Promise<boolean> {
  await stageService.controlTimer({
    action: 'start',
    mode: 'DURATION',
    label: item.title,
    textBefore: item.description || 'Início em',
    projectOnScreen: true,
  });
  return true;
}

/**
 * Pausa o cronômetro ativo no daemon e remove a sobreposição do telão principal.
 *
 * @returns Verdadeiro após enviar o comando de pausa ao daemon.
 */
export async function pauseCountdown(): Promise<boolean> {
  await stageService.controlTimer({ action: 'pause' });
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
    const slides = parseNoteContentToSlides(item.content);
    const firstSlide = slides[0];
    if (!firstSlide) return false;
    dispatch({
      type: 'PRESENT_ITEM',
      itemId: item.id,
      mode: 'TEXT',
      foreground: { title: item.title, content: firstSlide.content, slides, slideIndex: 0, totalSlides: slides.length },
    });
    return true;
  }
  if (item.type === 'SONG') return projectSongItem(item, dispatch);
  if (item.type === 'BIBLE') return projectBibleItem(item, dispatch);
  if (item.type === 'PPTX') return projectPptxItem(item, dispatch);
  if (item.type === 'COUNTDOWN') return projectCountdownItem(item);
  return false;
}
