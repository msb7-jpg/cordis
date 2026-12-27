/**
 * @module ui/core/tour/TourHost
 * @description Hospedeiro visual do tour interativo com holofote translúcido e morph estilo macOS Genie.
 */

import { TourCardFrame, TourSpotlightBackdrop } from '@ui/components/ui/motion/tour-overlay';
import { TourCardContent } from './components/TourCardContent';
import { useTourTarget } from './hooks/useTourTarget';
import { OPERATOR_TOUR_STEPS } from './tour-steps';
import {
  activeStepIndex,
  currentStep,
  goToStep,
  isOpen,
  navigationDirection,
  nextStep,
  prevStep,
  skipTour,
} from './tour-store';

/**
 * Propriedades opcionais do hospedeiro visual do tour interativo.
 */
interface TourHostProps {
  className?: string;
}

/**
 * Renderiza o tour interativo com máscara translúcida animada, interação direta no alvo
 * e transição contínua inspirada no Genie do macOS.
 *
 * @param props - Propriedades de estilo do componente.
 * @returns Elemento do tour ou nulo quando inativo.
 */
export function TourHost(props: TourHostProps) {
  const step = currentStep.value;
  const isTourOpen = isOpen.value;
  const currentIndex = activeStepIndex.value;
  const direction = navigationDirection.value;
  const { targetRect, secondaryRect, cardPosition, transformOrigin, arrowSide, viewport } = useTourTarget(step);

  if (!isTourOpen || !step) return null;

  const isFirstStep = currentIndex === 0;
  const isLastStep = currentIndex === OPERATOR_TOUR_STEPS.length - 1;
  const isInteractive = Boolean(step.allowInteraction);

  return (
    <div className={props.className}>
      <TourSpotlightBackdrop
        targetRect={targetRect}
        secondaryRect={secondaryRect}
        viewportWidth={viewport.width}
        viewportHeight={viewport.height}
      />

      <TourCardFrame
        stepKey={step.id}
        direction={direction}
        position={cardPosition}
        transformOrigin={transformOrigin}
        arrowSide={arrowSide}
        ariaLabel={step.title}
        isModal={!isInteractive}
      >
        <TourCardContent
          step={step}
          currentIndex={currentIndex}
          isFirstStep={isFirstStep}
          isLastStep={isLastStep}
          onNext={nextStep}
          onPrev={prevStep}
          onSelectStep={goToStep}
          onSkip={skipTour}
        />
      </TourCardFrame>
    </div>
  );
}
