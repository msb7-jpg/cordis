/**
 * @module ui/operator/hooks/liturgy-action-helpers
 * @description Funções auxiliares para exportação, criação e projeção de itens do roteiro litúrgico.
 */

import type { ActionCommand } from '@cordis/core';
import { save } from '@tauri-apps/plugin-dialog';
import { toast } from 'sonner';
import { bibleService } from '@slices/bible/ui/services/bible-service';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { LiturgyFile, LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { parseNoteContentToSlides } from '@slices/liturgy/contracts/note-slide-helpers';
import { extractMediaIdFromSrc } from '@slices/media/ui/services/media-urls';
import { mediaPlaybackStore } from '@slices/media/ui/store/media-playback-store';
import { stageService } from '@slices/stage/ui/services/stage-service';
import type { MediaProjectInput } from './operator-projection-helpers';

interface TauriInternalsWindow {
  __TAURI_INTERNALS__?: {
    invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
  };
}

function getTauriInvoke(): ((cmd: string, args?: Record<string, unknown>) => Promise<unknown>) | null {
  if (typeof window === 'undefined') return null;
  const internals = (window as TauriInternalsWindow).__TAURI_INTERNALS__;
  return typeof internals?.invoke === 'function' ? internals.invoke : null;
}

function fallbackBrowserDownload(jsonText: string, fileName: string): void {
  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

/**
 * Exporta o roteiro litúrgico atual como JSON via diálogo nativo do sistema (Tauri)
 * ou download direto no navegador durante desenvolvimento web.
 *
 * @param liturgy - Arquivo de roteiro litúrgico carregado.
 */
export function downloadLiturgyFile(liturgy: LiturgyFile): void {
  const safeName = (liturgy.title || 'roteiro-culto').toLowerCase().replace(/[^a-z0-9-_]+/gi, '-');
  const fileName = `${safeName}.json`;
  const jsonText = JSON.stringify(liturgy, null, 2);
  const invoke = getTauriInvoke();

  if (!invoke) {
    fallbackBrowserDownload(jsonText, fileName);
    return;
  }

  void save({
    defaultPath: fileName,
    filters: [{ name: 'Roteiro Cordis (JSON)', extensions: ['json'] }],
  })
    .then(async selectedPath => {
      if (!selectedPath) return;
      await invoke('write_text_file', { path: selectedPath, content: jsonText });
      toast.success('Roteiro exportado com sucesso.');
    })
    .catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : 'Erro desconhecido ao salvar arquivo.';
      toast.error(`Não foi possível exportar o roteiro: ${detail}`);
    });
}

/**
 * Cria um novo roteiro litúrgico vazio pronto para persistência.
 *
 * @returns Estrutura inicial de `LiturgyFile`.
 */
export function createEmptyLiturgy(): LiturgyFile {
  return {
    id: `culto_${Date.now()}`,
    title: 'Novo Culto',
    date: new Date().toISOString().slice(0, 10),
    items: [],
    hooksEnabled: true,
  };
}

/**
 * Carrega e reproduz um item de áudio do roteiro litúrgico no player de áudio.
 *
 * @param item - Item de mídia do tipo `MEDIA` do roteiro.
 */
export function playRoteiroAudio(item: Extract<LiturgyItem, { type: 'MEDIA' }>): void {
  const realMediaId = extractMediaIdFromSrc(item.mediaSrc) ?? item.id;
  mediaPlaybackStore.loadAndPlayAudio({
    id: realMediaId,
    name: item.title,
    path: item.mediaSrc,
    type: 'AUDIO',
    scope: 'MEDIA',
    sizeBytes: 0,
    mimeType: 'audio/mpeg',
    tags: ['roteiro'],
  });
}

