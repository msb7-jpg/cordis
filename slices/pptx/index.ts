/**
 * @module slices/pptx
 * @description Fatia de Apresentações PowerPoint (PPTX) e PDF sem dependência do Microsoft Office (RF-21).
 *
 * ## Responsabilidades:
 * - Leitura e extração de slides de arquivos `.pptx` em memória usando streaming ZIP (`fflate`) e `fast-xml-parser`.
 * - Persistência de apresentações e subpastas isoladas em `assets/media/files/`.
 *
 * ## Comunicação e Fronteiras:
 * - **Dispara:** Comandos `PRESENT_ITEM` carregando as lâminas de apresentação no `@cordis/core`.
 * - **Consome:** Arquivos locais carregados pelo operador.
 * - **Exporta para Daemon:** `PptxRepository` e `handlePptxRoutes`.
 */

export { PptxRepository } from './daemon/pptx-repository';
export { handlePptxRoutes } from './daemon/routes/pptx-router';
