/**
 * @module ui/core/errors/global-error-handlers
 * @description Listeners globais (`window.error` e `unhandledrejection`) com deduplicação e notificação discreta via Sonner.
 */

import { toast } from '@ui/components/ui/sonner';

const DEDUPE_WINDOW_MS = 5000;
const MAX_ERROR_DESCRIPTION_LENGTH = 160;
const IGNORED_ERROR_PATTERNS: readonly string[] = [
  'ResizeObserver loop completed with undelivered notifications',
  'ResizeObserver loop limit exceeded',
];

function extractErrorMessage(reason: unknown): string {
  if (reason instanceof Error) {
    return reason.message || reason.name;
  }
  if (typeof reason === 'string') {
    return reason;
  }
  return 'Erro assíncrono inesperado.';
}

/**
 * Normaliza e limita a mensagem exibida no toast para evitar stack traces extensos na UI.
 *
 * @param message - Mensagem bruta capturada pelo listener global.
 * @returns Descrição concisa com no máximo {@link MAX_ERROR_DESCRIPTION_LENGTH} caracteres.
 */
export function formatToastErrorDescription(message: string): string {
  const firstLine = (message.split(/\r?\n/, 1)[0] ?? '').trim();
  const withoutStack = firstLine.replace(/\s+at\s+\S+.*$/, '').trim();
  const normalized = (withoutStack || firstLine).replace(/\s+/g, ' ');
  if (normalized.length <= MAX_ERROR_DESCRIPTION_LENGTH) {
    return normalized;
  }
  return `${normalized.slice(0, MAX_ERROR_DESCRIPTION_LENGTH - 1).trimEnd()}…`;
}

function shouldIgnoreMessage(message: string): boolean {
  return IGNORED_ERROR_PATTERNS.some(pattern => message.includes(pattern));
}

/**
 * Registra listeners globais no `window` para capturar falhas fora do ciclo de render do React.
 *
 * @returns Função de limpeza que remove os listeners registrados.
 */
export function installGlobalErrorHandlers(): () => void {
  const recentMessages = new Map<string, number>();

  const notifyError = (source: string, message: string, rawError: unknown) => {
    if (shouldIgnoreMessage(message)) return;
    console.error(`[GlobalError:${source}]`, rawError);

    const now = Date.now();
    const lastSeen = recentMessages.get(message) ?? 0;
    if (now - lastSeen < DEDUPE_WINDOW_MS) return;
    recentMessages.set(message, now);

    toast.error('Ocorreu um erro inesperado', {
      description: formatToastErrorDescription(message),
    });
  };

  const handleWindowError = (event: ErrorEvent) => {
    const message = event.message || extractErrorMessage(event.error);
    notifyError('window.error', message, event.error ?? event.message);
  };

  const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    const message = extractErrorMessage(event.reason);
    notifyError('unhandledrejection', message, event.reason);
  };

  window.addEventListener('error', handleWindowError);
  window.addEventListener('unhandledrejection', handleUnhandledRejection);

  return () => {
    window.removeEventListener('error', handleWindowError);
    window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  };
}
