/**
 * @module slices/stage/ui/components/ActiveAlertQueueStack
 * @description Barra fina do alerta ativo com barra de progresso/cronômetro e linha expansível para a fila.
 */

import type { CSSProperties } from 'react';
import { useSignal } from '@preact/signals-react';
import { ChevronDown, ChevronRight, Trash2 } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';
import type { LiveStageState } from '../../contracts/stage-contracts';
import { useAlertCountdown } from '../hooks/useAlertCountdown';

/** Propriedades da barra de alerta ativo e fila expansível. */
export interface ActiveAlertQueueStackProps {
  activeAlert: NonNullable<LiveStageState['activeAlert']>;
  alertQueue: LiveStageState['alertQueue'];
  onClearAll: () => void;
}

/**
 * Renderiza o alerta ao vivo em uma barra compacta com progresso regressivo no rodapé,
 * cronômetro discreto e linha clicável para expandir ou limpar a fila.
 */
export function ActiveAlertQueueStack({ activeAlert, alertQueue, onClearAll }: ActiveAlertQueueStackProps) {
  const isExpanded = useSignal(false);
  const { progressPercent } = useAlertCountdown(activeAlert);
  const queueCount = alertQueue.length;
  const progressStyle = { '--alert-progress': `${progressPercent}%` } as CSSProperties;

  return (
    <div className="flex flex-col gap-1.5">
      <Surface
        tone="positive"
        border="positive"
        radius="lg"
        overflow="hidden"
        className="relative flex flex-col"
        data-testid="active-alert-banner"
      >
        <div className="flex items-center justify-between gap-3 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-1.5 shrink-0 rounded-full bg-live-foreground" aria-hidden="true" />
            <p className="min-w-0 truncate text-xs font-medium text-foreground">{activeAlert.message}</p>
          </div>
          <Button size="xs" variant="destructive" onClick={onClearAll} title="Ocultar alerta imediatamente">
            <Trash2 className="h-3 w-3" />
            <span>Remover</span>
          </Button>
        </div>

        {/* Full-width bottom countdown progress bar */}
        <Surface tone="positive" overflow="hidden" className="h-0.5 w-full" aria-hidden="true">
          <div
            data-testid="active-alert-progress-bar"
            className="h-full w-(--alert-progress) transition-all duration-100 ease-linear"
            style={progressStyle}
          >
            <Surface tone="live-solid" className="size-full" />
          </div>
        </Surface>
      </Surface>

      {queueCount > 0 && (
        <div className="flex flex-col">
          <div className="flex items-center justify-between px-1">
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                isExpanded.value = !isExpanded.value;
              }}
              aria-expanded={isExpanded.value}
              data-testid="alert-queue-toggle"
            >
              {isExpanded.value ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
              <span>
                {queueCount} {queueCount === 1 ? 'alerta aguardando na fila' : 'alertas aguardando na fila'}
              </span>
            </Button>
            <Button size="xs" variant="ghost" onClick={onClearAll}>
              <span className="text-destructive-foreground">Limpar fila</span>
            </Button>
          </div>

          <CollapsibleRegion isOpen={isExpanded.value}>
            <div className="pt-1.5">
              <Surface tone="canvas" border="all" radius="lg" overflow="hidden" data-testid="alert-queue-stack">
                <div className="max-h-40 divide-y divide-border-subtle overflow-y-auto">
                  {alertQueue.map((queuedAlert, queueIndex) => (
                    <div
                      key={`${queuedAlert.id}-${queueIndex}`}
                      className="flex items-center justify-between gap-3 px-3 py-2"
                    >
                      <p className="min-w-0 truncate text-caption text-foreground-soft">{queuedAlert.message}</p>
                      <span className="shrink-0 font-mono text-2xs tabular-nums text-subtle-foreground">
                        {queuedAlert.durationSeconds}s
                      </span>
                    </div>
                  ))}
                </div>
              </Surface>
            </div>
          </CollapsibleRegion>
        </div>
      )}
    </div>
  );
}
