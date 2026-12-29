/**
 * @module ui/core/errors/__tests__/global-error-handlers.test
 * @description Testes unitários para sanitização e truncamento de mensagens de erro exibidas no toast global.
 */

import { describe, expect, it } from 'bun:test';
import { formatToastErrorDescription } from '../global-error-handlers';

describe('formatToastErrorDescription', () => {
  it('remove stack traces inline e mantém apenas o resumo do erro', () => {
    const raw =
      'Uncaught Error: [createInstance] _a6 depends on UNKNOWN service treeViewsDndService. at _InstantiationService._throwIfStrict (http://localhost:3000/chunk.js:9090:13)';
    expect(formatToastErrorDescription(raw)).toBe(
      'Uncaught Error: [createInstance] _a6 depends on UNKNOWN service treeViewsDndService.',
    );
  });

  it('remove linhas subsequentes de erro multilinha', () => {
    const raw = 'Falha ao carregar editor\n    at Object.init (file.js:10:2)\n    at main (index.js:1:1)';
    expect(formatToastErrorDescription(raw)).toBe('Falha ao carregar editor');
  });

  it('trunca mensagens muito longas em até 160 caracteres com reticências', () => {
    const raw = 'A'.repeat(240);
    const formatted = formatToastErrorDescription(raw);
    expect(formatted.length).toBeLessThanOrEqual(160);
    expect(formatted.endsWith('…')).toBe(true);
  });
});
