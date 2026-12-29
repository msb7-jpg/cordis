/**
 * @module slices/navigation/ui/utils/ambient-glow-resolver
 * @description Resolve a imagem ou tom de fallback da aura ambiente em paridade estrita com as camadas de `ProjectorScreen`.
 */

import type { ScreenState } from '@cordis/core';
import { extractMediaIdFromSrc, getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { resolveEffectiveProjectionBackground, type GlobalThemeConfig } from '../../contracts/projector-contracts';

const DARK_FALLBACK_COLORS: ReadonlySet<string> = new Set(['#000000', '#000', '#0f172a', '#09090b', '#0f0f12']);

/** Tom de fallback exibido na aura quando não há imagem visível. */
type AmbientGlowFallbackTone = 'elevated' | 'positive' | 'accent';

/** Estado visual resolvido para o componente `PreviewAmbientGlow`. */
interface AmbientGlowState {
  imageUrl: string | null;
  fallbackTone: AmbientGlowFallbackTone;
  glowKey: string;
}

function toGlowImageUrl(source: string): string {
  const mediaId = extractMediaIdFromSrc(source);
  return mediaId ? getMediaThumbUrl(mediaId) : source;
}

function resolveBackgroundTone(effective: ScreenState['background'], isDarkOrHidden: boolean): AmbientGlowFallbackTone {
  if (isDarkOrHidden) return 'elevated';
  const normalizedColor = effective.source?.trim().toLowerCase() ?? '';
  const isDarkColor = effective.type === 'color' && (DARK_FALLBACK_COLORS.has(normalizedColor) || !normalizedColor);
  return effective.type === 'video' || isDarkColor ? 'positive' : 'accent';
}

function resolveGlowImageUrl(
  frozenState: ScreenState,
  effective: ScreenState['background'],
  isShowingWallpaper: boolean,
  isDarkOrHidden: boolean,
): string | null {
  if (isDarkOrHidden) return null;
  if (!isShowingWallpaper && frozenState.foreground.imageUrl) return frozenState.foreground.imageUrl;
  if (effective.type === 'image' && effective.source) return toGlowImageUrl(effective.source);
  return null;
}

function isEffectiveBackgroundEmpty(effective: ScreenState['background']): boolean {
  return !(effective.type === 'image' && effective.source) && !(effective.type === 'video' && effective.source);
}

/**
 * Resolve a aura ambiente respeitando a precedência do `ProjectorScreen` (`blackout` → `showWallpaper` → `clearBg` → camada ativa).
 *
 * @param rawState - Estado atual recebido da FSM.
 * @param frozenState - Estado exibido considerando `freeze`.
 * @param globalTheme - Tema global opcional.
 * @returns URL da imagem otimizada (ou null), tom de fallback e chave estável de transição.
 */
export function resolveAmbientGlowState(
  rawState: ScreenState,
  frozenState: ScreenState,
  globalTheme?: GlobalThemeConfig | null,
): AmbientGlowState {
  const isBlackout = rawState.outputControl.blackout;
  const isShowingWallpaper = !isBlackout && frozenState.outputControl.showWallpaper;
  const baseEffective = resolveEffectiveProjectionBackground(frozenState.background, frozenState.mode, globalTheme);
  const effective = isShowingWallpaper
    ? resolveEffectiveProjectionBackground(baseEffective, 'EMPTY', globalTheme)
    : baseEffective;

  const isEmptyWithoutWallpaper =
    !isShowingWallpaper && frozenState.mode === 'EMPTY' && isEffectiveBackgroundEmpty(effective);
  const isHiddenByClearBg =
    !isShowingWallpaper && frozenState.outputControl.clearBg && !frozenState.foreground.imageUrl;
  const isDarkOrHidden = isBlackout || isEmptyWithoutWallpaper || isHiddenByClearBg;

  const imageUrl = resolveGlowImageUrl(frozenState, effective, isShowingWallpaper, isDarkOrHidden);
  const fallbackTone = resolveBackgroundTone(effective, isDarkOrHidden);
  const glowKey = imageUrl ? `img:${imageUrl}` : `tone:${fallbackTone}`;
  return { imageUrl, fallbackTone, glowKey };
}
