/**
 * @module apps/ui/src/core/platform/__tests__/client-log.test
 * @description Testes happy/sad/edge para formatação segura de erros em `formatUnknownError`.
 */

import { describe, expect, it } from 'bun:test';
import { formatUnknownError } from '../client-log';

describe('formatUnknownError', () => {
  it('formata strings, instâncias Error e objetos serializáveis (happy)', () => {
    expect(formatUnknownError('  falha tauri  ', 'fallback')).toBe('falha tauri');
    expect(formatUnknownError(new Error('boom'), 'fallback')).toBe('boom');
    expect(formatUnknownError({ code: 500 }, 'fallback')).toBe('{"code":500}');
  });

  it('retorna fallback para valores vazios, objeto vazio ou referência circular (sad/edge)', () => {
    expect(formatUnknownError('   ', 'fallback')).toBe('fallback');
    expect(formatUnknownError({}, 'fallback')).toBe('fallback');
    expect(formatUnknownError(null, 'fallback')).toBe('fallback');
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(formatUnknownError(circular, 'fallback')).toBe('fallback');
  });
});
