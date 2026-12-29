/**
 * @module slices/navigation/ui/hooks/useSettingsModalController
 * @description Controlador headless para edição JSONC com abas (`settings.json` e `keybindings.json`).
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { parseKeymapJsonc } from '@slices/keymap/contracts/keymap-contracts';
import {
  useKeymapRawQuery,
  useKeymapSchemaQuery,
  useResetKeymapMutation,
  useSaveRawKeymapMutation,
} from '@slices/keymap/ui/queries/keymap-queries';
import type { JsonEditorHandle } from '@ui/components/ui/json-editor';
import { useAsyncAction } from '@ui/core/hooks/useAsyncAction';
import { toast } from '@ui/components/ui/sonner';
import { parseSettingsJsonc } from '../../contracts/settings-contracts';
import { buildCordisSettingsTemplate } from '../../contracts/settings-template';
import {
  useSaveRawSettingsMutation,
  useSettingsSelect,
  useSettingsRawQuery,
  useSettingsSchemaQuery,
} from '../queries/settings-queries';

/** Aba ativa no modal unificado de configurações. */
type SettingsEditorTab = 'settings' | 'keymap';

const EDITOR_CONFIG = {
  settings: {
    schemaUri: 'cordis://settings.schema.json',
    modelUri: 'cordis://settings.json',
  },
  keymap: {
    schemaUri: 'cordis://keybindings.schema.json',
    modelUri: 'cordis://keybindings.json',
  },
} as const;

function validateTabText(tab: SettingsEditorTab, rawText: string): { ok: boolean; error: string | null } {
  const result = tab === 'settings' ? parseSettingsJsonc(rawText) : parseKeymapJsonc(rawText);
  return result.ok ? { ok: true, error: null } : { ok: false, error: result.error };
}

async function persistTabContent(options: {
  isKeymap: boolean;
  content: string;
  saveKeymap: (raw: string) => Promise<unknown>;
  saveSettings: (raw: string) => Promise<unknown>;
  onSaved: () => void;
}): Promise<void> {
  try {
    if (options.isKeymap) {
      await options.saveKeymap(options.content);
      options.onSaved();
      toast.success('Atalhos salvos');
      return;
    }
    await options.saveSettings(options.content);
    options.onSaved();
    toast.success('Configurações salvas');
  } catch (error: unknown) {
    toast.error(options.isKeymap ? 'Falha ao salvar atalhos' : 'Falha ao salvar configurações', {
      description: error instanceof Error ? error.message : 'Tente novamente.',
    });
  }
}

function formatActiveEditor(editorHandle: JsonEditorHandle | null, isValid: boolean, error: string | null): void {
  if (!isValid) {
    toast.error('Não foi possível formatar', { description: error ?? 'Corrija os erros primeiro.' });
    return;
  }
  editorHandle?.format();
}

function pickActiveTabState<TValue>(isKeymap: boolean, settingsValue: TValue, keymapValue: TValue): TValue {
  return isKeymap ? keymapValue : settingsValue;
}

/**
 * Gerencia queries, rascunhos independentes, validação JSONC e persistência das abas de configurações.
 *
 * @param isOpen - Indica se o modal está aberto.
 * @param onClose - Callback para fechar o modal.
 * @param initialTab - Aba inicial ao abrir (`settings` ou `keymap`).
 * @returns Estado reativo e ações prontas para o `SettingsModal`.
 */
export function useSettingsModalController(
  isOpen: boolean,
  onClose: () => void,
  initialTab: SettingsEditorTab = 'settings',
) {
  const activeTab = useSignal<SettingsEditorTab>(initialTab);
  const settingsDraft = useSignal<string | null>(null);
  const keymapDraft = useSignal<string | null>(null);
  const editorHandle = useSignal<JsonEditorHandle | null>(null);
  const saveAction = useAsyncAction();

  useEffect(() => {
    const idleApi = window as Window & {
      requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const preload = () => {
      void import('@ui/components/ui/json-editor');
    };
    if (idleApi.requestIdleCallback) {
      const idleId = idleApi.requestIdleCallback(preload, { timeout: 3000 });
      return () => idleApi.cancelIdleCallback?.(idleId);
    }
    const timerId = window.setTimeout(preload, 2500);
    return () => window.clearTimeout(timerId);
  }, []);

  const { data: editorPrefs } = useSettingsSelect(settings => settings.editor);
  const { data: settingsRaw = '' } = useSettingsRawQuery(isOpen);
  const { data: settingsSchema } = useSettingsSchemaQuery(isOpen);
  const saveRawSettings = useSaveRawSettingsMutation();

  const isKeymapTab = activeTab.value === 'keymap';
  const { data: keymapRaw = '' } = useKeymapRawQuery(isOpen && isKeymapTab);
  const { data: keymapSchema } = useKeymapSchemaQuery(isOpen && isKeymapTab);
  const saveRawKeymap = useSaveRawKeymapMutation();
  const resetKeymap = useResetKeymapMutation();

  const activeRaw = pickActiveTabState(isKeymapTab, settingsRaw, keymapRaw);
  const activeDraftSignal = pickActiveTabState(isKeymapTab, settingsDraft, keymapDraft);
  const currentText = activeDraftSignal.value ?? activeRaw;
  const validation = validateTabText(activeTab.value, currentText);
  const isDirty = currentText !== activeRaw;

  const handleClose = () => {
    settingsDraft.value = null;
    keymapDraft.value = null;
    onClose();
  };

  const handleFormat = () => formatActiveEditor(editorHandle.value, validation.ok, validation.error);

  const handleResetDefault = () => {
    if (!isKeymapTab) {
      settingsDraft.value = buildCordisSettingsTemplate();
      return;
    }
    void saveAction.run(async () => {
      await resetKeymap.mutateAsync();
      keymapDraft.value = null;
      toast.success('Atalhos restaurados');
    });
  };

  const handleSave = () => {
    if (!validation.ok || !isDirty) return;
    void saveAction.run(() =>
      persistTabContent({
        isKeymap: isKeymapTab,
        content: currentText,
        saveKeymap: raw => saveRawKeymap.mutateAsync(raw),
        saveSettings: raw => saveRawSettings.mutateAsync(raw),
        onSaved: () => {
          activeDraftSignal.value = null;
        },
      }),
    );
  };

  return {
    activeTab: activeTab.value,
    isKeymapTab,
    setActiveTab: (next: SettingsEditorTab) => {
      activeTab.value = next;
    },
    activeConfig: EDITOR_CONFIG[activeTab.value],
    activeSchema: pickActiveTabState(isKeymapTab, settingsSchema, keymapSchema),
    editorPrefs,
    hasLoadedContent: activeRaw.length > 0,
    currentText,
    setDraft: (nextValue: string) => {
      activeDraftSignal.value = nextValue;
    },
    canSave: isDirty && validation.ok && !saveAction.isPending,
    setEditorHandle: (handle: JsonEditorHandle | null) => {
      editorHandle.value = handle;
    },
    handleUndo: () => editorHandle.value?.undo(),
    handleRedo: () => editorHandle.value?.redo(),
    handleClose,
    handleFormat,
    handleResetDefault,
    handleSave,
  };
}
