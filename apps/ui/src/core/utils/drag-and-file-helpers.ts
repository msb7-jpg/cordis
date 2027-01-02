/**
 * @module apps/ui/src/core/utils/drag-and-file-helpers
 * @description Utilitários puros compartilhados para detecção de arrasto interno do Cordis e exibição de nomes de arquivo.
 */

const INTERNAL_CORDIS_DRAG_TYPES = [
  'application/cordis-move-ids',
  'application/cordis-item',
  'application/cordis-items',
] as const;

/**
 * Separa o nome exibido de um arquivo e sua extensão (ex.: `.jpg`, `.mp4`, `.mp3`, `.pptx`) sem duplicá-la.
 *
 * @param displayName - Nome ou título exibido ao operador.
 * @param sourcePath - Caminho ou nome original do arquivo.
 * @param fallbackExtension - Extensão opcional sem ponto caso o caminho não traga uma.
 * @returns Objeto com `stem` (nome sem extensão duplicada) e `extension` (com ponto em minúsculas, ou `''`).
 */
export function splitDisplayFileName(
  displayName: string,
  sourcePath?: string,
  fallbackExtension?: string,
): { stem: string; extension: string } {
  const pathMatch = sourcePath?.match(/\.([a-z0-9]{1,8})$/i);
  const rawExt = pathMatch?.[1] ?? fallbackExtension ?? '';
  const extension = rawExt ? `.${rawExt.toLowerCase()}` : '';
  if (extension && displayName.toLowerCase().endsWith(extension)) {
    return { stem: displayName.slice(0, -extension.length), extension };
  }
  return { stem: displayName, extension };
}

/**
 * Indica se um evento de drag-and-drop originou de um card interno do Cordis (e não de arquivos do SO).
 *
 * @param dataTransfer - Objeto `DataTransfer` do evento de arrasto.
 * @returns Verdadeiro quando o payload contém um tipo MIME interno do Cordis.
 */
export function isInternalCordisDrag(dataTransfer: DataTransfer): boolean {
  return INTERNAL_CORDIS_DRAG_TYPES.some(mimeType => dataTransfer.types.includes(mimeType));
}