function startRoteiroCountdown(item: Extract<LiturgyItem, { type: 'COUNTDOWN' }>): void {
  void stageService.controlTimer({
    action: 'start',
    mode: 'DURATION',
    durationSeconds: item.targetDurationSeconds || 300,
    label: item.title,
    textBefore: item.description || 'Início em',
    projectOnScreen: true,
  });
}

interface ProjectRoteiroDeps {
  dispatch: (cmd: ActionCommand) => void;
  handleProjectMediaFullscreen: (media: MediaProjectInput) => void;
  handleProjectSongById: (songId: string) => Promise<void>;
  handleChangeDualVersion: (nextDualVersion: string | null) => Promise<void>;
  handleSelectBible: (lookup: BibleLookupResponse) => void;
  handleProjectBibleVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
  handleSelectTextNote: (item: Extract<LiturgyItem, { type: 'TEXT' }>) => void;
  openPptxModal: () => void;
}

function projectRoteiroMedia(item: Extract<LiturgyItem, { type: 'MEDIA' }>, deps: ProjectRoteiroDeps): void {
  if (item.mediaType === 'AUDIO') {
    playRoteiroAudio(item);
    return;
  }
  deps.handleProjectMediaFullscreen({
    id: item.id,
    title: item.title,
    mediaSrc: item.mediaSrc,
    mediaType: item.mediaType,
  });
}

function projectRoteiroBible(item: Extract<LiturgyItem, { type: 'BIBLE' }>, deps: ProjectRoteiroDeps): void {
  void bibleService
    .lookup(item.reference, item.version || 'ACF', undefined, item.dualVersion)
    .then(lookup => {
      if (!lookup) return;
      void deps.handleChangeDualVersion(item.dualVersion || null);
      deps.handleSelectBible(lookup);
      deps.handleProjectBibleVerse(lookup, 0);
    })
    .catch(() => undefined);
}

function projectRoteiroText(item: Extract<LiturgyItem, { type: 'TEXT' }>, deps: ProjectRoteiroDeps): void {
  const slides = parseNoteContentToSlides(item.content);
  const firstSlide = slides[0];
  deps.handleSelectTextNote(item);
  if (!firstSlide) return;
  deps.dispatch({
    type: 'PRESENT_ITEM',
    itemId: item.id,
    mode: 'TEXT',
    foreground: {
      title: item.title,
      content: firstSlide.content,
      slides,
      slideIndex: 0,
      totalSlides: slides.length,
    },
  });
}

/**
 * Executa a ação de projeção adequada para qualquer variante polimórfica de `LiturgyItem`.
 *
 * @param item - Item selecionado no roteiro.
 * @param deps - Callbacks de despacho e navegação do operador.
 */
export function projectRoteiroItem(item: LiturgyItem, deps: ProjectRoteiroDeps): void {
  switch (item.type) {
    case 'MEDIA':
      projectRoteiroMedia(item, deps);
      return;
    case 'SONG':
      void deps.handleProjectSongById(item.songId);
      return;
    case 'BIBLE':
      projectRoteiroBible(item, deps);
      return;
    case 'PPTX':
      deps.openPptxModal();
      return;
    case 'TEXT':
      projectRoteiroText(item, deps);
      return;
    case 'COUNTDOWN':
      startRoteiroCountdown(item);
      return;
  }
}

/**
 * Atualiza ou insere uma anotação de texto na lista de itens de um roteiro.
 *
 * @param liturgy - Roteiro atual carregado.
 * @param noteItem - Anotação criada ou editada.
 * @returns Novo documento `LiturgyFile` com a anotação atualizada.
 */
export function upsertTextNoteInLiturgy(
  liturgy: LiturgyFile,
  noteItem: Extract<LiturgyItem, { type: 'TEXT' }>,
): LiturgyFile {
  const exists = liturgy.items.some(existing => existing.id === noteItem.id);
  const items = exists
    ? liturgy.items.map(existing => (existing.id === noteItem.id ? noteItem : existing))
    : [...liturgy.items, noteItem];
  return { ...liturgy, items };
}
