/**
 * @module slices/pptx/daemon/pptx-render-coordinator
 * @description Coordenador único da fila serializada de renderização PPTX/PDF com polling de slides e emissão de `PPTX_RENDER_PROGRESS`.
 */

import { existsSync, readdirSync } from 'node:fs';
import { createLogger } from '@cordis/core/logger';
import {
  PptxRenderProgressSchema,
  type PptxPresentation,
  type PptxRenderProgress,
  type PptxSlide,
} from '../contracts/pptx-contracts';
import { detectPptxRenderCapabilities } from './pptx-engine-detector';
import { findDecksNeedingRerender, scanDiskForUntrackedDecks } from './pptx-disk-scanner';
import {
  enqueuePptxRenderTask,
  renderPdfToSlideImagesUnlocked,
  renderPptxToSlideImagesUnlocked,
} from './pptx-renderer';
import { buildSlideImageUrl, formatPptxIoError, prepareDeckRenderDir } from './pptx-render-storage';
import type { PptxRepository } from './pptx-repository';

const logger = createLogger('pptx-render-coordinator');

const PROGRESS_POLL_INTERVAL_MS = 400;
const GENERATED_SLIDE_PATTERN = /^(?:Slide\d+|page-\d+|slide-\d+)\.(?:png|jpg|webp)$/i;
const TEXT_FALLBACK_ENGINE = 'text_fallback' as const;

type ProgressPublisher = (progress: PptxRenderProgress) => void;

interface CoordinatorState {
  queuedDeckIds: string[];
  completedDecks: number;
  totalDecks: number;
  activeDeckId: string | null;
  activeDeckTitle: string | null;
  currentSlide: number;
  totalSlides: number;
  publisher: ProgressPublisher | null;
}

const coordinatorState: CoordinatorState = {
  queuedDeckIds: [],
  completedDecks: 0,
  totalDecks: 0,
  activeDeckId: null,
  activeDeckTitle: null,
  currentSlide: 0,
  totalSlides: 0,
  publisher: null,
};

function buildProgressSnapshot(status: PptxRenderProgress['status'], error?: string): PptxRenderProgress {
  return PptxRenderProgressSchema.parse({
    status,
    activeDeckId: coordinatorState.activeDeckId,
    activeDeckTitle: coordinatorState.activeDeckTitle,
    currentSlide: coordinatorState.currentSlide,
    totalSlides: coordinatorState.totalSlides,
    completedDecks: coordinatorState.completedDecks,
    totalDecks: coordinatorState.totalDecks,
    queueRemaining: coordinatorState.queuedDeckIds.length,
    queuedDeckIds: [...coordinatorState.queuedDeckIds],
    ...(error ? { error } : {}),
  });
}

function emitProgress(status: PptxRenderProgress['status'], error?: string): void {
  const publisher = coordinatorState.publisher;
  if (!publisher) return;
  publisher(buildProgressSnapshot(status, error));
}

/**
 * Retorna um snapshot imediato do progresso atual da fila de renderização PPTX/PDF.
 *
 * @returns Estado atual (`rendering` quando há deck ativo ou fila pendente, senão `idle`).
 */
export function getPptxRenderProgressSnapshot(): PptxRenderProgress {
  const isBusy = coordinatorState.activeDeckId !== null || coordinatorState.queuedDeckIds.length > 0;
  return buildProgressSnapshot(isBusy ? 'rendering' : 'idle');
}

function countRenderedImages(directory: string): number {
  try {
    if (!existsSync(directory)) return 0;
    return readdirSync(directory).filter(name => GENERATED_SLIDE_PATTERN.test(name)).length;
  } catch {
    return 0;
  }
}

function mergeRenderedSlides(
  baseSlides: PptxSlide[],
  deckId: string,
  slideCount: number,
  cacheBust: number,
): PptxSlide[] {
  const totalCount = Math.max(baseSlides.length, slideCount);
  const merged: PptxSlide[] = [];
  for (let index = 0; index < totalCount; index++) {
    const existing = baseSlides[index];
    merged.push({
      index,
      title: existing?.title ?? `Slide ${index + 1}`,
      textLines: existing?.textLines ?? [`Slide ${index + 1}`],
      imageUrl: index < slideCount ? buildSlideImageUrl(deckId, index, cacheBust) : undefined,
    });
  }
  return merged;
}

/**
 * Configura o publicador WebSocket usado para emitir `PPTX_RENDER_PROGRESS`.
 *
 * @param publisher - Função que envia o evento para o canal `'screen-state'`.
 */
export function setPptxRenderProgressPublisher(publisher: ProgressPublisher | null): void {
  coordinatorState.publisher = publisher;
}

/** Opções de execução coordenada de renderização de um deck. */
interface RenderCoordinatedOptions {
  forceRefreshCapabilities?: boolean;
}

/**
 * Executa a renderização de um único deck de forma serializada, preparando o diretório dentro da fila única.
 *
 * @param pptxRepo - Repositório de apresentações PPTX/PDF.
 * @param presentation - Deck alvo.
 * @param options - Opções de refresh de capabilities.
 * @returns Deck atualizado após renderização.
 */
