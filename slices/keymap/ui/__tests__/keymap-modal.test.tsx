/**
 * @module slices/keymap/ui/__tests__/keymap-modal.test
 * @description Testes unitários garantindo que `KeymapModal` é somente leitura e filtra atalhos corretamente.
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { DEFAULT_KEYMAP_CONFIG } from '../../contracts/keymap-contracts';
import { KeymapModal } from '../components/KeymapModal';
import { filterKeybindings } from '../hooks/useKeymapModal';

describe('KeymapModal', () => {
  it('exibe atalhos agrupados sem botões de edição ou restauração', async () => {
    await renderInHappyDom(<KeymapModal isOpen onClose={() => undefined} />, async ({ container }) => {
      await new Promise(resolve => setTimeout(resolve, 20));
      const text = container.textContent ?? '';
      expect(text).toContain('Atalhos de Teclado');
      expect(text).toContain('Global');
      expect(text).toContain('Console do Operador');
      expect(container.querySelector('input')).not.toBeNull();
      expect(text).not.toContain('Editar atalhos (JSON)');
      expect(text).not.toContain('Restaurar');
    });
  });

  it('filtra atalhos por descrição, tecla ou ação e retorna vazio sem resultados', () => {
    const all = DEFAULT_KEYMAP_CONFIG.bindings;
    expect(filterKeybindings(all, '').length).toBe(all.length);
    expect(filterKeybindings(all, 'blackout').some(item => item.action === 'OUTPUT_BLACKOUT')).toBe(true);
    expect(filterKeybindings(all, 'f1').some(item => item.action === 'OUTPUT_BLACKOUT')).toBe(true);
    expect(filterKeybindings(all, 'zzznonexistentkeybinding')).toEqual([]);
  });
});
