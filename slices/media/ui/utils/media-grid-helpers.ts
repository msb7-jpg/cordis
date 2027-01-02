/**
 * @module slices/media/ui/hooks/media-grid-helpers
 * @description Funções puras auxiliares de filtragem, agrupamento em linhas e drag-and-drop da grade de mídias.
 */

import type { MediaItem, MediaType } from '../../contracts/media-contracts';
import type { FolderPreviewEntry } from '../types/folder-preview-types';
import { getMediaThumbUrl } from '../services/media-urls';

/** Filtro de visualização aceito pela grade de mídias. */
export type MediaGridFilterType = MediaType | 'ALL' | 'VISUAL';

type MovePayloadKind = 'PPTX' | 'MEDIA';

/**
 * Retorna subpastas filhas imediatas da pasta atualmente selecionada.
 *
 * @param folders - Lista completa de caminhos relativos de pastas.
 * @param currentFolder - Pasta ativa (`''` para raiz).
 * @returns Lista ordenada de subpastas filhas diretas.
 */
export function computeMediaChildFolders(folders: string[], currentFolder: string): string[] {
  const prefix = currentFolder ? `${currentFolder}/` : '';
  const children = new Set<string>();
  for (const folder of folders) {
    if (!folder.startsWith(prefix)) continue;
    const rest = folder.slice(prefix.length);
    if (rest && !rest.includes('/')) children.add(folder);
  }
  return Array.from(children).sort();
}

function matchesMediaType(item: MediaItem, selectedType: MediaGridFilterType): boolean {
  if (selectedType === 'VISUAL' || selectedType === 'ALL') {
    return item.type !== 'AUDIO';
  }
  return item.type === selectedType;
}

function matchesMediaSearch(item: MediaItem, queryLower: string): boolean {
  if (!queryLower) return true;
  if (item.name.toLowerCase().includes(queryLower)) return true;
  return item.tags.some(tag => tag.toLowerCase().includes(queryLower));
}

/**
 * Filtra itens de mídia por pasta atual, categoria selecionada e busca textual.
 *
 * @param mediaList - Catálogo completo carregado.
 * @param searchQuery - Texto de busca.
 * @param selectedType - Categoria ou filtro visual selecionado.
 * @param currentFolder - Subpasta atual.
 * @returns Lista filtrada de itens de mídia.
 */
export function filterMediaCatalog(
  mediaList: MediaItem[],
  searchQuery: string,
  selectedType: MediaGridFilterType,
  currentFolder: string,
): MediaItem[] {
  const queryLower = searchQuery.toLowerCase();
  return mediaList.filter(item => {
    const itemFolder = item.folder || '';
    if (!queryLower && itemFolder !== currentFolder) return false;
    return matchesMediaType(item, selectedType) && matchesMediaSearch(item, queryLower);
  });
}

/**
 * Agrupa itens de mídia em pares para renderização virtualizada em 2 colunas.
 *
 * @param items - Lista linear de itens filtrados.
 * @returns Matriz de linhas com até 2 itens por linha.
 */
export function chunkMediaRows(items: MediaItem[]): MediaItem[][] {
  const pairs: MediaItem[][] = [];
  for (let index = 0; index < items.length; index += 2) {
    pairs.push(items.slice(index, index + 2));
  }
  return pairs;
}

/**
 * Extrai IDs de mídia de um payload JSON de drag-and-drop `application/cordis-move-ids`.
 *
 * @param rawMove - String serializada do DataTransfer.
 * @returns Lista de IDs ou null caso inválido.
 */
export function parseMediaMoveIds(rawMove: string): string[] | null {
  if (!rawMove) return null;
  try {
    const parsed = JSON.parse(rawMove) as { kind?: MovePayloadKind; ids?: string[] };
    if (parsed.kind === 'MEDIA' && Array.isArray(parsed.ids) && parsed.ids.length > 0) {
      return parsed.ids;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Retorna a string `accept` do input de upload conforme a categoria ativa.
 *
 * @param selectedType - Categoria ou filtro ativo.
 * @returns Valor para o atributo HTML `accept`.
 */
export function resolveMediaAcceptTypes(selectedType: MediaGridFilterType): string {
  if (selectedType === 'AUDIO') return 'audio/*';
  if (selectedType === 'IMAGE') return 'image/*';
  if (selectedType === 'VIDEO') return 'video/*';
  return 'image/*,video/*';
}

/**
 * Coleta contagem e até 3 miniaturas para uma pasta (incluindo subpastas) conforme o filtro ativo.
 *
 * @param mediaList - Catálogo completo carregado.
 * @param folderPath - Caminho relativo da pasta.
 * @param selectedType - Categoria ou filtro visual ativo.
 * @returns Total de itens correspondentes e lista de até 3 previews.
 */
export function collectMediaFolderPreviews(
  mediaList: MediaItem[],
  folderPath: string,
  selectedType: MediaGridFilterType,
): { itemCount: number; previews: FolderPreviewEntry[] } {
  const prefix = `${folderPath}/`;
  const matched = mediaList.filter(item => {
    const itemFolder = item.folder || '';
    const isInside = itemFolder === folderPath || itemFolder.startsWith(prefix);
    return isInside && matchesMediaType(item, selectedType);
  });

  const previews: FolderPreviewEntry[] = matched.slice(0, 3).map(item => {
    if (item.type === 'AUDIO') {
      return { key: item.id, kind: 'audio' };
    }
    return { key: item.id, kind: 'image', src: getMediaThumbUrl(item.id) };
  });

  return { itemCount: matched.length, previews };
}
