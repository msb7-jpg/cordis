/**
 * @module slices/navigation/contracts/projector-contracts
 * @description Contratos e tipos para renderização HDMI, calibração física do projetor e tema global de projeção (FEAT-010, FEAT-013).
 */

import { z } from 'zod';
import type { BackgroundLayer, MasterMode } from '@cordis/core';

const INITIAL_SLATE_HEX = '#0F172A' as const;

/**
 * Esquema de proporção de tela suportada.
 */
const AspectRatioSchema = z.enum(['16:9', '16:10', '4:3', 'custom']);

/**
 * Proporção de tela suportada pelo projetor.
 */
export type AspectRatio = z.infer<typeof AspectRatioSchema>;

/**
 * Alinhamento vertical e horizontal do texto da projeção.
 */
const TextAlignmentSchema = z.object({
  vertical: z.enum(['top', 'center', 'bottom']).default('center'),
  horizontal: z.enum(['left', 'center', 'right']).default('center'),
});

/**
 * Configuração de alinhamento vertical e horizontal do texto.
 */
export type TextAlignment = z.infer<typeof TextAlignmentSchema>;

/**
 * Calibração física de deslocamento (nudge) e escala na tela do projetor.
 */
const ProjectorCalibrationSchema = z.object({
  offsetX: z.number().min(-400).max(400).default(0),
  offsetY: z.number().min(-400).max(400).default(0),
  scaleX: z.number().min(0.5).max(1.5).default(1),
  scaleY: z.number().min(0.5).max(1.5).default(1),
});

/**
 * Parâmetros físicos de calibração (offset e escala) da saída de vídeo.
 */
export type ProjectorCalibration = z.infer<typeof ProjectorCalibrationSchema>;

/**
 * Resolução configurada de saída da janela de projeção.
 */
const ProjectorResolutionSchema = z.object({
  width: z.number().int().min(640).max(7680).default(1920),
  height: z.number().int().min(480).max(4320).default(1080),
});

/**
 * Peso tipográfico suportado para o texto principal da projeção.
 */
const TextFontWeightSchema = z.enum(['normal', 'semibold', 'bold']);

/**
 * Presets de transição para Letras, Bíblia, Texto e Contagem.
 */
const TextSlideTransitionSchema = z.enum(['none', 'fade', 'slide', 'zoom', 'blur']);

/** Tipo de transição para texto ao vivo. */
export type TextSlideTransition = z.infer<typeof TextSlideTransitionSchema>;

/**
 * Presets de transição para apresentações PPTX/PDF e imagens em tela cheia.
 */
const MediaSlideTransitionSchema = z.enum(['none', 'fade', 'slide', 'zoom', 'curtain', 'iris', 'cube']);

/** Tipo de transição para lâminas PPTX/PDF e imagens. */
export type MediaSlideTransition = z.infer<typeof MediaSlideTransitionSchema>;

/**
 * Configuração visual da janela de projeção do telão HDMI e atributos físicos por saída.
 */
export const ProjectorDisplayConfigSchema = z.object({
  targetMonitorId: z.string().default('primary-display'),
  autoPresentOnSecondary: z.boolean().default(true),
  aspectRatio: AspectRatioSchema.default('16:9'),
  resolution: ProjectorResolutionSchema.default({ width: 1920, height: 1080 }),
  safeAreaMarginPercent: z.number().min(0).max(30).default(3),
  alignment: TextAlignmentSchema.default({ vertical: 'center', horizontal: 'center' }),
  fontFamily: z.string().default('Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'),
  fontSizeScale: z.number().min(0.5).max(2.0).default(1),
  fontWeight: TextFontWeightSchema.default('semibold'),
  textColor: z.string().default('#FFFFFF'),
  textShadow: z.string().default('0 2px 10px rgba(0, 0, 0, 0.85)'),
  letterSpacing: z.string().default('0.02em'),
  maxLinesPerSlide: z.number().int().min(1).max(10).default(4),
  videoCrossfadeDurationMs: z.number().int().min(50).max(1000).default(200),
  textTransition: TextSlideTransitionSchema.default('fade'),
  textTransitionMs: z.number().int().min(80).max(1000).default(220),
  mediaTransition: MediaSlideTransitionSchema.default('fade'),
  mediaTransitionMs: z.number().int().min(80).max(1000).default(320),
  calibration: ProjectorCalibrationSchema.default({
    offsetX: 0,
    offsetY: 0,
    scaleX: 1,
    scaleY: 1,
  }),
});

/**
 * Configuração completa de exibição e calibração do projetor HDMI.
 */
export type ProjectorDisplayConfig = z.infer<typeof ProjectorDisplayConfigSchema>;

