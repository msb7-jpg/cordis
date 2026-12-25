/**
 * @module slices/pptx/ui/hooks/pptx-files-actions
 * @description Ações interativas com diálogos do Design System para CRUD de pastas e apresentações PPTX/PDF.
 */

import { confirmDialog, promptDialog } from '@ui/core/dialog/dialog-store';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { pptxService } from '../services/pptx-service';

/**
 * Solicita o nome de uma nova pasta e cria no servidor.
 *
 * @param currentFolder - Caminho da pasta atual aberta.
 * @returns `true` quando a pasta foi criada.
 */
export async function promptCreatePptxFolder(currentFolder: string): Promise<boolean> {
  const name = await promptDialog({
    title: 'Nova Pasta',
    label: 'Nome da nova pasta',
    placeholder: 'Ex: Sermões 2026',
    confirmLabel: 'Criar Pasta',
  });
  if (!name?.trim()) return false;
  await pptxService.createFolder(currentFolder ? `${currentFolder}/${name.trim()}` : name.trim());
  return true;
}

/**
 * Solicita um novo título para a apresentação PPTX/PDF e renomeia no servidor.
 *
 * @param deck - Apresentação alvo.
 * @returns `true` quando o título foi alterado.
 */
export async function promptRenamePptxDeck(deck: PptxPresentation): Promise<boolean> {
  const nextTitle = await promptDialog({
    title: 'Renomear Apresentação',
    label: 'Novo nome da apresentação',
    defaultValue: deck.title,
    confirmLabel: 'Renomear',
  });
  if (!nextTitle?.trim() || nextTitle.trim() === deck.title) return false;
  await pptxService.renamePresentation(deck.id, nextTitle.trim());
  return true;
}

/**
 * Solicita um novo nome para a pasta PPTX/PDF e devolve o novo nome se confirmado.
 *
 * @param folderPath - Caminho atual da pasta.
 * @returns Novo nome salvo ou `null` se cancelado/inalterado.
 */
export async function promptRenamePptxFolder(folderPath: string): Promise<string | null> {
  const base = folderPath.split('/').pop() || folderPath;
  const nextName = await promptDialog({
    title: 'Renomear Pasta',
    label: 'Novo nome da pasta',
    defaultValue: base,
    confirmLabel: 'Renomear',
  });
  if (!nextName?.trim() || nextName.trim() === base) return null;
  await pptxService.renameFolder(folderPath, nextName.trim());
  return nextName.trim();
}

/**
 * Confirma e remove uma pasta PPTX/PDF e todo o seu conteúdo.
 *
 * @param folderPath - Caminho da pasta a excluir.
 * @returns `true` quando a exclusão foi realizada.
 */
export async function confirmDeletePptxFolder(folderPath: string): Promise<boolean> {
  const confirmed = await confirmDialog({
    title: 'Remover Pasta',
    description: `Remover a pasta "${folderPath}" e todo o seu conteúdo? Esta ação não pode ser desfeita.`,
    confirmLabel: 'Remover Pasta',
    destructive: true,
  });
  if (!confirmed) return false;
  await pptxService.deleteFolder(folderPath);
  return true;
}

/**
 * Exclui uma ou mais apresentações solicitando confirmação quando houver lote.
 *
 * @param ids - IDs selecionados para exclusão.
 * @returns `true` quando a operação foi executada.
 */
export async function deletePptxBatchWithConfirm(ids: string[]): Promise<boolean> {
  const firstId = ids[0];
  if (!firstId) return false;
  const confirmed = await confirmDialog({
    title: ids.length > 1 ? 'Excluir Apresentações' : 'Excluir Apresentação',
    description:
      ids.length > 1
        ? `Excluir ${ids.length} apresentações selecionadas? Esta ação não pode ser desfeita.`
        : 'Excluir a apresentação selecionada? Esta ação não pode ser desfeita.',
    confirmLabel: 'Excluir',
    destructive: true,
  });
  if (!confirmed) return false;
  if (ids.length === 1) await pptxService.deletePresentation(firstId);
  else await pptxService.deleteBatch(ids);
  return true;
}
