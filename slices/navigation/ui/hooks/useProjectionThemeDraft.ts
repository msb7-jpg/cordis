/**
 * @module slices/navigation/ui/hooks/useProjectionThemeDraft
 * @description Hook de estado, carregamento isolado de fundos (`WORSHIP_BG` / `BIBLE_BG`) e persistência do Tema Global.
 */

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import { toast } from '@ui/components/ui/sonner';
import { mediaService } from '@slices/media/ui/services/media-service';
import type { BackgroundMediaScope, MediaItem } from '@slices/media/contracts/media-contracts';
import { DEFAULT_GLOBAL_THEME, type GlobalThemeConfig } from '../../contracts/projector-contracts';
import { displayService } from '../services/display-service';

/** Estado e ações do editor de Tema Global da projeção. */
interface ProjectionThemeDraftState {
  draft: GlobalThemeConfig;
  worshipBackgrounds: MediaItem[];
  bibleBackgrounds: MediaItem[];
  worshipInputRef: RefObject<HTMLInputElement | null>;
  bibleInputRef: RefObject<HTMLInputElement | null>;
  isSaving: boolean;
  isUploadingScope: BackgroundMediaScope | null;
  savedNotice: boolean;
  updateDraft: (updater: (prev: GlobalThemeConfig) => GlobalThemeConfig) => void;
  uploadBackgrounds: (files: FileList | null, scope: BackgroundMediaScope) => Promise<void>;
  deleteBackground: (itemId: string, scope: BackgroundMediaScope) => Promise<void>;
  openBackgroundFolder: (scope: BackgroundMediaScope) => Promise<void>;
  resetDefaults: () => void;
  saveTheme: () => Promise<void>;
}

/**
 * Gerencia rascunho editável do Tema Global e as bibliotecas isoladas de fundos de Louvor e Bíblia.
 *
 * @param isOpen - Indica se o modal de tema está aberto.
 * @param globalTheme - Tema global atual sincronizado pelo daemon.
 * @returns Estado e handlers do editor de Tema Global.
 */
export function useProjectionThemeDraft(isOpen: boolean, globalTheme: GlobalThemeConfig): ProjectionThemeDraftState {
  const draft = useSignal<GlobalThemeConfig>(globalTheme);
  const worshipBackgrounds = useSignal<MediaItem[]>([]);
  const bibleBackgrounds = useSignal<MediaItem[]>([]);
  const isSaving = useSignal(false);
  const isUploadingScope = useSignal<BackgroundMediaScope | null>(null);
  const savedNotice = useSignal(false);
  const worshipInputRef = useRef<HTMLInputElement | null>(null);
  const bibleInputRef = useRef<HTMLInputElement | null>(null);

  const loadScopeItems = useCallback(
    async (scope: BackgroundMediaScope) => {
      const items = await mediaService.listMedia(undefined, undefined, scope).catch(() => []);
      const visuals = items.filter(entry => entry.type !== 'AUDIO');
      if (scope === 'WORSHIP_BG') worshipBackgrounds.value = visuals;
      else bibleBackgrounds.value = visuals;
    },
    [worshipBackgrounds, bibleBackgrounds],
  );

  useEffect(() => {
    if (!isOpen) return;
    draft.value = globalTheme;
    savedNotice.value = false;
    void loadScopeItems('WORSHIP_BG');
    void loadScopeItems('BIBLE_BG');
  }, [isOpen, globalTheme, draft, savedNotice, loadScopeItems]);

  const uploadBackgrounds = async (files: FileList | null, scope: BackgroundMediaScope) => {
    if (!files || files.length === 0) return;
    isUploadingScope.value = scope;
    try {
      let lastUploaded: MediaItem | null = null;
      for (const file of Array.from(files)) {
        lastUploaded = await mediaService.uploadFile(file, '', undefined, scope);
      }
      await loadScopeItems(scope);
      if (lastUploaded) {
        const layer = {
          type: lastUploaded.type === 'VIDEO' ? ('video' as const) : ('image' as const),
          source: `/api/media/stream/${encodeURIComponent(lastUploaded.id)}`,
          loop: lastUploaded.type === 'VIDEO',
          muted: true,
        };
        draft.value =
          scope === 'WORSHIP_BG'
            ? { ...draft.value, defaultBackground: layer }
            : { ...draft.value, bibleBackground: layer };
      }
    } finally {
      isUploadingScope.value = null;
    }
  };

  const deleteBackground = async (itemId: string, scope: BackgroundMediaScope) => {
    const confirmed = await confirmDialog({
      title: 'Excluir Fundo',
      description: 'Deseja excluir este plano de fundo?',
      confirmLabel: 'Excluir',
      destructive: true,
    });
    if (!confirmed) return;
    await mediaService.deleteItem(itemId);
    await loadScopeItems(scope);
    toast.info('Plano de fundo excluído.');
  };

  const openBackgroundFolder = async (scope: BackgroundMediaScope) => {
    await mediaService.openLocalFolder(undefined, undefined, scope);
  };

  const saveTheme = async () => {
    isSaving.value = true;
    savedNotice.value = false;
    try {
      await displayService.saveGlobalTheme(draft.value);
      savedNotice.value = true;
      toast.success('Tema Global salvo e sincronizado.');
    } catch (error) {
      toast.error('Falha ao salvar Tema Global', {
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      isSaving.value = false;
    }
  };

  return {
    draft: draft.value,
    worshipBackgrounds: worshipBackgrounds.value,
    bibleBackgrounds: bibleBackgrounds.value,
    worshipInputRef,
    bibleInputRef,
    isSaving: isSaving.value,
    isUploadingScope: isUploadingScope.value,
    savedNotice: savedNotice.value,
    updateDraft: updater => {
      draft.value = updater(draft.value);
    },
    uploadBackgrounds,
    deleteBackground,
    openBackgroundFolder,
    resetDefaults: () => {
      draft.value = { ...DEFAULT_GLOBAL_THEME };
    },
    saveTheme,
  };
}
