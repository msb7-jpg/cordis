/**
 * @module slices/navigation/ui/components/MonitorConfigModal
 * @description Modal de configuração de monitores de saída, resolução, tipografia e calibração física do projetor (FEAT-010).
 */

import { X, Monitor, ExternalLink, Check } from 'lucide-react';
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
}

/**
 * Tela/modal para selecionar saída de vídeo, ajustar tipografia e calibrar deslocamento físico do projetor.
 */
export function MonitorConfigModal({
  isOpen,
  onClose,
  config,
  monitors,
  onOpenProjectorWindow,
}: MonitorConfigModalProps) {
  const {
    draft,
    isSaving,
    savedNotice,
    updateDraft,
    persistDraft,
    updateCalibration,
    nudgeCalibration,
    resetCalibration,
  } = useMonitorConfigDraft(isOpen, config);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        data-testid="monitor-config-modal"
        onClick={event => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-semibold text-white">Configuração de Monitores & Projetor</h2>
              <p className="text-[11px] text-zinc-400">
                Saída HDMI, resolução, escala tipográfica e deslocamento físico do projetor
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 text-xs">
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Monitores Detectados ({monitors.length})
              </span>
              <button
                type="button"
                onClick={() => onOpenProjectorWindow(draft.targetMonitorId)}
                className="flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition"
              >
                <ExternalLink className="h-3 w-3 text-zinc-400" />
                <span>Abrir Janela no Monitor</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {monitors.map(monitorItem => {
                const isActive = draft.targetMonitorId === monitorItem.id;
                return (
                  <button
                    key={monitorItem.id}
                    type="button"
                    onClick={() => updateDraft(prev => ({ ...prev, targetMonitorId: monitorItem.id }))}
                    className={`flex items-center justify-between rounded-lg border p-2.5 text-left transition ${
                      isActive
                        ? 'border-sky-400/70 bg-sky-950/25 ring-1 ring-sky-400/40'
                        : 'border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-medium text-zinc-100 truncate">{monitorItem.label}</p>
                      <p className="text-[10px] font-mono text-zinc-400 tabular-nums">
                        {monitorItem.width}×{monitorItem.height}
                        {monitorItem.isPrimary ? ' • Principal' : ' • Secundário'}
                      </p>
                    </div>
                    {isActive && <Check className="h-4 w-4 text-sky-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>

          <MonitorTypographySection draft={draft} onUpdateDraft={updateDraft} />

          <MonitorCalibrationSection
            calibration={draft.calibration}
            onNudge={nudgeCalibration}
            onCenterOffsets={() =>
              void persistDraft({
                ...draft,
                calibration: { ...draft.calibration, offsetX: 0, offsetY: 0 },
              })
            }
            onResetCalibration={resetCalibration}
            onUpdateCalibration={updateCalibration}
          />
        </div>

        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950 px-5 py-3">
          <span className="text-[11px] text-emerald-400">
            {savedNotice ? 'Calibração aplicada e sincronizada com o telão.' : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition"
            >
              Fechar
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void persistDraft(draft)}
              className="rounded-md bg-zinc-100 hover:bg-white px-4 py-1.5 text-xs font-semibold text-zinc-950 transition disabled:opacity-50"
            >
              {isSaving ? 'Aplicando...' : 'Aplicar Configurações'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
