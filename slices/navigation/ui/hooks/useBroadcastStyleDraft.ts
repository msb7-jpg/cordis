/**
 * @module slices/navigation/ui/hooks/useBroadcastStyleDraft
 * @description Estado de edição e persistência do estilo independente das Legendas ao Vivo.
 */

import { useSignal } from '@preact/signals-react';
import { toast } from '@ui/components/ui/sonner';
import type { StatefulButtonStatus } from '@ui/components/ui/stateful-button';
import { DEFAULT_BROADCAST_SETTINGS, type BroadcastSettings } from '../../contracts/broadcast-contracts';
import { displayService } from '../services/display-service';

/**
 * Gerencia o rascunho local, carregamento inicial e salvamento das configurações das Legendas ao Vivo.
 *
 * @param isOpen - Indica se o modal de estilo está aberto.
 * @returns Rascunho atual, status do botão de salvar e ações de atualização/reset/persistência.
 */
export function useBroadcastStyleDraft(isOpen: boolean) {
  const draft = useSignal<BroadcastSettings>(DEFAULT_BROADCAST_SETTINGS);
  const saveStatus = useSignal<StatefulButtonStatus>('idle');
  const loadedForOpen = useSignal(false);

  if (isOpen && !loadedForOpen.value) {
    loadedForOpen.value = true;
    void displayService
      .getBroadcastSettings()
      .then(settings => {
        draft.value = settings;
      })
      .catch(() => {
        toast.error('Não foi possível carregar o estilo das legendas.');
      });
  } else if (!isOpen && loadedForOpen.value) {
    loadedForOpen.value = false;
  }

  const updateDraft = (updater: (prev: BroadcastSettings) => BroadcastSettings) => {
    draft.value = updater(draft.value);
  };

  const resetDefaults = () => {
    draft.value = DEFAULT_BROADCAST_SETTINGS;
  };

  const saveSettings = async () => {
    saveStatus.value = 'pending';
    try {
      const saved = await displayService.saveBroadcastSettings(draft.value);
      draft.value = saved;
      saveStatus.value = 'success';
      toast.success('Estilo das legendas salvo');
      setTimeout(() => {
        saveStatus.value = 'idle';
      }, 1500);
    } catch {
      saveStatus.value = 'error';
      toast.error('Falha ao salvar o estilo das legendas.');
      setTimeout(() => {
        saveStatus.value = 'idle';
      }, 1800);
    }
  };

  return {
    draft: draft.value,
    saveStatus: saveStatus.value,
    updateDraft,
    resetDefaults,
    saveSettings,
  };
}
