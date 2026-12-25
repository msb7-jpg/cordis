/**
 * @module slices/navigation/ui/hooks/useMonitorConfigDraft
 * @description Hook de estado e persistência do rascunho de configuração do projetor e calibração física.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { toast } from '@ui/components/ui/sonner';
import { DEFAULT_PROJECTOR_CONFIG, type ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import { displayService } from '../services/display-service';

/**
 * Estado e ações do formulário de configuração do projetor.
 */
interface MonitorConfigDraftState {
  draft: ProjectorDisplayConfig;
  isSaving: boolean;
  savedNotice: boolean;
  updateDraft: (updater: (prev: ProjectorDisplayConfig) => ProjectorDisplayConfig) => void;
  persistDraft: (nextDraft: ProjectorDisplayConfig) => Promise<void>;
  updateCalibration: (patch: Partial<ProjectorDisplayConfig['calibration']>) => void;
  nudgeCalibration: (deltaX: number, deltaY: number) => void;
  resetCalibration: () => void;
}

/**
 * Gerencia o rascunho editável de configuração do projetor com sincronização e salvamento remoto.
 *
 * @param isOpen - Indica se o modal está aberto.
 * @param config - Configuração atual do projetor vinda do daemon.
 * @returns Estado e handlers do rascunho de configuração.
 */
export function useMonitorConfigDraft(isOpen: boolean, config: ProjectorDisplayConfig): MonitorConfigDraftState {
  const draft = useSignal<ProjectorDisplayConfig>(config);
  const isSaving = useSignal(false);
  const savedNotice = useSignal(false);

  useEffect(() => {
    if (isOpen) {
      draft.value = config;
      savedNotice.value = false;
    }
  }, [isOpen, config, draft, savedNotice]);

  const updateDraft = (updater: (prev: ProjectorDisplayConfig) => ProjectorDisplayConfig) => {
    draft.value = updater(draft.value);
  };

  const persistDraft = async (nextDraft: ProjectorDisplayConfig) => {
    draft.value = nextDraft;
    isSaving.value = true;
    savedNotice.value = false;
    try {
      await displayService.saveProjectorConfig(nextDraft);
      savedNotice.value = true;
      toast.success('Configuração de monitor aplicada.');
    } catch (error) {
      toast.error('Falha ao aplicar configuração do monitor', {
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      isSaving.value = false;
    }
  };

  const updateCalibration = (patch: Partial<ProjectorDisplayConfig['calibration']>) => {
    const current = draft.value.calibration;
    const nextCalibration = {
      offsetX: Math.max(-400, Math.min(400, patch.offsetX ?? current.offsetX)),
      offsetY: Math.max(-400, Math.min(400, patch.offsetY ?? current.offsetY)),
      scaleX: Math.max(0.5, Math.min(1.5, patch.scaleX ?? current.scaleX)),
      scaleY: Math.max(0.5, Math.min(1.5, patch.scaleY ?? current.scaleY)),
    };
    draft.value = { ...draft.value, calibration: nextCalibration };
  };

  const nudgeCalibration = (deltaX: number, deltaY: number) => {
    const current = draft.value;
    const nextDraft: ProjectorDisplayConfig = {
      ...current,
      calibration: {
        ...current.calibration,
        offsetX: Math.max(-400, Math.min(400, current.calibration.offsetX + deltaX)),
        offsetY: Math.max(-400, Math.min(400, current.calibration.offsetY + deltaY)),
      },
    };
    void persistDraft(nextDraft);
  };

  const resetCalibration = () => {
    const nextDraft: ProjectorDisplayConfig = {
      ...draft.value,
      calibration: { ...DEFAULT_PROJECTOR_CONFIG.calibration },
    };
    void persistDraft(nextDraft);
  };

  return {
    draft: draft.value,
    isSaving: isSaving.value,
    savedNotice: savedNotice.value,
    updateDraft,
    persistDraft,
    updateCalibration,
    nudgeCalibration,
    resetCalibration,
  };
}
