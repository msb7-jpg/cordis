/**
 * @module ui/core/platform/reload-guard
 * @description Proteção contra recarregamento acidental (`Ctrl+R`, `F5` e `beforeunload`) usando diálogo customizado.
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
interface ReloadGuardOptions {
  /** Retorna verdadeiro quando há áudio ou projeção ao vivo em andamento. */
  isActive: () => boolean;
  /** Bloqueia `Ctrl+R`/`Cmd+R`/`F5` e delega a confirmação ao diálogo customizado quando verdadeiro. */
  blockShortcuts?: boolean;
  /** Diálogo customizado exibido ao tentar recarregar via teclado; retorna `true` para prosseguir com reload. */
  onReloadRequest?: () => Promise<boolean>;
  /** Ação de recarregamento executada após confirmação (padrão: `window.location.reload()`). */
  performReload?: () => void;
}

/**
 * Indica se o atalho de teclado representa um recarregamento simples (`Ctrl+R`, `Cmd+R` ou `F5`).
 * Mantém `Ctrl+Shift+R` / `Cmd+Shift+R` liberados para recarregamento forçado intencional.
 *
 * @param event - Evento de teclado interceptado na fase de captura.
 * @returns Verdadeiro quando o atalho deve ser interceptado.
 */
function isReloadShortcut(event: KeyboardEvent): boolean {
  if (RELOAD_FUNCTION_KEYS.has(event.key) && !event.shiftKey) {
    return true;
  }
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;
  return hasPrimaryModifier && !event.shiftKey && !event.altKey && RELOAD_LETTER_KEYS.has(event.key.toLowerCase());
}

let bypassNextUnload = false;

/**
 * Libera o próximo evento `beforeunload` após uma confirmação customizada de saída/fechamento.
 */
export function allowNextUnload(): void {
  bypassNextUnload = true;
}

/**
 * Instala confirmação customizada para `Ctrl+R`/`F5` (sem popup nativo) e fallback `beforeunload` ao fechar a janela.
 *
 * @param options - Opções de configuração da guarda (`isActive`, `blockShortcuts`, `onReloadRequest`, `performReload`).
 * @returns Função de limpeza que remove os listeners registrados.
 */
export function installReloadGuard(options: ReloadGuardOptions): () => void {
  const { isActive, blockShortcuts = false, onReloadRequest, performReload = () => window.location.reload() } = options;
  if (SUB_APP_PATHS.has(window.location.pathname)) {
    return () => {};
  }

  let allowUnload = false;
  let dialogInFlight = false;

  const handleBeforeUnload = (event: BeforeUnloadEvent) => {
    if (allowUnload || bypassNextUnload || !isActive()) return;
    event.preventDefault();
    event.returnValue = '';
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!blockShortcuts || !isActive() || !isReloadShortcut(event)) return;
    event.preventDefault();
    if (!onReloadRequest || dialogInFlight) return;
    dialogInFlight = true;
    void onReloadRequest()
      .then(confirmed => {
        if (!confirmed) return;
        allowUnload = true;
        performReload();
      })
      .finally(() => {
        dialogInFlight = false;
      });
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