/**
 * Configurações padrão ideais para auditório e telões de projeção (Slate Pro Studio).
 */
export const DEFAULT_PROJECTOR_CONFIG: ProjectorDisplayConfig = {
  targetMonitorId: 'primary-display',
  autoPresentOnSecondary: true,
  aspectRatio: '16:9',
  resolution: { width: 1920, height: 1080 },
  safeAreaMarginPercent: 3,
  alignment: { vertical: 'center', horizontal: 'center' },
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSizeScale: 1,
  fontWeight: 'semibold',
  textColor: '#FFFFFF',
  textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)',
  letterSpacing: '0.02em',
  maxLinesPerSlide: 4,
  videoCrossfadeDurationMs: 200,
  textTransition: 'fade',
  textTransitionMs: 220,
  mediaTransition: 'fade',
  mediaTransitionMs: 320,
  calibration: {
    offsetX: 0,
    offsetY: 0,
    scaleX: 1,
    scaleY: 1,
  },
};

/**
 * Camada de fundo configurável para o Tema Global de projeção (inclui estado `none` para herança/preto padrão).
 */
const ThemeBackgroundLayerSchema = z.object({
  type: z.enum(['none', 'color', 'image', 'video']).default('none'),
  source: z.string().default(''),
  muted: z.boolean().optional().default(true),
  loop: z.boolean().optional().default(false),
});
/**
 * Camada de fundo configurável do Tema Global de projeção.
 */
export type ThemeBackgroundLayer = z.infer<typeof ThemeBackgroundLayerSchema>;

/**
 * Tema Global padrão para músicas sem fundo definido, leituras bíblicas e tipografia de projeção (FEAT-013).
 */
export const GlobalThemeConfigSchema = z.object({
  defaultBackground: ThemeBackgroundLayerSchema.default({
    type: 'none',
    source: '',
    muted: true,
    loop: false,
  }),
  bibleBackground: ThemeBackgroundLayerSchema.optional(),
  wallpaper: ThemeBackgroundLayerSchema.optional(),
  fontFamily: z.string().default(DEFAULT_PROJECTOR_CONFIG.fontFamily),
  fontSizeScale: z.number().min(0.7).max(1.6).default(1),
  fontWeight: TextFontWeightSchema.default('semibold'),
  textColor: z.string().default('#FFFFFF'),
  textShadow: z.string().default('0 2px 10px rgba(0, 0, 0, 0.85)'),
  alignment: TextAlignmentSchema.default({ vertical: 'center', horizontal: 'center' }),
  safeAreaMarginPercent: z.number().min(0).max(30).default(3),
  textTransition: TextSlideTransitionSchema.default('fade'),
  textTransitionMs: z.number().int().min(80).max(1000).default(220),
  mediaTransition: MediaSlideTransitionSchema.default('fade'),
  mediaTransitionMs: z.number().int().min(80).max(1000).default(320),
});

/**
 * Configuração do Tema Global de projeção.
 */
export type GlobalThemeConfig = z.infer<typeof GlobalThemeConfigSchema>;

/**
 * Valores iniciais do Tema Global da projeção.
 */
export const DEFAULT_GLOBAL_THEME: GlobalThemeConfig = {
  defaultBackground: {
    type: 'image',
    source: '/api/media/stream/bg-worship-cordis-amber-horizon',
    muted: true,
    loop: false,
  },
  fontFamily: DEFAULT_PROJECTOR_CONFIG.fontFamily,
  fontSizeScale: 1,
  fontWeight: 'semibold',
  textColor: '#FFFFFF',
  textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)',
  alignment: { vertical: 'center', horizontal: 'center' },
  safeAreaMarginPercent: 3,
  textTransition: 'fade',
  textTransitionMs: 220,
  mediaTransition: 'fade',
  mediaTransitionMs: 320,
};

/**
 * Combina configuração específica da saída/projetor com os padrões definidos no Tema Global.
 *
 * @param projectorConfig - Configuração da saída de vídeo/projetor.
 * @param globalTheme - Tema global opcional.
 * @returns Configuração visual unificada aplicada pelo telão HDMI.
 */
