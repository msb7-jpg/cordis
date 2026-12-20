/**
 * @module slices/navigation/ui/components/OutputMonitorPanel
 * @description Coluna da direita com header simplificado de monitores, preview 16:9 fiel, controles de saída, player unificado e botão de Tema Global (FEAT-010, FEAT-013).
 */

import { useSignal } from '@preact/signals-react';
import { ExternalLink, Monitor, Clock, Palette } from 'lucide-react';
import type { ScreenState } from '@lumen/core';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { UnifiedMediaPlayerPanel } from '@slices/media/ui/components/UnifiedMediaPlayerPanel';
import { ResizableSplitPane } from '@ui/components/ui/ResizableSplitPane';
import {
  DEFAULT_GLOBAL_THEME,
  DEFAULT_PROJECTOR_CONFIG,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts';
import { useMultiMonitor } from '../hooks/useMultiMonitor';
import { useElapsedClock } from '../hooks/useElapsedClock';
import { ProjectorScreen } from './ProjectorScreen';
import { OutputControlsToolbar } from './OutputControlsToolbar';
import { MonitorConfigModal } from './MonitorConfigModal';
import { ProjectionThemeModal } from './ProjectionThemeModal';

/**
 * Propriedades do painel lateral direito de saída e monitoramento ao vivo.
 */
interface OutputMonitorPanelProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'freeze') => void;
}

function formatElapsedProjection(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Painel direito do console com monitor de saída 16:9, player unificado e atalhos de configuração.
 */
export function OutputMonitorPanel({
  state,
  stageState,
  projectorConfig = DEFAULT_PROJECTOR_CONFIG,
  globalTheme = DEFAULT_GLOBAL_THEME,
  onToggleOutputControl,
}: OutputMonitorPanelProps) {
  const isMonitorModalOpen = useSignal(false);
  const isThemeModalOpen = useSignal(false);
  const { monitors, openProjectorWindow } = useMultiMonitor();
  const elapsedSeconds = useElapsedClock(state.projectedAt, state.mode);

  const isOutputLive = state.mode !== 'EMPTY' && !state.outputControl.blackout;
  const monitorCountLabel = monitors.length === 1 ? '1 Monitor' : `${monitors.length} Monitores`;

  return (
    <section className="flex h-full flex-col bg-zinc-950 p-3 border-l border-zinc-800/80 overflow-hidden">
      <ResizableSplitPane
        direction="vertical"
        initialSizes={[42, 58]}
        minSizes={[25, 25]}
        storageKey="lumen-split-output-vertical"
        className="flex-1 gap-2"
      >
        <div className="flex flex-col gap-2 overflow-y-auto pb-1">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="monitor-config-button"
              onClick={() => {
                isMonitorModalOpen.value = true;
              }}
              title="Configurar monitores, resolução e calibração física do projetor"
              className="flex items-center gap-1.5 rounded-md border border-zinc-800/80 bg-zinc-900/70 hover:bg-zinc-800 px-2 py-1 text-[11px] font-medium text-zinc-200 transition min-w-0"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                  state.outputControl.blackout
                    ? 'bg-red-500'
                    : isOutputLive
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-zinc-600'
                }`}
              />
              <Monitor className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{monitorCountLabel}</span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {state.mode !== 'EMPTY' && state.projectedAt && (
                <span
                  title="Tempo decorrido de projeção do item atual"
                  className="flex items-center gap-1 rounded-md bg-zinc-900 px-1.5 py-0.5 tabular-nums font-mono text-[10px] font-medium text-zinc-300 border border-zinc-800"
                >
                  <Clock className="h-2.5 w-2.5 text-zinc-400" />
                  <span>{formatElapsedProjection(elapsedSeconds)}</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => openProjectorWindow(projectorConfig.targetMonitorId)}
                title="Abrir janela externa de projeção para o monitor configurado"
                className="flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 border border-zinc-800 transition shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
                <span>Abrir Telão</span>
              </button>
            </div>
          </div>

          <div
            data-testid="output-monitor-canvas"
            className="relative aspect-video w-full shrink-0 rounded-lg bg-black overflow-hidden border border-zinc-800/80 transition"
          >
            <ProjectorScreen
              state={state}
              stageState={stageState}
              config={projectorConfig}
              globalTheme={globalTheme}
              isPreview={true}
            />
          </div>

          <div className="flex items-center justify-start pt-0.5">
            <OutputControlsToolbar outputControl={state.outputControl} onToggleOutputControl={onToggleOutputControl} />
          </div>
        </div>

        <div className="flex h-full flex-col gap-2 overflow-hidden pt-1">
          <div className="flex-1 min-h-0 overflow-y-auto">
            <UnifiedMediaPlayerPanel state={state} />
          </div>

          <div className="flex items-center justify-between border-t border-zinc-800/80 pt-2 shrink-0">
            <button
              type="button"
              data-testid="projection-theme-button"
              onClick={() => {
                isThemeModalOpen.value = true;
              }}
              title="Configurar Tema Global da Projeção (fundo padrão, Bíblia e tipografia)"
              className="flex items-center gap-1.5 rounded-md border border-zinc-800/80 bg-zinc-900/70 hover:bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition"
            >
              <Palette className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              <span>Tema</span>
            </button>
            {globalTheme.defaultBackground.type !== 'none' && (
              <span className="text-[10px] text-zinc-500 truncate max-w-[140px]">Tema global ativo</span>
            )}
          </div>
        </div>
      </ResizableSplitPane>

      <MonitorConfigModal
        isOpen={isMonitorModalOpen.value}
        onClose={() => {
          isMonitorModalOpen.value = false;
        }}
        config={projectorConfig}
        monitors={monitors}
        onOpenProjectorWindow={openProjectorWindow}
      />

      <ProjectionThemeModal
        isOpen={isThemeModalOpen.value}
        onClose={() => {
          isThemeModalOpen.value = false;
        }}
        globalTheme={globalTheme}
      />
    </section>
  );
}
