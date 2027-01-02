/**
 * @module slices/navigation/ui/components/MonitorConfigModal
 * @description Modal de configuração de monitores de saída, resolução, tipografia e calibração física do projetor (FEAT-010).
 */

import { Monitor, ExternalLink, Check, Paintbrush, RotateCcw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import type { ProjectorDisplayConfig } from '../../../contracts/projector-contracts';
import type { MonitorDeviceInfo } from '../../hooks/useMultiMonitor';
import { useMonitorConfigDraft } from '../../hooks/useMonitorConfigDraft';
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

  const monitorGridClass = monitors.length <= 1 ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 gap-2 sm:grid-cols-2';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" height="content" align="top" testId="monitor-config-modal">
      <ModalHeader icon={<Monitor className="h-4 w-4" />} title="Monitores & Projetor" onClose={onClose} />

      <ModalBody padding="lg">
        <div className="flex flex-col gap-6 text-xs">
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <Label size="caption" tone="muted" uppercase>
                Monitores Detectados ({monitors.length})
              </Label>
              <Button variant="ghost" size="sm" onClick={() => onOpenProjectorWindow(draft.targetMonitorId)}>
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Abrir Janela no Monitor</span>
              </Button>
            </div>

            <div className={monitorGridClass}>
              {monitors.map(monitorItem => {
                const isActive = draft.targetMonitorId === monitorItem.id;
                return (
                  <Card
                    key={monitorItem.id}
                    variant={isActive ? 'selected' : 'muted'}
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

          <MonitorTypographySection draft={draft} onUpdateDraft={updateDraftImmediate} />

          <MonitorCalibrationSection
            calibration={draft.calibration}
            onNudge={nudgeCalibration}
            onCenterOffsets={() => updateCalibration({ offsetX: 0, offsetY: 0 })}
            onResetCalibration={resetCalibration}
            onUpdateCalibration={updateCalibration}
          />
        </div>
      </ModalBody>

      <ModalFooter className="justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={resetAllDefaults}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar padrões</span>
          </Button>
          {onOpenTheme && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onClose();
                onOpenTheme();
              }}
            >
              <Paintbrush className="h-3.5 w-3.5" />
              <span>Abrir Tema</span>
            </Button>
          )}
        </div>
        <span className="text-caption text-subtle-foreground" data-testid="monitor-autosave-status">
          {SAVE_STATUS_LABELS[saveStatus]}
        </span>
      </ModalFooter>
    </Modal>
  );
}
