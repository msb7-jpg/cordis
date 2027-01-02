/**
 * @module slices/media/ui/hooks/marquee-selection-helpers
 * @description Funções puras de apoio para seleção Marquee, intervalos e atalho `Ctrl/Cmd + A`.
 */

import { dialogStore } from '@ui/core/dialog/dialog-store';

/** Chave tipada para seleção total na grade de biblioteca (`Ctrl/Cmd + A`). */
const SELECT_ALL_KEY = 'a' as const;

const EDITABLE_TAG_NAMES: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const OVERLAY_SELECTOR = '[role="dialog"], [role="alertdialog"], [role="menu"], [data-radix-popper-content-wrapper]';
const MARQUEE_IGNORE_SELECTOR =
  '[data-selectable-id], button, input, [data-no-marquee], [data-slot="scroll-area-scrollbar"], [data-slot="scroll-area-thumb"], [role="scrollbar"]';
const TOUCH_POINTER_TYPE: string = 'touch';

/**
 * Determina se um `pointerdown` deve ser ignorado pelo gesto de seleção Marquee
 * (touch, botão não-esquerdo, controles/cards ou barra/gutter de rolagem).
 *
 * @param event - Evento de ponteiro recebido no contêiner rolável.
 * @param container - Elemento rolável monitorado pelo Marquee.
 * @returns Verdadeiro quando o gesto não deve iniciar seleção Marquee.
 */
export function shouldIgnoreMarqueeStart(event: React.PointerEvent<HTMLElement>, container: HTMLElement): boolean {
  if (event.button !== 0) return true;
  if (event.pointerType === TOUCH_POINTER_TYPE) return true;

  const target = event.target as HTMLElement | null;
  if (target?.closest(MARQUEE_IGNORE_SELECTOR)) return true;

  if (container.clientWidth > 0 && container.clientHeight > 0) {
    const rect = container.getBoundingClientRect();
    if (event.clientX >= rect.left + container.clientWidth || event.clientY >= rect.top + container.clientHeight) {
      return true;
    }
  }

  return false;
}

/** Ação de teclado reconhecida pelo hook de seleção em lote. */
type MarqueeKeyAction = 'escape' | 'delete';

/** Mapeamento de teclas para ações da seleção em lote. */
export const MARQUEE_KEY_ACTIONS: Partial<Record<string, MarqueeKeyAction>> = {
  Escape: 'escape',
  Delete: 'delete',
  Backspace: 'delete',
};

/** Coordenadas limítrofes de um retângulo de interseção. */
interface BoundsRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Verifica se dois retângulos de seleção possuem interseção.
 *
 * @param first - Retângulo do elemento selecionável no DOM.
 * @param second - Área do retângulo de seleção Marquee.
 * @returns Verdadeiro quando os retângulos se sobrepõem.
 */
export function rectsIntersect(first: DOMRect, second: BoundsRect): boolean {
  return (
    first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top
  );
}

/**
 * Constrói uma seleção por intervalo entre `anchorId` e `itemId`.
 *
 * @param orderedIds - Lista ordenada de IDs disponíveis.
 * @param anchorId - ID âncora inicial do intervalo.
 * @param itemId - ID final clicado.
 * @param current - Seleção atual antes da expansão.
 * @param additive - Mantém itens já selecionados quando verdadeiro.
 * @returns Novo conjunto de IDs ou `null` quando os limites não existem.
 */
export function buildRangeSelection(
  orderedIds: string[],
  anchorId: string,
  itemId: string,
  current: Set<string>,
  additive: boolean,
): Set<string> | null {
  const startIdx = orderedIds.indexOf(anchorId);
  const endIdx = orderedIds.indexOf(itemId);
  if (startIdx < 0 || endIdx < 0) return null;
  const rangeIds = orderedIds.slice(Math.min(startIdx, endIdx), Math.max(startIdx, endIdx) + 1);
  const next = additive ? new Set(current) : new Set<string>();
  for (const entryId of rangeIds) next.add(entryId);
  return next;
}

/**
 * Alterna a presença de um ID em um conjunto imutável de seleção.
 *
 * @param current - Conjunto atual de seleção.
 * @param itemId - ID a alternar.
 * @returns Novo conjunto de seleção.
 */
export function toggleSelectionId(current: Set<string>, itemId: string): Set<string> {
  const next = new Set(current);
  if (next.has(itemId)) next.delete(itemId);
  else next.add(itemId);
  return next;
}

/**
 * Indica se o alvo do evento é um campo editável onde `Ctrl+A` deve manter o comportamento nativo.
 *
 * @param target - Alvo do evento de teclado.
 * @returns Verdadeiro quando o foco está em campo editável.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return EDITABLE_TAG_NAMES.has(target.tagName) || target.isContentEditable;
}

/**
 * Indica se há modal, menu ou popover aberto acima da grade da biblioteca.
 *
 * @returns Verdadeiro quando existe overlay ativo na interface.
 */
export function hasOpenOverlay(): boolean {
  if (dialogStore.isOpen()) return true;
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector(OVERLAY_SELECTOR));
}

/**
 * Identifica o atalho `Ctrl/Cmd + A` sem `Shift`, `Alt` ou prevenção prévia.
 *
 * @param event - Evento de teclado interceptado.
 * @returns Verdadeiro quando corresponde ao atalho de seleção total.
 */
export function isSelectAllShortcut(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    !event.defaultPrevented &&
    event.key.toLowerCase() === SELECT_ALL_KEY
  );
}
