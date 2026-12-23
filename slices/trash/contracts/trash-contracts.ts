/**
 * @module slices/trash/contracts/trash-contracts
 * @description Contratos Zod v4 e tipos compartilhados da Lixeira recuperável (`trash.json`).
 */

import { z } from 'zod';

/** Tipos de itens recuperáveis armazenados na lixeira. */
const TrashItemKindSchema = z.enum(['MEDIA', 'DECK', 'FLOW']);
/** União tipada dos tipos de item da lixeira. */
export type TrashItemKind = z.infer<typeof TrashItemKindSchema>;

/** Item individual persistido na lixeira com metadados de restauração. */
export const TrashItemSchema = z.object({
  id: z.string().min(1),
  kind: TrashItemKindSchema,
  name: z.string().min(1),
  originalPath: z.string().optional(),
  backupFileName: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
  deletedAt: z.string().min(1),
});
/** Tipo inferido de um item individual da lixeira. */
export type TrashItem = z.infer<typeof TrashItemSchema>;

/** Documento raiz persistido em `data/trash.json`. */
export const TrashStoreSchema = z.object({
  version: z.literal(1),
  items: z.array(TrashItemSchema),
});
/** Tipo inferido do documento raiz da lixeira. */
export type TrashStore = z.infer<typeof TrashStoreSchema>;

/** Estado vazio padrão para inicialização segura de `trash.json`. */
export const EMPTY_TRASH_STORE: TrashStore = {
  version: 1,
  items: [],
};
