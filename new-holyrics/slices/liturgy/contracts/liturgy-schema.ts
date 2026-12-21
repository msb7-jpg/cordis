/**
 * @module slices/liturgy/contracts/liturgy-schema
 * @description Esquemas Zod v4 e contratos canônicos para roteiro litúrgico (`culto.json`).
 */

import { z } from 'zod';
import { HItemSchema, type HItem } from '@slices/hitems';

/**
 * Re-exportação do esquema polimórfico de item litúrgico.
 */
export const LiturgyItemSchema = HItemSchema;

/**
 * Item polimórfico pertencente a um roteiro litúrgico.
 */
export type LiturgyItem = HItem;

const LiturgyThemeSchema = z.object({
  defaultBackground: z.string().optional(),
  fontFamily: z.string().default('Inter'),
  textColor: z.string().default('#FFFFFF'),
  textShadow: z.string().optional(),
});

/**
 * Esquema completo do arquivo declarativo de culto (`culto.json`).
 */
export const LiturgyFileSchema = z.object({
  $schema: z.string().optional(),
  id: z.string(),
  title: z.string(),
  date: z.string(),
  theme: LiturgyThemeSchema.optional(),
  items: z.array(LiturgyItemSchema),
  hooksEnabled: z.boolean().default(true),
});

/**
 * Documento completo de roteiro de culto persistido em `culto.json`.
 */
export type LiturgyFile = z.infer<typeof LiturgyFileSchema>;

/**
 * Schema para reordenação de itens por Drag & Drop.
 */
export const ReorderLiturgyPayloadSchema = z.object({
  itemIds: z.array(z.string()),
});

/**
 * Schema para projeção rápida de texto avulso (RF-22A: Quick Text).
 */
export const QuickTextPayloadSchema = z.object({
  title: z.string().default('Aviso Rápido'),
  text: z.string().min(1, 'O texto da projeção não pode ser vazio'),
  category: z.enum(['ANNOUNCEMENT', 'PASTORAL_NOTE', 'ALERT', 'FREE_TEXT']).default('FREE_TEXT'),
  broadcastOnly: z.boolean().default(false),
  addToLiturgy: z.boolean().default(false),
});

/**
 * Payload tipado para projeção rápida de texto livre (Quick Text).
 */
export type QuickTextPayload = z.infer<typeof QuickTextPayloadSchema>;
