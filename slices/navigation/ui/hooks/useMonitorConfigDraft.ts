/**
 * @module slices/navigation/ui/hooks/useMonitorConfigDraft
 * @description Hook de estado e persistência do rascunho de configuração do projetor e calibração física.
 */

import { useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import { toast } from '@ui/components/ui/sonner';
import { DEFAULT_PROJECTOR_CONFIG, type ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import { displayService } from '../services/display-service';

const SLIDER_AUTOSAVE_DEBOUNCE_MS = 250;

/** Estado visual discreto da persistência automática do modal de monitores. */
type MonitorSaveStatus = 'idle' | 'saving' | 'saved';

/**
 * Estado e ações do formulário auto-apply de configuração do projetor.
 */
interface MonitorConfigDraftState {
  draft: ProjectorDisplayConfig;
  saveStatus: MonitorSaveStatus;
  updateDraftImmediate: (updater: (prev: ProjectorDisplayConfig) => ProjectorDisplayConfig) => void;
  updateCalibration: (patch: Partial<ProjectorDisplayConfig['calibration']>) => void;
  nudgeCalibration: (deltaX: number, deltaY: number) => void;
  resetCalibration: () => void;
  resetAllDefaults: () => void;
}

/**
 * Gerencia o rascunho de configuração do projetor com persistência automática (silenciosa em micro-ajustes).
 *
 * @param isOpen - Indica se o modal está aberto.
 * @param config - Configuração atual do projetor vinda do daemon.
 * @returns Estado e handlers do formulário auto-apply.
 */
export function useMonitorConfigDraft(isOpen: boolean, config: ProjectorDisplayConfig): MonitorConfigDraftState {
  const draft = useSignal<ProjectorDisplayConfig>(config);
  const saveStatus = useSignal<MonitorSaveStatus>('idle');
  const debounceTimerRef = useRef<number | null>(null);

  const clearDebounce = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (isOpen) {
      draft.value = config;
      saveStatus.value = 'idle';
    } else {
      clearDebounce();
    }
    return () => clearDebounce();
  }, [isOpen, config, draft, saveStatus]);

  const persistDraft = async (nextDraft: ProjectorDisplayConfig, successMessage?: string) => {
    draft.value = nextDraft;
    saveStatus.value = 'saving';
    try {
      await displayService.saveProjectorConfig(nextDraft);
      saveStatus.value = 'saved';
      if (successMessage) {
        toast.success(successMessage);
      }
    } catch (error) {
      saveStatus.value = 'idle';
      toast.error('Falha ao aplicar configuração do monitor', {
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    }
  };

  const schedulePersist = (nextDraft: ProjectorDisplayConfig) => {
    draft.value = nextDraft;
    saveStatus.value = 'saving';
    clearDebounce();
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void persistDraft(nextDraft);
    }, SLIDER_AUTOSAVE_DEBOUNCE_MS);
  };

  const updateDraftImmediate = (updater: (prev: ProjectorDisplayConfig) => ProjectorDisplayConfig) => {
    clearDebounce();
    void persistDraft(updater(draft.value));
  };

  const updateCalibration = (patch: Partial<ProjectorDisplayConfig['calibration']>) => {
    const current = draft.value.calibration;
    const nextCalibration = {
      offsetX: Math.max(-400, Math.min(400, patch.offsetX ?? current.offsetX)),
      offsetY: Math.max(-400, Math.min(400, patch.offsetY ?? current.offsetY)),
      scaleX: Math.max(0.5, Math.min(1.5, patch.scaleX ?? current.scaleX)),
      scaleY: Math.max(0.5, Math.min(1.5, patch.scaleY ?? current.scaleY)),
    };
    schedulePersist({ ...draft.value, calibration: nextCalibration });
  };

  const nudgeCalibration = (deltaX: number, deltaY: number) => {
    clearDebounce();
    const current = draft.value;
    void persistDraft({
      ...current,
      calibration: {
        ...current.calibration,
        offsetX: Math.max(-400, Math.min(400, current.calibration.offsetX + deltaX)),
        offsetY: Math.max(-400, Math.min(400, current.calibration.offsetY + deltaY)),
      },
    });
  };

  const resetCalibration = () => {
    clearDebounce();
    void persistDraft({
      ...draft.value,
      calibration: { ...DEFAULT_PROJECTOR_CONFIG.calibration },
    });
  };

  const resetAllDefaults = () => {
    clearDebounce();
    void persistDraft(
      {
        ...draft.value,
        targetMonitorId: DEFAULT_PROJECTOR_CONFIG.targetMonitorId,
        autoPresentOnSecondary: DEFAULT_PROJECTOR_CONFIG.autoPresentOnSecondary,
        aspectRatio: DEFAULT_PROJECTOR_CONFIG.aspectRatio,
        resolution: { ...DEFAULT_PROJECTOR_CONFIG.resolution },
        calibration: { ...DEFAULT_PROJECTOR_CONFIG.calibration },
      },
      'Configurações de exibição restauradas.',
    );
  };

  return {
    draft: draft.value,
    saveStatus: saveStatus.value,
    updateDraftImmediate,
    updateCalibration,
    nudgeCalibration,
    resetCalibration,
    resetAllDefaults,
  };
}
