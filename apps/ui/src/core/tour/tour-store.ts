/**
 * @module ui/core/tour/tour-store
 * @description Gerenciador reativo de estado e navegação do tour interativo do console do operador.
 */

import { computed, signal } from '@preact/signals-react';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import { OPERATOR_TOUR_STEPS, type TourStep } from './tour-steps';

/**
 * Direção da última transição entre etapas do tour.
 */
type TourNavigationDirection = 'init' | 'next' | 'prev';

type TourLifecycleEvent =
  | { type: 'step:enter'; stepId: string; fromStepId: string | null }
  | { type: 'step:leave'; stepId: string; toStepId: string | null }
  | { type: 'tour:exit'; reason: 'skip' | 'complete' };

type TourLifecycleListener = (event: TourLifecycleEvent) => void;

const lifecycleListeners = new Set<TourLifecycleListener>();

function emitLifecycle(event: TourLifecycleEvent): void {
  for (const listener of lifecycleListeners) {
    listener(event);
  }
}

/**
 * Inscreve um listener para transições de etapa e encerramento do tour sem acoplar slices.
 *
 * @param listener - Callback executado em eventos `step:enter`, `step:leave` e `tour:exit`.
 * @returns Função para cancelar a inscrição.
 */
function subscribeLifecycle(listener: TourLifecycleListener): () => void {
  lifecycleListeners.add(listener);
  return () => {
    lifecycleListeners.delete(listener);
  };
}

const TOUR_STORAGE_KEY = 'cordis:tour:completed:v1';
const COMPLETED_VALUE = 'true' as const;
const KEY_ESCAPE = 'Escape' as const;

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
  const targetStep = OPERATOR_TOUR_STEPS[boundedIndex];
  if (targetStep) {
    emitLifecycle({ type: 'step:enter', stepId: targetStep.id, fromStepId: null });
  }
}

function hasBlockingOverlay(): boolean {
  return Boolean(
    document.querySelector('[role="menu"], [role="dialog"]:not([data-testid="tour-dialog"]), [data-slot="popover"]'),
  );
}

function dismissAppOverlays(): void {
  if (typeof window === 'undefined' || !hasBlockingOverlay()) return;
  const backdrops = document.querySelectorAll<HTMLElement>('[data-slot="modal-backdrop"]');
  if (backdrops.length > 0) {
    backdrops.forEach(backdrop => backdrop.click());
    return;
  }
  if (document.querySelector('[role="menu"], [data-slot="popover"]')) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: KEY_ESCAPE, bubbles: true, cancelable: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: KEY_ESCAPE, bubbles: true, cancelable: true }));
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
  if (fromStep) {
    emitLifecycle({ type: 'step:leave', stepId: fromStep.id, toStepId: toStep?.id ?? null });
  }
  navigationDirection.value = boundedIndex > previousIndex ? 'next' : 'prev';
  activeStepIndex.value = boundedIndex;
  if (toStep) {
    emitLifecycle({ type: 'step:enter', stepId: toStep.id, fromStepId: fromStep?.id ?? null });
  }
}

/**
 * Avança para a próxima etapa ou conclui o tour caso esteja na última.
 */
export function nextStep(): void {
  const nextIndex = activeStepIndex.value + 1;
  if (nextIndex >= OPERATOR_TOUR_STEPS.length) {
    const lastStep = OPERATOR_TOUR_STEPS[activeStepIndex.value] ?? null;
    dismissAppOverlays();
    if (lastStep) emitLifecycle({ type: 'step:leave', stepId: lastStep.id, toStepId: null });
    emitLifecycle({ type: 'tour:exit', reason: 'complete' });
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
  const active = OPERATOR_TOUR_STEPS[activeStepIndex.value] ?? null;
  dismissAppOverlays();
  if (active) emitLifecycle({ type: 'step:leave', stepId: active.id, toStepId: null });
  emitLifecycle({ type: 'tour:exit', reason: 'skip' });
  persistTourCompleted();
  activeStepIndex.value = -1;
  navigationDirection.value = 'init';
}

/**
 * Exibe aviso de segurança para não rodar o guia ao vivo antes de iniciar o tour.
 */
function confirmAndStartTour(): void {
  void confirmDialog({
    title: 'Iniciar guia da interface?',
    description:
      'Evite usar o guia durante uma apresentação ao vivo. Ele abre e fecha menus, altera o que aparece na prévia e pode interromper a operação.',
    icon: 'alert',
    confirmLabel: 'Iniciar guia',
    cancelLabel: 'Cancelar',
  }).then(confirmed => {
    if (confirmed) startTour();
  });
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
  subscribeLifecycle,
  start: startTour,
  confirmAndStart: confirmAndStartTour,
  goTo: goToStep,
  next: nextStep,
  prev: prevStep,
  skip: skipTour,
};