export function renderDeckSlidesCoordinated(
  pptxRepo: PptxRepository,
  presentation: PptxPresentation,
  options: RenderCoordinatedOptions = {},
): Promise<PptxPresentation> {
  if (!presentation.filePath || !existsSync(presentation.filePath)) {
    return Promise.resolve(presentation);
  }

  const alreadyQueued =
    coordinatorState.activeDeckId === presentation.id || coordinatorState.queuedDeckIds.includes(presentation.id);
  if (!alreadyQueued) {
    coordinatorState.queuedDeckIds.push(presentation.id);
    coordinatorState.totalDecks += 1;
  }

  return enqueuePptxRenderTask(async () => {
    const queueIdx = coordinatorState.queuedDeckIds.indexOf(presentation.id);
    if (queueIdx >= 0) coordinatorState.queuedDeckIds.splice(queueIdx, 1);

    coordinatorState.activeDeckId = presentation.id;
    coordinatorState.activeDeckTitle = presentation.title;
    coordinatorState.currentSlide = 0;
    coordinatorState.totalSlides = Math.max(presentation.slides.length, 0);
    emitProgress('rendering');

    let pollTimer: ReturnType<typeof setInterval> | null = null;
    const startedAt = Date.now();
    try {
      const renderDir = prepareDeckRenderDir(pptxRepo.getFilesDirectory(), presentation.id);
      pollTimer = setInterval(() => {
        const count = countRenderedImages(renderDir);
        if (count !== coordinatorState.currentSlide) {
          coordinatorState.currentSlide = count;
          emitProgress('rendering');
        }
      }, PROGRESS_POLL_INTERVAL_MS);

      const renderOptions = { forceRefreshCapabilities: Boolean(options.forceRefreshCapabilities) };
      const outcome =
        presentation.format === 'PDF'
          ? await renderPdfToSlideImagesUnlocked(presentation.filePath!, renderDir, renderOptions)
          : await renderPptxToSlideImagesUnlocked(presentation.filePath!, renderDir, renderOptions);

      const renderedAt = Date.now();
      const elapsedMs = renderedAt - startedAt;
      logger.info(
        { deckId: presentation.id, engine: outcome.engine, slideCount: outcome.slideCount, elapsedMs },
        'Renderização PPTX/PDF concluída',
      );
      const nextSlides =
        outcome.slideCount > 0
          ? mergeRenderedSlides(presentation.slides, presentation.id, outcome.slideCount, renderedAt)
          : presentation.slides.map(slide => ({ ...slide, imageUrl: undefined }));

      const updated = pptxRepo.savePresentation({
        ...presentation,
        slides: nextSlides,
        renderEngine: outcome.engine,
        renderWarning: outcome.warning,
        renderedAt,
      });

      coordinatorState.currentSlide = outcome.slideCount;
      coordinatorState.completedDecks += 1;
      emitProgress('completed');
      return updated;
    } catch (error: unknown) {
      const friendlyError = formatPptxIoError(error);
      logger.warn({ err: error, deckId: presentation.id }, 'Falha ao renderizar apresentação PPTX/PDF');
      coordinatorState.completedDecks += 1;
      emitProgress('failed', friendlyError);
      throw error;
    } finally {
      if (pollTimer) clearInterval(pollTimer);
      coordinatorState.activeDeckId = null;
      coordinatorState.activeDeckTitle = null;
      coordinatorState.currentSlide = 0;
      coordinatorState.totalSlides = 0;
      if (coordinatorState.queuedDeckIds.length === 0) {
        coordinatorState.completedDecks = 0;
        coordinatorState.totalDecks = 0;
        emitProgress('idle');
      }
    }
  });
}

/**
 * Enfileira renderização em lote em background (`pending` ou `all`) e retorna imediatamente os IDs enfileirados.
 *
 * @param pptxRepo - Repositório de apresentações PPTX/PDF.
 * @param mode - `'pending'` para novos/pendentes ou `'all'` para todo o acervo em disco.
 * @returns Lista de IDs enfileirados e total.
 */
export async function enqueuePptxBatchRerender(
  pptxRepo: PptxRepository,
  mode: 'pending' | 'all',
): Promise<{ queuedIds: string[]; total: number }> {
  const capabilities = await detectPptxRenderCapabilities(true);
  const rerenderOptions = {
    hasRealPptxRenderer: capabilities.preferredEngine !== TEXT_FALLBACK_ENGINE,
    hasRealPdfRenderer: capabilities.pdfRasterizer !== 'none',
  };

  const created = scanDiskForUntrackedDecks(pptxRepo);
  const createdIds = new Set(created.map(deck => deck.id));
  const existingTargets =
    mode === 'all'
      ? pptxRepo.listAll().filter(deck => deck.filePath && existsSync(deck.filePath) && !createdIds.has(deck.id))
      : findDecksNeedingRerender(pptxRepo, rerenderOptions).filter(deck => !createdIds.has(deck.id));
  const targets = [...created, ...existingTargets];

  for (const deck of targets) {
    void renderDeckSlidesCoordinated(pptxRepo, deck, { forceRefreshCapabilities: true }).catch((error: unknown) => {
      logger.warn({ err: error, deckId: deck.id }, 'Erro no item de lote PPTX/PDF');
    });
  }

  return { queuedIds: targets.map(deck => deck.id), total: targets.length };
}
