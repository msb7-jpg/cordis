/**
 * @module slices/navigation/ui/components/OperatorTopBar
 * @description Barra superior do console do operador com identidade limpa, título editável do evento, busca global centralizada e controles críticos de saída.
 */

import { Download, Search, WifiOff } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Kbd, KbdGroup } from '@ui/components/ui/kbd';
import { Separator } from '@ui/components/ui/separator';
import { Surface } from '@ui/components/ui/surface';
import { tourStore } from '@ui/core/tour/tour-store';
import { cn } from '@ui/lib/utils';
import type {
  OperatorTopBarEventOptions,
  OperatorTopBarStatus,
  OperatorTopBarToolActions,
} from '../../types/topbar-types';
import { TopBarElapsedClock } from './TopBarElapsedClock';
import { TopBarEventMenu } from './TopBarEventMenu';
import { TopBarMonitorButton } from './TopBarMonitorButton';
import { TopBarStageStatusButtons } from './TopBarStageStatusButtons';
import { TopBarToolSlots } from './TopBarToolSlots';
import { TopBarToolsMenu } from './TopBarToolsMenu';
import { WindowControls } from './WindowControls';

/**
 * Propriedades da barra superior do console do operador.
 */
interface OperatorTopBarProps {
  status: OperatorTopBarStatus;
  event: OperatorTopBarEventOptions;
  tools: OperatorTopBarToolActions;
}

function TopBarUpdateButton({
  availableUpdateVersion,
  onOpenUpdate,
}: {
  availableUpdateVersion: string | null;
  onOpenUpdate?: () => void;
}) {
  if (!availableUpdateVersion || !onOpenUpdate) return null;
  return (
    <Button variant="positive" size="default" onClick={onOpenUpdate} title="Nova atualização disponível">
      <Download className="h-3.5 w-3.5 shrink-0" />
      <span className="hidden xl:inline">Atualização</span>
    </Button>
  );
}

function TopBarSearchCenter({ onOpenSpotlight }: { onOpenSpotlight: () => void }) {
  return (
    <div
      data-tour="search-center"
      data-testid="topbar-search-center"
      className="flex w-full min-w-0 max-w-lg flex-1 items-center justify-center gap-2"
    >
      <Button variant="secondary" size="default" onClick={onOpenSpotlight} className="min-w-0 flex-1 justify-between">
        <span className="flex min-w-0 items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate text-muted-foreground">Buscar louvor, versículo ou mídia...</span>
        </span>
        <KbdGroup className="ml-2 hidden shrink-0 xl:inline-flex">
          <Kbd variant="recessed" size="xs">
            Ctrl
          </Kbd>
          <Kbd variant="recessed" size="xs">
            K
          </Kbd>
        </KbdGroup>
      </Button>
    </div>
  );
}

function TopBarConnectionBadge({ isConnected }: { isConnected: boolean }) {
  if (isConnected) return null;
  return (
    <Badge
      variant="warning"
      size="sm"
      role="status"
      aria-live="polite"
      title="Reconectando ao serviço de projeção em segundo plano"
    >
      <WifiOff className="h-3 w-3 shrink-0 animate-pulse" aria-hidden="true" />
      <span className="hidden md:inline">Reconectando...</span>
    </Badge>
  );
}

/**
 * Renderiza o cabeçalho superior do operador com hierarquia Preparar, Operar e Monitorar.
 */
export function OperatorTopBar({ status, event, tools }: OperatorTopBarProps) {
  const isConnected = status.isConnected;
  const elevateHeaderForTour = tourStore.isHeaderElevated.value;

  return (
    <Surface
      as="header"
      tone="transparent"
      border="bottom"
      padding="px-md"
      gap="md"
      data-tauri-drag-region
      className={cn(
        'relative grid h-12 grid-cols-[minmax(0,1fr)_minmax(180px,1fr)_auto] items-center select-none xl:grid-cols-[minmax(0,1fr)_minmax(220px,auto)_minmax(0,1fr)]',
        elevateHeaderForTour ? 'z-50' : 'z-30',
      )}
    >
      <Surface
        tone="glass-canvas"
        glass="xl"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      />
      {elevateHeaderForTour && (
        <Surface tone="backdrop" aria-hidden="true" className="pointer-events-auto absolute inset-0 z-40" />
      )}
      <div data-tauri-drag-region className="flex min-w-0 items-center gap-3">
        <div
          data-tauri-drag-region
          className="flex shrink-0 items-center gap-2 text-xs font-semibold tracking-tight text-foreground"
        >
          <svg
            viewBox="0 0 32 32"
            shapeRendering="geometricPrecision"
            className="pointer-events-none h-6 w-6 shrink-0"
            role="img"
            aria-label="Cordis"
            data-slot="topbar-brand-mark"
          >
            <rect x="0" y="0" width="32" height="32" rx="8" className="fill-surface" />
            <polygon points="16,5 27,25 5,25" className="fill-foreground-secondary" />
            <polygon points="16,5 27,25 16,25" className="fill-foreground" />
            <polygon points="16,11 22,22 10,22" className="fill-surface" />
            <polygon points="16,14 12,22 16,22" className="fill-warning-soft" />
            <polygon points="16,14 20,22 16,22" className="fill-warning" />
          </svg>
          <span className="pointer-events-none hidden font-medium text-foreground-soft sm:inline">Cordis</span>
        </div>

        <span data-tauri-drag-region className="text-hover">
          /
        </span>

        <TopBarEventMenu event={event} />

        <Separator orientation="vertical" spacing="none" className="hidden h-4 lg:block" />
        <div className="hidden lg:flex">
          <TopBarToolSlots status={status} tools={tools} />
        </div>
      </div>

      <TopBarSearchCenter onOpenSpotlight={tools.onOpenSpotlight} />

      <div
        data-tauri-drag-region
        data-testid="topbar-right-controls"
        className="flex min-w-0 shrink-0 items-center justify-end gap-2"
      >
        <TopBarConnectionBadge isConnected={isConnected} />
        <TopBarUpdateButton
          availableUpdateVersion={status.availableUpdateVersion ?? null}
          onOpenUpdate={tools.onOpenUpdate}
        />
        <TopBarElapsedClock projectedAt={status.projectedAt} mode={status.projectionMode} />
        {tools.operation.onOpenMonitorConfig && (
          <TopBarMonitorButton
            monitorCount={status.monitorCount ?? 1}
            isOutputLive={Boolean(status.isOutputLive)}
            isBlackout={Boolean(status.isBlackout)}
            onOpenMonitorConfig={tools.operation.onOpenMonitorConfig}
          />
        )}
        <TopBarStageStatusButtons
          hasRunningTimer={Boolean(status.hasRunningTimer)}
          hasActivePastorMessage={Boolean(status.hasActivePastorMessage)}
          hasActiveAlert={Boolean(status.hasActiveAlert)}
          onOpenStageModal={tools.operation.onOpenStageModal}
          onOpenTimerModal={tools.operation.onOpenTimerModal}
          onOpenAlertsModal={tools.operation.onOpenAlertsModal}
        />
        <TopBarToolsMenu status={status} actions={tools} />
        <WindowControls />
      </div>
    </Surface>
  );
}
