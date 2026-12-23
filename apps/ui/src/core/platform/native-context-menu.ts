/**
 * @module ui/core/platform/native-context-menu
 * @description Bloqueia o menu de contexto padrão do navegador/WebView fora de campos editáveis para aproximar a experiência de um app nativo.
 */

const EDITABLE_TAG_NAMES = new Set(['INPUT', 'TEXTAREA']);

/**
 * Verifica se o elemento alvo deve manter o menu de contexto nativo (edição/colagem de texto).
 *
 * @param target - Elemento alvo recebido pelo evento `contextmenu`.
 * @returns Verdadeiro quando o alvo é um campo de texto ou região `contentEditable`.
 */
export function shouldAllowNativeContextMenu(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
    return false;
  }
  if (EDITABLE_TAG_NAMES.has(target.tagName)) {
    return true;
  }
  if (target.isContentEditable) {
    return true;
  }
  return target.closest('input, textarea, [contenteditable="true"], [contenteditable="plaintext-only"]') !== null;
}

/**
 * Instala um listener global em fase de bubble que suprime o menu de contexto nativo do navegador.
 * Menus customizados do Cordis continuam funcionando normalmente via `onContextMenu`.
 *
 * @returns Função de limpeza para remover o listener registrado.
 */
export function installNativeContextMenuGuard(): () => void {
  const handleContextMenu = (event: MouseEvent) => {
    if (shouldAllowNativeContextMenu(event.target)) {
      return;
    }
    event.preventDefault();
  };

  window.addEventListener('contextmenu', handleContextMenu);
  return () => {
    window.removeEventListener('contextmenu', handleContextMenu);
  };
}
