/**
 * @module slices/automation/contracts/lumikit-contracts
 * @description Esquemas Zod v4, constantes e tipos para integração com o WebRemote HTTP do Lumikit SHOW (cenas, ícones RLE e blackout).
 */

import { z } from 'zod';

/**
 * Rótulos alfanuméricos reais dos 16 slots de cena do Lumikit SHOW RC (`ALPHANUMERIC`).
 */
const LUMIKIT_SCENE_KEYS = [
  'A',
  'S',
  'D',
  'F',
  'G',
  'H',
  'J',
  'K',
  'L',
  'Z',
  'X',
  'C',
  'V',
  'B',
  'N',
  'M',
] as const;

/**
 * Nomes especiais de páginas exibidos pelo Lumikit SHOW RC (`PAGE_SPECIALS`).
 */
const LUMIKIT_PAGE_SPECIALS: Readonly<Record<number, string>> = {
  10: 'S1',
  11: 'S2',
  12: 'S3',
  13: 'S4',
  14: 'S5',
  15: 'S6',
  16: 'S7',
  17: 'S8',
  18: 'S9',
  19: 'S10',
};

/**
 * Retorna a tecla de atalho correspondente ao índice de cena (0–15) no Lumikit SHOW.
 *
 * @param sceneIndex - Índice base-0 da cena.
 * @returns Letra da grade (`A`, `S`, `D`, ...) ou número 1-indexed se fora do intervalo.
 */
export function getLumikitSceneKey(sceneIndex: number): string {
  return LUMIKIT_SCENE_KEYS[sceneIndex] ?? String(sceneIndex + 1);
}

/**
 * Retorna o rótulo amigável de uma página do Lumikit SHOW (base-0).
 *
 * @param pageIndex - Índice base-0 da página.
 * @returns Nome especial (`S1`..`S10`) ou índice 1-indexed.
 */
export function getLumikitPageName(pageIndex: number): string {
  return LUMIKIT_PAGE_SPECIALS[pageIndex] ?? String(pageIndex + 1);
}

/** Schema Zod para configuração de conexão com o WebRemote HTTP do Lumikit SHOW. */
export const LumikitConnectionConfigSchema = z.object({
  host: z.string().default('localhost'),
  port: z.number().int().min(1).max(65535).default(5000),
});

/** Configuração de conexão com o WebRemote HTTP do Lumikit SHOW. */
export type LumikitConnectionConfig = z.infer<typeof LumikitConnectionConfigSchema>;

/** Schema Zod para cor RGB retornada pelo WebRemote do Lumikit SHOW. */
const LumikitColorSchema = z.object({
  r: z.number().int().min(0).max(255),
  g: z.number().int().min(0).max(255),
  b: z.number().int().min(0).max(255),
});

/** Cor RGB de uma cena no Lumikit SHOW. */
export type LumikitColor = z.infer<typeof LumikitColorSchema>;

/** Schema Zod para uma cena individual retornada pelo endpoint `edmx_get_scenes_status`. */
export const LumikitSceneSchema = z.object({
  page: z.number().int().min(0).max(99),
  scene: z.number().int().min(0).max(15),
  name: z.string(),
  color: LumikitColorSchema.optional(),
  hexColor: z.string().optional(),
  textColor: z.string().optional(),
  iconRle: z.string().optional(),
  active: z.boolean().default(false),
});

/** Cena individual do Lumikit SHOW com nome, cor, ícone RLE opcional e estado ativo. */
export type LumikitScene = z.infer<typeof LumikitSceneSchema>;

/** Tipos de operação suportados por um nó `ACTION_LUMIKIT`. */
const LumikitActionTypeSchema = z.enum(['CHANGE_SCENE', 'SET_BLACKOUT']);

/** Tipo de operação suportada por um nó `ACTION_LUMIKIT`. */
export type LumikitActionType = z.infer<typeof LumikitActionTypeSchema>;

/** Schema Zod para carga de configuração de nó de ação Lumikit SHOW (`ACTION_LUMIKIT`). */
export const ActionLumikitPayloadSchema = z.object({
  action: LumikitActionTypeSchema.default('CHANGE_SCENE'),
  page: z.number().int().min(0).max(99).default(0),
  scene: z.number().int().min(0).max(15).default(0),
  sceneName: z.string().optional(),
  sceneColor: z.string().optional(),
  sceneIconRle: z.string().optional(),
  blackout: z.boolean().optional(),
  timeoutMs: z.number().int().min(50).max(10000).default(1000),
});

/** Carga de configuração de um nó `ACTION_LUMIKIT`. */
export type ActionLumikitPayload = z.infer<typeof ActionLumikitPayloadSchema>;
