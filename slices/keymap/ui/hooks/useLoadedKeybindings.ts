/**
 * @module slices/keymap/ui/hooks/useLoadedKeybindings
 * @description Carrega `keybindings.json` do daemon e recarrega automaticamente ao receber `cordis:keymap-updated`.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { DEFAULT_KEYBINDINGS, type Keybinding } from '../../contracts/keymap-contracts';
import { keymapService } from '../services/keymap-service';

/**
 * Retorna a lista ativa de atalhos sincronizada com `keybindings.json` (com fallback para `DEFAULT_KEYBINDINGS`).
 *
 * @returns Array de `Keybinding` carregado do daemon ou padrão.
 */
export function useLoadedKeybindings(): Keybinding[] {
  const bindings = useSignal<Keybinding[]>(DEFAULT_KEYBINDINGS);

  useEffect(() => {
    let isActive = true;

    const loadKeymap = () => {
      keymapService
        .getKeymap()
        .then(config => {
          if (isActive && Array.isArray(config?.bindings) && config.bindings.length > 0) {
            bindings.value = config.bindings;
          }
        })
        .catch(() => {
          // Mantém DEFAULT_KEYBINDINGS em caso de falha de rede
        });
    };

    loadKeymap();
    window.addEventListener('cordis:keymap-updated', loadKeymap);
    return () => {
      isActive = false;
      window.removeEventListener('cordis:keymap-updated', loadKeymap);
    };
  }, [bindings]);

  return bindings.value;
}
