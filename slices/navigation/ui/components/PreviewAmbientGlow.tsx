/**
 * @module slices/navigation/ui/components/PreviewAmbientGlow
 * @description Aura radial difusa (Ambilight) projetada atrás do monitor 16:9 sem bordas retas.
 */

import type { ScreenState } from '@cordis/core';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig } from '../../contracts/projector-contracts';
import { useFrozenState } from '../hooks/useFrozenState';
import { resolveAmbientGlowState } from '../utils/ambient-glow-resolver';

/**
 * Propriedades da aura difusa reativa ao fundo ativo da projeção.
 */
interface PreviewAmbientGlowProps {
  state: ScreenState;
  globalTheme?: GlobalThemeConfig | null;
}

/**
 * Renderiza uma aura radial saturada e desfocada que se dissolve nas bordas sem parecer uma cópia do fundo.
 */
export function PreviewAmbientGlow({ state, globalTheme = null }: PreviewAmbientGlowProps) {
  const frozenState = useFrozenState(state);
  const { imageUrl, fallbackTone, glowKey } = resolveAmbientGlowState(state, frozenState, globalTheme);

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
