/**
 * @module ui/core/platform/open-external-url
 * @description Abre links externos `https://` no navegador padrão do sistema (Tauri desktop) ou em nova aba (Web).
 */

interface TauriInvokeWindow {
  __TAURI_INTERNALS__?: {
    invoke?: <TResult = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<TResult>;
  };
}

/**
 * Abre uma URL `https://` externa de forma segura no navegador do sistema operacional.
 *
 * @param url - Endereço `https://` absoluto.
 */
export async function openExternalUrl(url: string): Promise<void> {
  if (!url.startsWith('https://')) {
    return;
  }
  const invoke = (window as unknown as TauriInvokeWindow).__TAURI_INTERNALS__?.invoke;
  if (invoke) {
    try {
      await invoke('open_external_url', { url });
      return;
    } catch {
      // Fallback para binários antigos sem o comando `open_external_url`
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
