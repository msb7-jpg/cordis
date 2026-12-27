/**
 * @module ui/core/tour/tour-store
 * @description Gerenciador reativo de estado e navegação do tour interativo do console do operador.
 */

import { computed, signal } from '@preact/signals-react';
import { OPERATOR_TOUR_STEPS, type TourStep } from './tour-steps';

/**
 * Direção da última transição entre etapas do tour.
 */
type TourNavigationDirection = 'init' | 'next' | 'prev';

const TOUR_STORAGE_KEY = 'cordis:tour:completed:v1';
const COMPLETED_VALUE = 'true' as const;
const KEY_ESCAPE = 'Escape' as const;
const KEY_ARROW_RIGHT = 'ArrowRight' as const;
const KEY_ARROW_LEFT = 'ArrowLeft' as const;
const KEY_ENTER = 'Enter' as const;

const INPUT_TAG_NAMES: ReadonlySet<string> = new Set(['input', 'textarea', 'select']);

/**
 * Índice da etapa ativa no momento (-1 indica tour fechado/inativo).
 */
export const activeStepIndex = signal<number>(-1);

/**
 * Direção da última troca de passo para orientar o morph estilo macOS Genie.
 */
export const navigationDirection = signal<TourNavigationDirection>('init');

/**
 * Indica se o tour guiado está aberto e visível para o operador.
 */
export const isOpen = computed<boolean>(() => {
  const currentIndex = activeStepIndex.value;
  return currentIndex >= 0 && currentIndex < OPERATOR_TOUR_STEPS.length;
});

/**
 * Retorna os dados da etapa atualmente em exibição ou nulo se inativo.
 */
export const currentStep = computed<TourStep | null>(() => {
  const currentIndex = activeStepIndex.value;
  if (currentIndex < 0 || currentIndex >= OPERATOR_TOUR_STEPS.length) {
    return null;
  }
  return OPERATOR_TOUR_STEPS[currentIndex] ?? null;
});

/**
 * Indica se a barra superior deve ser elevada acima da máscara do tour para exibir menus suspensos.
 */
const isHeaderElevated = computed<boolean>(() => Boolean(isOpen.value && currentStep.value?.elevatesHeader));

/**
 * Verifica se o operador já completou o tour anteriormente.
 *
 * @returns Verdadeiro se o tour já tiver sido concluído no navegador.
 */
function isTourCompleted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const value = window.localStorage.getItem(TOUR_STORAGE_KEY);
    return value === (COMPLETED_VALUE as string);
  } catch {
    return false;
  }
}

/**
 * Marca o tour como concluído no armazenamento persistente local.
 */
function persistTourCompleted(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, COMPLETED_VALUE);
  } catch {
    // Ignora restrições locais de quota ou navegação anônima
  }
}

/**
 * Inicia o tour interativo a partir do índice fornecido.
 *
 * @param initialIndex - Índice da etapa inicial desejada.
 */
function startTour(initialIndex = 0): void {
  const boundedIndex = Math.max(0, Math.min(initialIndex, OPERATOR_TOUR_STEPS.length - 1));
  navigationDirection.value = 'init';
  activeStepIndex.value = boundedIndex;
}

let isDismissingOverlays = false;

function hasBlockingOverlay(): boolean {
  return Boolean(
    document.querySelector('[role="menu"], [role="dialog"]:not([data-testid="tour-dialog"]), [data-slot="popover"]'),
  );
}

/**
 * Fecha menus suspensos e diálogos abertos do app usando o evento padrão `Escape`
 * sem acoplar o tour às stores de cada componente.
 */
function dismissAppOverlays(): void {
  if (typeof window === 'undefined' || !hasBlockingOverlay()) return;
  isDismissingOverlays = true;
  try {
    const escapeEvent = new KeyboardEvent('keydown', { key: KEY_ESCAPE, bubbles: true, cancelable: true });
    window.dispatchEvent(escapeEvent);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: KEY_ESCAPE, bubbles: true, cancelable: true }));
  } finally {
    isDismissingOverlays = false;
  }
}

function shouldKeepOverlaysOpen(fromStep: TourStep | null, toStep: TourStep | null): boolean {
  if (!fromStep || !toStep) return false;
  return Boolean(fromStep.elevatesHeader && toStep.elevatesHeader && fromStep.targetSelector === toStep.targetSelector);
}

/**
 * Navega diretamente para uma etapa específica do tour.
 *
 * @param targetIndex - Índice de destino dentro de `OPERATOR_TOUR_STEPS`.
 */
export function goToStep(targetIndex: number): void {
  const boundedIndex = Math.max(0, Math.min(targetIndex, OPERATOR_TOUR_STEPS.length - 1));
  const previousIndex = activeStepIndex.value;
  if (boundedIndex === previousIndex) return;
  const fromStep = OPERATOR_TOUR_STEPS[previousIndex] ?? null;
  const toStep = OPERATOR_TOUR_STEPS[boundedIndex] ?? null;
  if (!shouldKeepOverlaysOpen(fromStep, toStep)) {
    dismissAppOverlays();
  }
  navigationDirection.value = boundedIndex > previousIndex ? 'next' : 'prev';
  activeStepIndex.value = boundedIndex;
}

/**
 * Avança para a próxima etapa ou conclui o tour caso esteja na última.
 */
export function nextStep(): void {
  const nextIndex = activeStepIndex.value + 1;
  if (nextIndex >= OPERATOR_TOUR_STEPS.length) {
    dismissAppOverlays();
    persistTourCompleted();
    activeStepIndex.value = -1;
    navigationDirection.value = 'init';
    return;
  }
  goToStep(nextIndex);
}

/**
 * Retorna para a etapa anterior se houver.
 */
export function prevStep(): void {
  if (activeStepIndex.value > 0) {
    goToStep(activeStepIndex.value - 1);
  }
}

/**
 * Encerra o tour e registra como concluído.
 */
export function skipTour(): void {
  dismissAppOverlays();
  persistTourCompleted();
  activeStepIndex.value = -1;
  navigationDirection.value = 'init';
}

/**
 * Objeto unificado para gerenciamento do tour guiado.
 */
export const tourStore = {
  activeStepIndex,
  navigationDirection,
  isOpen,
  currentStep,
  isHeaderElevated,
  isCompleted: isTourCompleted,
  start: startTour,
  goTo: goToStep,
  next: nextStep,
  prev: prevStep,
  skip: skipTour,
};

function canAdvanceOnEnter(activeElement: Element | null): boolean {
  if (!activeElement || activeElement === document.body) return true;
  return activeElement.closest('[data-testid="tour-dialog"]') !== null;
}

function handleTourKeydown(event: KeyboardEvent): void {
  if (isDismissingOverlays || !isOpen.value) return;

  const activeElement = document.activeElement;
  const tagName = activeElement?.tagName.toLowerCase() ?? '';
  const overlayOpen = hasBlockingOverlay();

  if (event.key === (KEY_ESCAPE as string)) {
    if (overlayOpen) return;
    event.preventDefault();
    skipTour();
    return;
  }

  if (INPUT_TAG_NAMES.has(tagName) || overlayOpen) return;

  if (event.key === (KEY_ARROW_RIGHT as string)) {
    event.preventDefault();
    nextStep();
    return;
  }

  if (event.key === (KEY_ARROW_LEFT as string)) {
    event.preventDefault();
    prevStep();
    return;
  }

  if (event.key === (KEY_ENTER as string) && canAdvanceOnEnter(activeElement)) {
    event.preventDefault();
    nextStep();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', handleTourKeydown);
}
