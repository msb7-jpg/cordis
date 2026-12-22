/**
 * @module slices/trash/ui/services/trash-service
 * @description Cliente HTTP tipado (Ky + Zod v4) para operações da Lixeira (`/api/trash/*`).
 */

import { z } from 'zod';
import { httpClient } from '@ui/core/network/http-client';
import { TrashItemSchema, type TrashItem } from '../../contracts/trash-contracts';

const EmptyTrashResponseSchema = z.object({ removedCount: z.number().int().nonnegative() });
const DeleteTrashResponseSchema = z.object({ deletedId: z.string() });

export const trashService = {
  /**
   * Lista os itens atualmente disponíveis para restauração na lixeira.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Lista de itens validados via Zod v4.
   */
  async listItems(signal?: AbortSignal): Promise<TrashItem[]> {
    return httpClient.get('/api/trash', {
      signal,
      schema: z.array(TrashItemSchema),
    });
  },

  /**
   * Restaura um item da lixeira para seu local original.
   *
   * @param itemId - Identificador do item na lixeira.
   * @returns Item restaurado.
   */
  async restoreItem(itemId: string): Promise<TrashItem> {
    return httpClient.post(`/api/trash/${encodeURIComponent(itemId)}/restore`, undefined, {
      schema: TrashItemSchema,
    });
  },

  /**
   * Exclui permanentemente um único item da lixeira.
   *
   * @param itemId - Identificador do item na lixeira.
   * @returns Confirmação contendo o ID excluído.
   */
  async removePermanently(itemId: string): Promise<{ deletedId: string }> {
    return httpClient.delete(`/api/trash/${encodeURIComponent(itemId)}`, {
      schema: DeleteTrashResponseSchema,
    });
  },

  /**
   * Esvazia completamente a lixeira removendo todos os itens e backups.
   *
   * @returns Quantidade de itens removidos.
   */
  async emptyTrash(): Promise<{ removedCount: number }> {
    return httpClient.post('/api/trash/empty', undefined, {
      schema: EmptyTrashResponseSchema,
    });
  },
};
