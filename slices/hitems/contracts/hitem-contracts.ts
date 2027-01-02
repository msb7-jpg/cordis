/**
 * @module slices/hitems/contracts/hitem-contracts
 * @description Contratos polimórficos de itens de apresentação litúrgica (HItems).
 *
 * ## Responsabilidades:
 * - Modelar tipos de itens projetáveis suportados pela liturgia (Música, Versículo, Mídia, Apresentação PPTX, Texto Avulso, Contagem).
 * - Prover Schemas Zod v4 discriminados para validação isomórfica (UI e Daemon).
 * - Padronizar metadados de apresentação e badges de exibição.
 */

import { z } from 'zod';

const HItemSongSchema = z.object({
  id: z.string(),
  type: z.literal('SONG'),
  title: z.string(),
  songId: z.string(),
  artist: z.string().optional(),
  arrangement: z.array(z.string()).optional(),
  backgroundOverride: z.string().optional(),
  backgroundOverrideType: z.enum(['color', 'image', 'video']).optional(),
});

const HItemBibleSchema = z.object({
  id: z.string(),
  type: z.literal('BIBLE'),
  title: z.string(),
  reference: z.string(),
  version: z.string().default('ACF'),
  dualVersion: z.string().optional(),
});

const HItemMediaSchema = z.object({
  id: z.string(),
  type: z.literal('MEDIA'),
  title: z.string(),
  mediaSrc: z.string(),
  mediaType: z.enum(['IMAGE', 'VIDEO', 'AUDIO']).default('IMAGE'),
  autoAdvance: z.boolean().optional(),
  durationSeconds: z.number().optional(),
});

const HItemPptxSchema = z.object({
  id: z.string(),
  type: z.literal('PPTX'),
  title: z.string(),
  fileSrc: z.string(),
  slidesCount: z.number().optional(),
});

const HItemTextSchema = z.object({
  id: z.string(),
  type: z.literal('TEXT'),
  title: z.string(),
  content: z.array(z.string()),
  category: z.enum(['ANNOUNCEMENT', 'PASTORAL_NOTE', 'ALERT', 'FREE_TEXT']).default('ANNOUNCEMENT'),
});

const HItemCountdownSchema = z.object({
  id: z.string(),
  type: z.literal('COUNTDOWN'),
  title: z.string(),
  targetDurationSeconds: z.number().default(300),
  targetTime: z.string().optional(),
  description: z.string().optional(),
});

/**
 * União discriminada completa de itens litúrgicos polimórficos.
 */
export const HItemSchema = z.discriminatedUnion('type', [
  HItemSongSchema,
  HItemBibleSchema,
  HItemMediaSchema,
  HItemPptxSchema,
  HItemTextSchema,
  HItemCountdownSchema,
]);

/**
 * Tipo inferido de um item litúrgico polimórfico validado pelo `HItemSchema`.
 */
export type HItem = z.infer<typeof HItemSchema>;

/**
 * Camada de fundo resolvida para projeção de um louvor.
 */
export type ResolvedSongBackground =
  | { type: 'color'; source: string }
  | { type: 'image'; source: string }
  | { type: 'video'; source: string; loop?: boolean; muted?: boolean };

/**
 * Resolve o fundo efetivo de um louvor priorizando `backgroundOverride` do roteiro sobre o fundo padrão da música.
 *
 * @param override - Fonte opcional definida no item `SONG` do roteiro (URL de mídia ou cor hex).
 * @param overrideType - Tipo opcional explícito do fundo de override (`color`, `image`, `video`).
 * @param fallback - Fundo padrão cadastrado na música.
 * @returns Camada de fundo resolvida ou `undefined` para usar o tema global.
 */
export function resolveSongBackgroundOverride(
  override?: string,
  overrideType?: 'color' | 'image' | 'video',
  fallback?: ResolvedSongBackground,
): ResolvedSongBackground | undefined {
  const trimmed = override?.trim();
  if (!trimmed) return fallback;
  if (overrideType === 'color' || trimmed.startsWith('#')) {
    return { type: 'color', source: trimmed };
  }
  if (overrideType === 'video' || /\.(mp4|webm|mov|mkv)(\?|$)/i.test(trimmed)) {
    return { type: 'video', source: trimmed, loop: true, muted: true };
  }
  return { type: 'image', source: trimmed };
}
