/**
 * @module slices/bible/ui/__tests__/bible-studio-context.test
 * @description Testes unitários do contexto scoped `BibleStudioContext`.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import {
  BibleStudioProvider,
  useBibleStudioContext,
  type BibleStudioContextValue,
} from '../context/BibleStudioContext';

function ConsumerTest() {
  const { liveVerseNumber } = useBibleStudioContext();
  return <div data-testid="live-verse">{liveVerseNumber}</div>;
}

describe('BibleStudioContext', () => {
  it('fornece o contexto corretamente para componentes filhos', () => {
    const mockValue: BibleStudioContextValue = {
      controller: {} as never,
      liveVerseNumber: 42,
    };

    const html = renderToString(
      <BibleStudioProvider value={mockValue}>
        <ConsumerTest />
      </BibleStudioProvider>,
    );

    expect(html).toContain('data-testid="live-verse"');
    expect(html).toContain('42');
  });

  it('lança erro quando useBibleStudioContext é consumido fora do BibleStudioProvider', () => {
    expect(() => {
      renderToString(<ConsumerTest />);
    }).toThrow('useBibleStudioContext must be used within a BibleStudioProvider');
  });
});
