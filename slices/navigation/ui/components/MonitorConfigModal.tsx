/**
 * @module slices/navigation/ui/components/MonitorConfigModal
 * @description Modal de configuração de monitores de saída, resolução, tipografia e calibração física do projetor (FEAT-010).
 */

import { Monitor, ExternalLink, Check, RotateCcw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import type { MonitorDeviceInfo } from '../hooks/useMultiMonitor';
import { useMonitorConfigDraft } from '../hooks/useMonitorConfigDraft';
import { MonitorTypographySection } from './MonitorTypographySection';
import { MonitorCalibrationSection } from './MonitorCalibrationSection';

/**
 * Propriedades do modal de configuração de monitores e calibração do projetor.
 */
interface MonitorConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ProjectorDisplayConfig;
  monitors: MonitorDeviceInfo[];
  onOpenProjectorWindow: (targetMonitorId?: string) => void;
  onOpenTheme?: () => void;
}

const SAVE_STATUS_LABELS: Record<'idle' | 'saving' | 'saved', string> = {
  idle: 'Alterações aplicadas automaticamente',
  saving: 'Aplicando...',
  saved: 'Salvo automaticamente',
};

/**
 * Tela/modal para selecionar saída de vídeo, ajustar resolução e calibrar deslocamento físico do projetor.
 */
export function MonitorConfigModal({
  isOpen,
  onClose,
  config,
  monitors,
  onOpenProjectorWindow,
  onOpenTheme,
}: MonitorConfigModalProps) {
  const {
    draft,
    saveStatus,
    updateDraftImmediate,
    updateCalibration,
    nudgeCalibration,
    resetCalibration,
    resetAllDefaults,
  } = useMonitorConfigDraft(isOpen, config);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" height="content" align="top" testId="monitor-config-modal">
      <ModalHeader
        icon={<Monitor className="h-4 w-4" strokeWidth={1.75} />}
        title="Configuração de Monitores & Projetor"
        description="Saída HDMI, resolução e deslocamento físico do projetor"
        onClose={onClose}
      />

      <ModalBody padding="lg">
        <div className="flex flex-col gap-5 text-xs">
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label size="caption" tone="muted" uppercase>
                Monitores Detectados ({monitors.length})
              </Label>
              <Button variant="secondary" size="sm" onClick={() => onOpenProjectorWindow(draft.targetMonitorId)}>
                <ExternalLink className="h-3 w-3" />
                <span>Abrir Janela no Monitor</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {monitors.map(monitorItem => {
                const isActive = draft.targetMonitorId === monitorItem.id;
                return (
                  <Card
                    key={monitorItem.id}
                    variant={isActive ? 'selected' : 'default'}
                    padding="sm"
                    interactive
                    onClick={() => updateDraftImmediate(prev => ({ ...prev, targetMonitorId: monitorItem.id }))}
                    className="flex items-center justify-between text-left"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-medium text-foreground">{monitorItem.label}</p>
                      <p className="font-mono text-2xs tabular-nums text-muted-foreground">
                        {monitorItem.width}×{monitorItem.height}
                        {monitorItem.isPrimary ? ' • Principal' : ' • Secundário'}
                      </p>
                    </div>
                    {isActive && <Check className="h-4 w-4 shrink-0" />}
                  </Card>
                );
              })}
            </div>
          </section>

          <Surface border="top" padding="t-md">
            <MonitorTypographySection
              draft={draft}
              onUpdateDraft={updateDraftImmediate}
              onOpenTheme={
                onOpenTheme
                  ? () => {
                      onClose();
                      onOpenTheme();
                    }
                  : undefined
              }
            />
          </Surface>

          <Surface border="top" padding="t-md">
            <MonitorCalibrationSection
              calibration={draft.calibration}
              onNudge={nudgeCalibration}
              onCenterOffsets={() => updateCalibration({ offsetX: 0, offsetY: 0 })}
              onResetCalibration={resetCalibration}
              onUpdateCalibration={updateCalibration}
            />
          </Surface>
        </div>
      </ModalBody>

      <ModalFooter className="justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={resetAllDefaults}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar padrões</span>
          </Button>
          <span className="text-caption text-muted-foreground" data-testid="monitor-autosave-status">
            {SAVE_STATUS_LABELS[saveStatus]}
          </span>
        </div>
        <Button variant="secondary" size="sm" onClick={onClose}>
          Fechar
        </Button>
      </ModalFooter>
    </Modal>
  );
}
