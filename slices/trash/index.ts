/**
 * @module slices/trash
 * @description Fatia vertical da Lixeira recuperável (`data/trash.json` e `.trash/`).
 *
 * ## Responsabilidades:
 * - Definir contratos Zod v4 para itens excluídos recuperáveis (`TrashItemSchema`, `TrashStoreSchema`).
 * - Armazenar e restaurar arquivos de backup com validação de caminho seguro (`TrashRepository`).
 * - Expor rotas REST `/api/trash/*` (`handleTrashRoutes`).
 *
 * ## Comunicação e Fronteiras:
 * - Consumida pelo roteador central do daemon e pela UI via `TrashModal`.
 */

export { handleTrashRoutes } from './daemon/routes/trash-router';
export { TrashRepository } from './daemon/trash-repository';
