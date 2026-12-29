/**
 * @module slices/shader-studio/contracts/shader-studio-contracts
 * @description Contratos Zod v4 para famílias, presets fiéis aos motores de referência e exportação `.webm`.
 */

import { z } from 'zod';

/** Famílias de shaders suportadas na v1 do Estúdio de Fundos. */
const ShaderFamilySchema = z.enum(['volumetric', 'chromatic-flame', 'organic-gradient']);

/** Família de shader selecionada no Estúdio. */
export type ShaderFamily = z.infer<typeof ShaderFamilySchema>;

/** Resolução de exportação `.webm`. */
const ExportResolutionSchema = z.enum(['720p', '1080p']);

/** Resolução de vídeo `.webm`. */
export type ExportResolution = z.infer<typeof ExportResolutionSchema>;

/** Cor RGB normalizada `[0..1, 0..1, 0..1]`. */
const NormalizedColorSchema = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1), z.number().min(0).max(1)]);

/** Parâmetros físicos fiéis ao motor `Chromatic Flame Projection Studio`. */
const ChromaticFlameParamsSchema = z.object({
  riseSpeed: z.number(),
  turbulence: z.number(),
  textureDetail: z.number(),
  silkiness: z.number(),
  wind: z.number(),
  sway: z.number(),
  flicker: z.number(),
  spread: z.number(),
  height: z.number(),
  floorY: z.number(),
  density: z.number(),
  coreHeat: z.number(),
  floorReflect: z.number(),
  colTip: NormalizedColorSchema,
  colorShift: z.number(),
  saturation: z.number(),
  bloom: z.number(),
  exposure: z.number(),
  contrast: z.number(),
  sparkDensity: z.number(),
  sparkSpeed: z.number(),
  bokehAmount: z.number(),
});

/** Parâmetros ajustáveis compartilhados pelas 3 famílias de shaders. */
const ShaderPresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  family: ShaderFamilySchema,
  mode: z.number().int().min(0).max(5).default(0),
  colorPrimary: NormalizedColorSchema,
  colorSecondary: NormalizedColorSchema,
  colorBase: NormalizedColorSchema,
  speed: z.number().min(0.05).max(2.0).default(0.45),
  fog: z.number().min(0).max(1.2).default(0.55),
  cascade: z.number().min(0).max(1.5).default(1.0),
  intensity: z.number().min(0.2).max(2.0).default(1.0),
  direction: z.union([z.literal(1), z.literal(-1)]).default(1),
  scrimPercent: z.number().min(0).max(70).default(0),
  dotsEnabled: z.boolean().default(false),
  dotStrength: z.number().min(0).max(1).default(0),
  flame: ChromaticFlameParamsSchema.optional(),
});

/** Preset completo de fundo animado GLSL. */
export type ShaderPreset = z.infer<typeof ShaderPresetSchema>;

/** Payload enviado para salvar um vídeo `.webm` renderizado na pasta de fundos. */
export const SaveWebmPayloadSchema = z.object({
  filename: z.string().min(1).max(120),
  scope: z.enum(['WORSHIP_BG', 'BIBLE_BG']).default('WORSHIP_BG'),
  videoBase64: z.string().min(1),
});
