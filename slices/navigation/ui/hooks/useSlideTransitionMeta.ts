/**
 * @module slices/navigation/ui/hooks/useSlideTransitionMeta
 * @description Calcula direção (`1` / `-1`) e perfil de transição (Texto vs Mídia/PPTX) com fallback para `'fade'` em trocas de modo/item.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { MasterMode } from '@cordis/core';
import type { SlideTransitionPreset } from '@ui/components/ui/motion/slide-transition-stage';
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';

interface TransitionMeta {
  preset: SlideTransitionPreset;
  durationMs: number;
  direction: 1 | -1;
}

/**
 * Resolve preset, duração e direção do próximo slide respeitando as regras aprovadas:
 * - Mesmo item em avanço/recuo sequencial (`|delta| === 1`): usa preset do perfil + direção.
 * - Troca de modo/item ou salto não-sequencial (`|delta| > 1`): força `'fade'`.
 *
 * @param mode - Modo mestre atual do telão.
 * @param itemKey - Chave identificadora do item em exibição.
 * @param slideIndex - Índice atual do slide.
 * @param config - Configuração efetiva de transição do projetor.
 * @returns Preset, duração em ms e direção (`1` ou `-1`).
 */
export function useSlideTransitionMeta(
  mode: MasterMode,
  itemKey: string,
  slideIndex: number,
  config: ProjectorDisplayConfig,
): TransitionMeta {
  const prevState = useSignal<{ mode: MasterMode; itemKey: string; slideIndex: number }>({
    mode,
    itemKey,
    slideIndex,
  });

  const prev = prevState.peek();
  const isMediaProfile = mode === 'PPTX' || mode === 'MEDIA';
  const configuredPreset: SlideTransitionPreset = isMediaProfile ? config.mediaTransition : config.textTransition;
  const durationMs = isMediaProfile ? config.mediaTransitionMs : config.textTransitionMs;

  const isSameItem = prev.mode === mode && prev.itemKey === itemKey;
  const delta = slideIndex - prev.slideIndex;
  const direction: 1 | -1 = delta < 0 ? -1 : 1;
  const isSequentialStep = isSameItem && Math.abs(delta) === 1;
  const preset: SlideTransitionPreset =
    configuredPreset === 'none' ? 'none' : isSequentialStep ? configuredPreset : 'fade';

  useEffect(() => {
    prevState.value = { mode, itemKey, slideIndex };
  }, [mode, itemKey, slideIndex, prevState]);

  return { preset, durationMs, direction };
}
