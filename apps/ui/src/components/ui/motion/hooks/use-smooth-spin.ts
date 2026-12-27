/**
 * @module ui/components/ui/motion/hooks/use-smooth-spin
 * @description Hook de rotação contínua com aceleração suave no início e desaceleração até parada total em múltiplos de 360°.
 */

import { useEffect, useRef } from 'react';
import { animate, useMotionValue, type AnimationPlaybackControls, type MotionValue } from 'motion/react';

const ONE_TURN_DEG = 360;
const SINGLE_SPIN_DURATION_S = 0.85;
const CRUISE_TURN_DURATION_S = 0.9;
const COAST_STOP_DURATION_S = 0.75;
const MIN_COAST_DEG = 120;
const SMOOTH_START_STOP_EASE = [0.42, 0, 0.15, 1] as const;
const COAST_OUT_EASE = [0.22, 1, 0.36, 1] as const;

interface UseSmoothSpinReturn {
  rotation: MotionValue<number>;
  triggerSpin: () => void;
}

/**
 * Controla a rotação contínua de ícones de atualização sem saltos no início ou no término.
 *
 * @param isLoading - Quando verdadeiro, gira continuamente até receber `false`, desacelerando suavemente até 360°.
 * @param direction - `1` para sentido horário ou `-1` para anti-horário.
 * @returns `MotionValue` da rotação em graus e gatilho `triggerSpin` para cliques imediatos.
 */
export function useSmoothSpin(isLoading: boolean, direction: 1 | -1): UseSmoothSpinReturn {
  const rotation = useMotionValue(0);
  const activeAnimation = useRef<AnimationPlaybackControls | null>(null);
  const wasLoading = useRef(false);

  const stopActive = () => {
    activeAnimation.current?.stop();
    activeAnimation.current = null;
  };

  useEffect(() => {
    if (isLoading) {
      wasLoading.current = true;
      stopActive();
      const startDeg = rotation.get();
      activeAnimation.current = animate(rotation, startDeg + ONE_TURN_DEG * direction, {
        duration: CRUISE_TURN_DURATION_S,
        ease: 'linear',
        repeat: Infinity,
        repeatType: 'loop',
      });
      return stopActive;
    }

    if (!wasLoading.current) return;
    wasLoading.current = false;
    stopActive();

    const currentDeg = rotation.get();
    const turns = direction === 1 ? Math.ceil(currentDeg / ONE_TURN_DEG) : Math.floor(currentDeg / ONE_TURN_DEG);
    let targetDeg = turns * ONE_TURN_DEG;
    if (Math.abs(targetDeg - currentDeg) < MIN_COAST_DEG) {
      targetDeg += ONE_TURN_DEG * direction;
    }

    activeAnimation.current = animate(rotation, targetDeg, {
      duration: COAST_STOP_DURATION_S,
      ease: COAST_OUT_EASE,
    });
    return stopActive;
  }, [isLoading, direction, rotation]);

  const triggerSpin = () => {
    if (isLoading) return;
    stopActive();
    const currentDeg = rotation.get();
    const nextTurns =
      direction === 1 ? Math.floor(currentDeg / ONE_TURN_DEG) + 1 : Math.ceil(currentDeg / ONE_TURN_DEG) - 1;
    const targetDeg = nextTurns * ONE_TURN_DEG;

    activeAnimation.current = animate(rotation, targetDeg, {
      duration: SINGLE_SPIN_DURATION_S,
      ease: SMOOTH_START_STOP_EASE,
    });
  };

  return { rotation, triggerSpin };
}
