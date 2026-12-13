/**
 * @module slices/navigation/ui/hooks/useProjectionThemeDraft
 * @description Hook de estado, carregamento de mídias visuais e persistência do Tema Global da projeção.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { mediaService } from '@slices/media/ui/services/media-service';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { DEFAULT_GLOBAL_THEME, type GlobalThemeConfig } from '../../contracts/projector-contracts';
import { displayService } from '../services/display-service';

/**
 * Estado e ações do editor de Tema Global da projeção.
 */
interface ProjectionThemeDraftState {
  draft: GlobalThemeConfig;
  visualMedia: MediaItem[];
  isSaving: boolean;
  savedNotice: boolean;
  updateDraft: (updater: (prev: GlobalThemeConfig) => GlobalThemeConfig) => void;
  resetDefaults: () => void;
  saveTheme: () => Promise<void>;
}

/**
 * Gerencia rascunho editável do Tema Global e lista de mídias visuais elegíveis.
 *
 * @param isOpen - Indica se o modal de tema está aberto.
 * @param globalTheme - Tema global atual sincronizado pelo daemon.
 * @returns Estado e handlers do editor de Tema Global.
 */
export function useProjectionThemeDraft(isOpen: boolean, globalTheme: GlobalThemeConfig): ProjectionThemeDraftState {
  const draft = useSignal<GlobalThemeConfig>(globalTheme);
  const visualMedia = useSignal<MediaItem[]>([]);
  const isSaving = useSignal(false);
  const savedNotice = useSignal(false);

  useEffect(() => {
    if (!isOpen) return;
    draft.value = globalTheme;
    savedNotice.value = false;
    mediaService
      .listMedia()
      .then(items => {
        visualMedia.value = items.filter(entry => entry.type !== 'AUDIO');
      })
      .catch(() => {
        visualMedia.value = [];
      });
  }, [isOpen, globalTheme, draft, visualMedia, savedNotice]);

  const updateDraft = (updater: (prev: GlobalThemeConfig) => GlobalThemeConfig) => {
    draft.value = updater(draft.value);
  };

  const resetDefaults = () => {
    draft.value = { ...DEFAULT_GLOBAL_THEME };
  };

  const saveTheme = async () => {
    isSaving.value = true;
    savedNotice.value = false;
    try {
      await displayService.saveGlobalTheme(draft.value);
      savedNotice.value = true;
    } finally {
      isSaving.value = false;
    }
  };

  return {
    draft: draft.value,
    visualMedia: visualMedia.value,
    isSaving: isSaving.value,
    savedNotice: savedNotice.value,
    updateDraft,
    resetDefaults,
    saveTheme,
  };
}
