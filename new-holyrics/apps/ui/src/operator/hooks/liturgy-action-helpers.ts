/**
 * @module ui/operator/hooks/liturgy-action-helpers
 * @description Funções auxiliares para exportação, criação e projeção de itens do roteiro litúrgico.
 */

import type { LiturgyFile, LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { mediaPlaybackStore } from '@slices/media/ui/store/media-playback-store';
import { stageService } from '@slices/stage/ui/services/stage-service';

/**
 * Exporta o roteiro litúrgico atual como arquivo JSON para download no navegador.
 *
 * @param liturgy - Arquivo de roteiro litúrgico carregado.
 */
export function downloadLiturgyFile(liturgy: LiturgyFile): void {
  const blob = new Blob([JSON.stringify(liturgy, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = (liturgy.title || 'roteiro-culto').toLowerCase().replace(/[^a-z0-9-_]+/gi, '-');
  anchor.href = url;
  anchor.download = `${safeName}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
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
  mediaPlaybackStore.loadAndPlayAudio({
    id: item.id,
    name: item.title,
    path: item.mediaSrc,
    type: 'AUDIO',
    sizeBytes: 0,
    mimeType: 'audio/mpeg',
    tags: ['roteiro'],
  });
}

/**
 * Inicia a contagem regressiva de um item `COUNTDOWN` do roteiro no monitor de palco e telão.
 *
 * @param item - Item de contagem regressiva do roteiro.
 */
export function startRoteiroCountdown(item: Extract<LiturgyItem, { type: 'COUNTDOWN' }>): void {
  void stageService.controlTimer({
    action: 'start',
    mode: 'DURATION',
    durationSeconds: item.targetDurationSeconds || 300,
    label: item.title,
    textBefore: item.description || 'Início em',
    projectOnScreen: true,
  });
}
