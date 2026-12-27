/**
 * @module slices/navigation/ui/components/PreviewAmbientGlow
 * @description Aura radial difusa (Ambilight) projetada atrás do monitor 16:9 sem bordas retas.
 */

import type { ScreenState } from '@cordis/core';
import { extractMediaIdFromSrc, getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';
import { resolveEffectiveProjectionBackground, type GlobalThemeConfig } from '../../contracts/projector-contracts';
import { useFrozenState } from '../hooks/useFrozenState';

/**
 * Propriedades da aura difusa reativa ao fundo ativo da projeção.
 */
interface PreviewAmbientGlowProps {
  state: ScreenState;
  globalTheme?: GlobalThemeConfig | null;
}

const DARK_FALLBACK_COLORS: ReadonlySet<string> = new Set(['#000000', '#000', '#0f172a', '#09090b', '#0f0f12']);

/**
 * Resolve o URL de imagem otimizado (thumbnail) quando o fundo ou slide ativo é visual.
 */
function resolveGlowImageUrl(state: ScreenState, globalTheme?: GlobalThemeConfig | null): string | null {
  if (state.foreground.imageUrl) return state.foreground.imageUrl;
  const effective = resolveEffectiveProjectionBackground(state.background, state.mode, globalTheme);
  if (effective.type !== 'image' || !effective.source) return null;
  const mediaId = extractMediaIdFromSrc(effective.source);
  return mediaId ? getMediaThumbUrl(mediaId) : effective.source;
}

/**
 * Renderiza uma aura radial saturada e desfocada que se dissolve nas bordas sem parecer uma cópia do fundo.
 */
export function PreviewAmbientGlow({ state, globalTheme = null }: PreviewAmbientGlowProps) {
  const frozenState = useFrozenState(state);
  const isDarkOrEmpty = state.outputControl.blackout || frozenState.mode === 'EMPTY';
  const imageUrl = isDarkOrEmpty ? null : resolveGlowImageUrl(frozenState, globalTheme);
  const effective = resolveEffectiveProjectionBackground(frozenState.background, frozenState.mode, globalTheme);
  const normalizedColor = effective.source?.trim().toLowerCase() ?? '';
  const isDarkColor = effective.type === 'color' && (DARK_FALLBACK_COLORS.has(normalizedColor) || !normalizedColor);

  const fallbackTone = isDarkOrEmpty ? 'elevated' : effective.type === 'video' || isDarkColor ? 'positive' : 'accent';
  const glowKey = imageUrl ? `img:${imageUrl}` : `tone:${fallbackTone}`;

  return (
    <div
      aria-hidden="true"
      data-testid="preview-ambient-glow"
      className="ambient-aura-mask pointer-events-none absolute -inset-4 overflow-hidden"
    >
      <PresencePanel contentKey={glowKey} speed="ambient" mode="sync" className="absolute inset-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full scale-140 object-cover opacity-45 brightness-110 saturate-150 blur-3xl"
          />
        ) : (
          <Surface tone={fallbackTone} dimmed="subtle" blur="2xl" className="h-full w-full scale-110" />
        )}
      </PresencePanel>
    </div>
  );
}
