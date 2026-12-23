/**
 * @module slices/holyrics-import
 * @description Fatia vertical para importação guiada e transparente de configurações e dados do Holyrics legado.
 *
 * ## Responsabilidades:
 * - Definir contratos Zod v4 para varredura, revisão de compatibilidade (`importable`, `partial`, `unsupported`) e relatório de aplicação.
 * - Descriptografar e ler arquivos `.hbac`, `.zip`, `*.hly`, `database.db`, `history.json`, `*.bib` e mídias sem dependências externas.
 * - Expor rotas REST `/api/holyrics-import/*` (`handleHolyricsImportRoutes`).
 * - Fornecer modal Slate Pro Studio (`HolyricsImportModal`) para o operador revisar o que pode ou não ser importado.
 *
 * ## Comunicação e Fronteiras:
 * - Consumida pelo roteador central do daemon e pela UI via `OperatorModalsStack` / `TopBarToolsMenu`.
 */

export { handleHolyricsImportRoutes } from './daemon/routes/holyrics-import-router';
