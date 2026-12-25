/**
 * @module slices/liturgy/ui/utils/liturgy-duplicate-guard
 * @description Detecção de duplicatas e confirmação interativa antes de reinserir itens existentes no roteiro.
 */

import { confirmDialog } from '@ui/core/dialog/dialog-store';
import type { LiturgyItem } from '../../contracts/liturgy-schema';

function normalizeBibleKey(item: Extract<LiturgyItem, { type: 'BIBLE' }>): string {
  const ref = item.reference.trim().toLowerCase();
  const ver = (item.version || 'ACF').toUpperCase();
  const dual = (item.dualVersion || '').toUpperCase();
  return `${ref}|${ver}|${dual}`;
}

function isSameLiturgyContent(existing: LiturgyItem, candidate: LiturgyItem): boolean {
  if (existing.type !== candidate.type) return false;
  if (existing.type === 'SONG' && candidate.type === 'SONG') return existing.songId === candidate.songId;
  if (existing.type === 'BIBLE' && candidate.type === 'BIBLE') {
    return normalizeBibleKey(existing) === normalizeBibleKey(candidate);
  }
  if (existing.type === 'MEDIA' && candidate.type === 'MEDIA') return existing.mediaSrc === candidate.mediaSrc;
  if (existing.type === 'PPTX' && candidate.type === 'PPTX') return existing.fileSrc === candidate.fileSrc;
  return false;
}

/**
 * Localiza um item já existente no roteiro com a mesma chave natural do candidato.
 *
 * @param items - Itens atuais do roteiro.
 * @param candidate - Novo item a adicionar ou soltar via Drag & Drop.
 * @returns Primeiro item duplicado encontrado ou `null`.
 */
export function findDuplicateLiturgyItem(items: readonly LiturgyItem[], candidate: LiturgyItem): LiturgyItem | null {
  return items.find(existing => isSameLiturgyContent(existing, candidate)) ?? null;
}

/**
 * Solicita confirmação ao operador quando o candidato já estiver presente no roteiro.
 *
 * @param items - Itens atuais do roteiro.
 * @param candidate - Novo item a adicionar.
 * @returns `true` quando deve prosseguir com a inserção.
 */
export async function confirmAddLiturgyItem(items: readonly LiturgyItem[], candidate: LiturgyItem): Promise<boolean> {
  const duplicate = findDuplicateLiturgyItem(items, candidate);
  if (!duplicate) return true;
  return confirmDialog({
    title: 'Item já está no roteiro',
    description: `"${duplicate.title}" já foi adicionado ao roteiro de culto. Deseja adicionar mesmo assim?`,
    confirmLabel: 'Adicionar mesmo assim',
  });
}

/**
 * Filtra itens de um lote que duplicam entradas já existentes e pergunta uma única vez se houver colisão.
 *
 * @param items - Itens atuais do roteiro.
 * @param candidates - Novos itens recebidos via Drag & Drop em lote.
 * @returns `true` quando deve inserir o lote.
 */
export async function confirmAddLiturgyBatch(
  items: readonly LiturgyItem[],
  candidates: readonly LiturgyItem[],
): Promise<boolean> {
  const duplicate = candidates.map(candidate => findDuplicateLiturgyItem(items, candidate)).find(Boolean);
  if (!duplicate) return true;
  return confirmDialog({
    title: 'Itens já estão no roteiro',
    description: `Pelo menos um item ("${duplicate.title}") já está no roteiro. Deseja adicionar mesmo assim?`,
    confirmLabel: 'Adicionar mesmo assim',
  });
}

/**
 * Executa `onConfirmed` imediatamente quando não há duplicata ou após confirmação do operador.
 *
 * @param items - Itens atuais do roteiro.
 * @param candidate - Novo item candidato.
 * @param onConfirmed - Callback disparado quando a inserção for aprovada.
 */
export function runAfterDuplicateConfirm(
  items: readonly LiturgyItem[],
  candidate: LiturgyItem,
  onConfirmed: () => void,
): void {
  void confirmAddLiturgyItem(items, candidate).then(allowed => {
    if (allowed) onConfirmed();
  });
}