export function mergeProjectorWithTheme(
  projectorConfig: ProjectorDisplayConfig,
  globalTheme?: GlobalThemeConfig | null,
): ProjectorDisplayConfig {
  if (!globalTheme) return projectorConfig;

  const isDefaultFont = projectorConfig.fontFamily === DEFAULT_PROJECTOR_CONFIG.fontFamily;
  const isDefaultScale = projectorConfig.fontSizeScale === DEFAULT_PROJECTOR_CONFIG.fontSizeScale;
  const isDefaultWeight = projectorConfig.fontWeight === DEFAULT_PROJECTOR_CONFIG.fontWeight;
  const isDefaultColor = projectorConfig.textColor === DEFAULT_PROJECTOR_CONFIG.textColor;
  const isDefaultShadow = projectorConfig.textShadow === DEFAULT_PROJECTOR_CONFIG.textShadow;
  const isDefaultSafeArea = projectorConfig.safeAreaMarginPercent === DEFAULT_PROJECTOR_CONFIG.safeAreaMarginPercent;
  const isDefaultTextTx = projectorConfig.textTransition === DEFAULT_PROJECTOR_CONFIG.textTransition;
  const isDefaultTextTxMs = projectorConfig.textTransitionMs === DEFAULT_PROJECTOR_CONFIG.textTransitionMs;
  const isDefaultMediaTx = projectorConfig.mediaTransition === DEFAULT_PROJECTOR_CONFIG.mediaTransition;
  const isDefaultMediaTxMs = projectorConfig.mediaTransitionMs === DEFAULT_PROJECTOR_CONFIG.mediaTransitionMs;
  const isDefaultAlignment =
    projectorConfig.alignment.vertical === DEFAULT_PROJECTOR_CONFIG.alignment.vertical &&
    projectorConfig.alignment.horizontal === DEFAULT_PROJECTOR_CONFIG.alignment.horizontal;

  return {
    ...projectorConfig,
    fontFamily: isDefaultFont ? globalTheme.fontFamily : projectorConfig.fontFamily,
    fontSizeScale: isDefaultScale ? globalTheme.fontSizeScale : projectorConfig.fontSizeScale,
    fontWeight: isDefaultWeight ? globalTheme.fontWeight : projectorConfig.fontWeight,
    textColor: isDefaultColor ? globalTheme.textColor : projectorConfig.textColor,
    textShadow: isDefaultShadow ? globalTheme.textShadow : projectorConfig.textShadow,
    safeAreaMarginPercent: isDefaultSafeArea
      ? globalTheme.safeAreaMarginPercent
      : projectorConfig.safeAreaMarginPercent,
    textTransition: isDefaultTextTx ? globalTheme.textTransition : projectorConfig.textTransition,
    textTransitionMs: isDefaultTextTxMs ? globalTheme.textTransitionMs : projectorConfig.textTransitionMs,
    mediaTransition: isDefaultMediaTx ? globalTheme.mediaTransition : projectorConfig.mediaTransition,
    mediaTransitionMs: isDefaultMediaTxMs ? globalTheme.mediaTransitionMs : projectorConfig.mediaTransitionMs,
    alignment: isDefaultAlignment ? globalTheme.alignment : projectorConfig.alignment,
  };
}

/**
 * Resolve o background efetivo a renderizar no telão considerando mídias em tela cheia, Bíblia e Tema Global.
 *
 * @param stateBackground - Camada de fundo vinda da FSM de tela.
 * @param mode - Modo mestre atual da projeção.
 * @param globalTheme - Tema global configurado opcionalmente.
 * @returns Camada `BackgroundLayer` pronta para o `BackgroundVideoLoop`.
 */
export function resolveEffectiveProjectionBackground(
  stateBackground: BackgroundLayer,
  mode: MasterMode,
  globalTheme?: GlobalThemeConfig | null,
): BackgroundLayer {
  if (mode === 'MEDIA' || !globalTheme) {
    return stateBackground;
  }

  if (mode === 'EMPTY' && globalTheme.wallpaper && globalTheme.wallpaper.type !== 'none') {
    return {
      type: globalTheme.wallpaper.type,
      source: globalTheme.wallpaper.source,
      loop: globalTheme.wallpaper.loop,
      muted: globalTheme.wallpaper.muted,
    };
  }

  if (mode === 'BIBLE' && globalTheme.bibleBackground && globalTheme.bibleBackground.type !== 'none') {
    return {
      type: globalTheme.bibleBackground.type,
      source: globalTheme.bibleBackground.source,
      loop: globalTheme.bibleBackground.loop,
      muted: globalTheme.bibleBackground.muted,
    };
  }

  const isInitialSlateBg =
    stateBackground.type === 'color' && stateBackground.source.toUpperCase() === INITIAL_SLATE_HEX;

  if (!isInitialSlateBg) {
    return stateBackground;
  }

  if (globalTheme.defaultBackground && globalTheme.defaultBackground.type !== 'none') {
    return {
      type: globalTheme.defaultBackground.type,
      source: globalTheme.defaultBackground.source,
      loop: globalTheme.defaultBackground.loop,
      muted: globalTheme.defaultBackground.muted,
    };
  }

  return stateBackground;
}
