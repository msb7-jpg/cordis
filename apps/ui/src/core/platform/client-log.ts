/**
 * @module ui/core/platform/client-log
 * @description Envia erros críticos do frontend (updater, uncaught, WS) para o log rotativo JSONL do daemon.
 */

const EMPTY_JSON_OBJECT = '{}' as const;

/**
 * Formata qualquer valor de erro (inclusive rejeições em string do Tauri v2) em mensagem legível.
 *
 * @param error - Valor de erro capturado.
 * @param fallback - Mensagem padrão caso não seja possível extrair detalhes.
 * @returns Texto descritivo seguro para exibição ou registro.
 */
export function formatUnknownError(error: unknown, fallback: string): string {
  if (typeof error === 'string' && error.trim()) return error.trim();
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  if (error && typeof error === 'object') {
    try {
      const serialized = JSON.stringify(error);
      if (serialized && serialized !== EMPTY_JSON_OBJECT) return serialized;
    } catch {
      // ignora erro de serialização circular
    }
  }
  return fallback;
}

/**
 * Registra um erro ou aviso crítico do cliente no arquivo rotativo de logs do daemon (melhor esforço).
 *
 * @param level - Severidade da entrada.
 * @param moduleName - Nome lógico do módulo de origem.
 * @param message - Mensagem resumida do evento.
 * @param data - Metadados estruturados opcionais.
 */
export function reportClientLog(
  level: 'warn' | 'error' | 'info',
  moduleName: string,
  message: string,
  data?: Record<string, unknown>,
): void {
  if (typeof fetch !== 'function') return;
  void fetch('/api/diagnostics/client-log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ level, module: moduleName, message, data }),
  }).catch(() => {
    // evita loop de erro quando o daemon não está acessível
  });
}
