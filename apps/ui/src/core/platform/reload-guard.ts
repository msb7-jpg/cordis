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
const BLOCKED_BROWSER_KEYS: ReadonlySet<string> = new Set(['F7']);
const PRINT_KEY = 'p' as const;
const FIND_KEY = 'f' as const;
const DOWNLOADS_KEY = 'j' as const;

/** Opções de guarda contra recarregamento acidental da janela do operador. */
interface ReloadGuardOptions {
  /** Retorna verdadeiro quando há áudio ou projeção ao vivo em andamento. */
  isActive: () => boolean;
  /** Bloqueia `Ctrl+R`/`Cmd+R`/`F5` e delega a confirmação ao diálogo customizado quando verdadeiro. */
  blockShortcuts?: boolean;
  /** Bloqueia aceleradores nativos do navegador (`Ctrl+J`, `Ctrl+P`, `Ctrl+F`, `F7`) inclusive em sub-apps desktop. */
  blockBrowserAccelerators?: boolean;
  /** Diálogo customizado exibido ao tentar recarregar via teclado; retorna `true` para prosseguir com reload. */
  onReloadRequest?: () => Promise<boolean>;
  /** Ação de recarregamento executada após confirmação (padrão: `window.location.reload()`). */
  performReload?: () => void;
}

/**
 * Indica se o atalho de teclado representa um recarregamento (`Ctrl+R`, `Ctrl+Shift+R`, `Cmd+R`, `Cmd+Shift+R` ou `F5`).
 *
 * @param event - Evento de teclado interceptado na fase de captura.
 * @returns Verdadeiro quando o atalho deve abrir o diálogo customizado de recarregamento.
 */
function isReloadShortcut(event: KeyboardEvent): boolean {
  if (RELOAD_FUNCTION_KEYS.has(event.key)) {
    return true;
  }
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;
  return hasPrimaryModifier && !event.altKey && RELOAD_LETTER_KEYS.has(event.key.toLowerCase());
}

function isInsideEditorOrInput(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('input, textarea, [contenteditable="true"]'));
}

function isBlockedBrowserAccelerator(event: KeyboardEvent): boolean {
  if (BLOCKED_BROWSER_KEYS.has(event.key)) {
    return true;
  }
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;
  if (!hasPrimaryModifier || event.altKey) return false;
  const lowered = event.key.toLowerCase();
  if (lowered === PRINT_KEY || lowered === DOWNLOADS_KEY) return true;
  if (lowered === FIND_KEY && !event.shiftKey && !isInsideEditorOrInput(event.target)) return true;
  return false;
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
  const {
    isActive,
    blockShortcuts = false,
    blockBrowserAccelerators = blockShortcuts,
    onReloadRequest,
    performReload = () => window.location.reload(),
  } = options;
  const isSubApp = SUB_APP_PATHS.has(window.location.pathname);

  let allowUnload = false;
  let dialogInFlight = false;

  const handleBeforeUnload = (event: BeforeUnloadEvent) => {
    if (isSubApp || allowUnload || bypassNextUnload || !isActive()) return;
    event.preventDefault();
    event.returnValue = '';
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (blockBrowserAccelerators && isBlockedBrowserAccelerator(event)) {
      event.preventDefault();
      return;
    }
    if (isSubApp || !blockShortcuts || !isActive() || !isReloadShortcut(event)) return;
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

  if (!isSubApp) {
    window.addEventListener('beforeunload', handleBeforeUnload);
  }
  const shouldListenKeyDown = blockBrowserAccelerators || (!isSubApp && blockShortcuts);
  if (shouldListenKeyDown) {
    window.addEventListener('keydown', handleKeyDown, { capture: true });
  }

  return () => {
    if (!isSubApp) {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    }
    if (shouldListenKeyDown) {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    }
  };
}
