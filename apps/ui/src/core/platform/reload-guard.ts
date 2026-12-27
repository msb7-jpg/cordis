/**
 * @module ui/core/platform/reload-guard
 * @description Proteção contra recarregamento acidental (`Ctrl+R`, `F5` e `beforeunload`) quando há áudio ou projeção ao vivo.
 */

const SUB_APP_PATHS: ReadonlySet<string> = new Set([
  '/projector',
  '/stage',
  '/broadcast',
  '/broadcast/',
  '/remote/preacher',
  '/remote/operator',
]);

const RELOAD_FUNCTION_KEYS: ReadonlySet<string> = new Set(['F5']);
const RELOAD_LETTER_KEYS: ReadonlySet<string> = new Set(['r']);

/** Opções de guarda contra recarregamento acidental da janela do operador. */
export interface ReloadGuardOptions {
  /** Retorna verdadeiro quando há áudio ou projeção ao vivo que seriam interrompidos ou desorientariam o operador. */
  isActive: () => boolean;
  /** Bloqueia `Ctrl+R`/`Cmd+R`/`F5` quando verdadeiro (use `Boolean(import.meta.env.PROD)` para manter DX em dev). */
  blockShortcuts?: boolean;
}

/**
 * Indica se o atalho de teclado representa um recarregamento simples (`Ctrl+R`, `Cmd+R` ou `F5`).
 * Mantém `Ctrl+Shift+R` / `Cmd+Shift+R` liberados para recarregamento forçado intencional.
 *
 * @param event - Evento de teclado interceptado na fase de captura.
 * @returns Verdadeiro quando o atalho deve ser bloqueado.
 */
function isReloadShortcut(event: KeyboardEvent): boolean {
  if (RELOAD_FUNCTION_KEYS.has(event.key) && !event.shiftKey) {
    return true;
  }
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;
  return hasPrimaryModifier && !event.shiftKey && !event.altKey && RELOAD_LETTER_KEYS.has(event.key.toLowerCase());
}

/**
 * Instala `beforeunload` condicional (e bloqueio de `Ctrl+R`/`F5` em produção) apenas na janela principal do operador.
 *
 * @param options - Opções de configuração da guarda (`isActive` e `blockShortcuts`).
 * @returns Função de limpeza que remove os listeners registrados.
 */
export function installReloadGuard(options: ReloadGuardOptions): () => void {
  const { isActive, blockShortcuts = false } = options;
  if (SUB_APP_PATHS.has(window.location.pathname)) {
    return () => {};
  }

  const handleBeforeUnload = (event: BeforeUnloadEvent) => {
    if (!isActive()) return;
    event.preventDefault();
    event.returnValue = '';
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!blockShortcuts || !isActive() || !isReloadShortcut(event)) return;
    event.preventDefault();
  };

  window.addEventListener('beforeunload', handleBeforeUnload);
  if (blockShortcuts) {
    window.addEventListener('keydown', handleKeyDown, { capture: true });
  }

  return () => {
    window.removeEventListener('beforeunload', handleBeforeUnload);
    if (blockShortcuts) {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    }
  };
}
