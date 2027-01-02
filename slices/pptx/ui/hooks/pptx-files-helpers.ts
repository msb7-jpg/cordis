/**
 * @module slices/pptx/ui/hooks/pptx-files-helpers
 * @description Funções puras auxiliares de filtragem, pastas e ingestão de arquivos PPTX/PDF.
 */

import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { comparePptxDecks, comparePptxNames } from '../../contracts/pptx-sort-helpers';
import type { FolderPreviewEntry } from '@slices/media/ui/types/folder-preview-types';
import { pptxService, encodeFileToBase64 } from '../services/pptx-service';
import { renderPdfFileToPresentation } from '../utils/pdf-renderer';

type MovePayloadKind = 'PPTX' | 'MEDIA';

/**
 * Ingere um único arquivo `.pptx` ou `.pdf`, renderizando páginas PDF quando possível.
 *
 * @param file - Arquivo selecionado pelo operador.
 * @param currentFolder - Subpasta atual no painel.
 * @returns Apresentação persistida no repositório.
 */
export async function ingestSinglePptxFile(file: File, currentFolder: string): Promise<PptxPresentation> {
  const base64Data = await encodeFileToBase64(file);
  const folder = currentFolder || undefined;
  if (file.name.toLowerCase().endsWith('.pdf')) {
    try {
      const rendered = await renderPdfFileToPresentation(file, folder);
      return await pptxService.ingestPresentation(rendered, base64Data);
    } catch {
      return await pptxService.ingestFile(file.name, base64Data, folder);
    }
  }
  return pptxService.ingestFile(file.name, base64Data, folder);
}

/**
 * Retorna subpastas filhas diretas da pasta atual.
 *
 * @param folders - Lista completa de caminhos relativos de pastas.
 * @param currentFolder - Pasta atualmente selecionada (`''` para raiz).
 * @returns Lista ordenada de subpastas imediatas.
 */
export function computeImmediateChildFolders(folders: string[], currentFolder: string): string[] {
  const prefix = currentFolder ? `${currentFolder}/` : '';
  const children = new Set<string>();
  for (const folder of folders) {
    if (!folder.startsWith(prefix)) continue;
    const rest = folder.slice(prefix.length);
    if (rest && !rest.includes('/')) children.add(folder);
  }
  return Array.from(children).sort(comparePptxNames);
}

/**
 * Filtra apresentações pela pasta atual ou consulta textual.
 *
 * @param decks - Catálogo completo de apresentações.
 * @param currentFolder - Pasta ativa.
 * @param searchQuery - Texto de busca.
 * @returns Apresentações correspondentes.
 */
export function filterPptxDecks(
  decks: PptxPresentation[],
  currentFolder: string,
  searchQuery: string,
): PptxPresentation[] {
  const query = searchQuery.toLowerCase();
  return decks
    .filter(deck => {
      const deckFolder = deck.folder || '';
      if (!query && deckFolder !== currentFolder) return false;
      return !query || deck.title.toLowerCase().includes(query) || deck.filename.toLowerCase().includes(query);
    })
    .sort(comparePptxDecks);
}

/**
 * Extrai IDs de apresentações PPTX de um payload de drag-and-drop `application/cordis-move-ids`.
 *
 * @param rawMove - String JSON do DataTransfer.
 * @returns Lista de IDs ou null se payload inválido.
 */
export function parsePptxMoveIds(rawMove: string): string[] | null {
  if (!rawMove) return null;
  try {
    const parsed = JSON.parse(rawMove) as { kind?: MovePayloadKind; ids?: string[] };
    if (parsed.kind === 'PPTX' && Array.isArray(parsed.ids) && parsed.ids.length > 0) {
      return parsed.ids;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Coleta contagem e até 3 miniaturas de capas para uma pasta de apresentações (incluindo subpastas).
 *
 * @param decks - Catálogo completo de apresentações.
 * @param folderPath - Caminho relativo da pasta.
 * @returns Total de apresentações dentro da pasta e até 3 previews de slide.
 */
export function collectPptxFolderPreviews(
  decks: PptxPresentation[],
  folderPath: string,
): { itemCount: number; previews: FolderPreviewEntry[] } {
  const prefix = `${folderPath}/`;
  const matched = decks.filter(deck => {
    const deckFolder = deck.folder || '';
    return deckFolder === folderPath || deckFolder.startsWith(prefix);
  });

  const previews: FolderPreviewEntry[] = matched.slice(0, 3).map(deck => ({
    key: deck.id,
    kind: 'slide',
    src: deck.slides[0]?.imageUrl,
  }));

  return { itemCount: matched.length, previews };
}
