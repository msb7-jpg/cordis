/**
 * @module slices/navigation/ui/__tests__/theme-typography-preview.test
 * @description Testes unitários para a prévia de tipografia (presets, badge 16:9 e guias de margem segura).
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { DEFAULT_GLOBAL_THEME } from '../../contracts/projector-contracts';
import { ThemeTypographyPreview } from '../components/theme-studio/ThemeTypographyPreview';

describe('ThemeTypographyPreview', () => {
  it('renderiza badge 16:9, presets de densidade e guia de margem segura ativo por padrão', async () => {
    await renderInHappyDom(<ThemeTypographyPreview draft={DEFAULT_GLOBAL_THEME} />, ({ container }) => {
      expect(Boolean(container.querySelector('[data-testid="theme-typography-preview"]'))).toBe(true);
      expect(Boolean(container.querySelector('[data-slot="aspect-fit-frame"]'))).toBe(true);
      expect(container.textContent).toContain('16:9');
      expect(container.textContent).toContain('2 linhas');
      expect(container.textContent).toContain('4 linhas');
      expect(container.textContent).toContain('Versículo');

      const guide = container.querySelector('[data-testid="safe-area-guide"]') as HTMLElement | null;
      expect(Boolean(guide)).toBe(true);
      expect(guide?.style.padding).toBe(`${DEFAULT_GLOBAL_THEME.safeAreaMarginPercent}%`);

      const toggleButton = Array.from(container.querySelectorAll('button')).find(btn =>
        btn.textContent?.includes('Guias de margem'),
      );
      expect(toggleButton?.getAttribute('aria-pressed')).toBe('true');
    });
  });

  it('aplica padding proporcional à margem segura customizada no guia visual', async () => {
    await renderInHappyDom(
      <ThemeTypographyPreview draft={{ ...DEFAULT_GLOBAL_THEME, safeAreaMarginPercent: 12 }} />,
      ({ container }) => {
        const guide = container.querySelector('[data-testid="safe-area-guide"]') as HTMLElement | null;
        expect(guide?.style.padding).toBe('12%');
      },
    );
  });
});
