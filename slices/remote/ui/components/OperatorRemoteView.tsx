/**
 * @module slices/remote/ui/components/OperatorRemoteView
 * @description Console Web Móvel do Operador via QR Code (`/remote/operator` - RF-26B).
 */

import { useSignal } from '@preact/signals-react';
import { ChevronLeft, ChevronRight, BookOpen, Bell, ListMusic, MonitorOff } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';
import { OperatorRemoteControlTab } from './OperatorRemoteControlTab';
import { OperatorRemoteSecondaryTabs } from './OperatorRemoteSecondaryTabs';

/**
 * Propriedades do console web móvel do operador.
 */
interface OperatorRemoteViewProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  dispatch: (command: ActionCommand) => void;
}

type OperatorRemoteTab = 'control' | 'liturgy' | 'bible' | 'alerts';

/**
 * Aplicação Web Móvel do Operador (`/remote/operator`).
 */
export function OperatorRemoteView({
  state,
  stageState,
  projectorConfig,
  globalTheme,
  dispatch,
}: OperatorRemoteViewProps) {
  const activeTab = useSignal<OperatorRemoteTab>('control');

  return (
    <Surface tone="canvas" className="flex min-h-screen w-full flex-col select-none">
      <Surface
        as="header"
        tone="canvas"
        border="bottom"
        padding="x-md"
        className="flex min-h-12 items-center justify-between"
      >
        <span className="max-w-44 truncate text-sm font-medium text-foreground-soft">
          {state.foreground.title || 'Telão Ativo'}
        </span>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          Slide {state.foreground.slideIndex + 1}/{Math.max(1, state.foreground.totalSlides)}
        </span>
      </Surface>

      <Surface as="nav" tone="canvas" border="bottom" padding="xs" gap="xs" className="grid grid-cols-4">
        <Button
          size="touch"
          variant={activeTab.value === 'control' ? 'subtle' : 'ghost'}
          onClick={() => {
            activeTab.value = 'control';
          }}
        >
          <MonitorOff className="h-4 w-4" />
          <span>Saída</span>
        </Button>
        <Button
          size="touch"
          variant={activeTab.value === 'liturgy' ? 'subtle' : 'ghost'}
          onClick={() => {
            activeTab.value = 'liturgy';
          }}
        >
          <ListMusic className="h-4 w-4" />
          <span>Culto</span>
        </Button>
        <Button
          size="touch"
          variant={activeTab.value === 'bible' ? 'subtle' : 'ghost'}
          onClick={() => {
            activeTab.value = 'bible';
          }}
        >
          <BookOpen className="h-4 w-4" />
          <span>Bíblia</span>
        </Button>
        <Button
          size="touch"
          variant={activeTab.value === 'alerts' ? 'subtle' : 'ghost'}
          onClick={() => {
            activeTab.value = 'alerts';
          }}
        >
          <Bell className="h-4 w-4" />
          <span>Alertas</span>
        </Button>
      </Surface>

      <main className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        {activeTab.value === 'control' ? (
          <OperatorRemoteControlTab
            state={state}
            stageState={stageState}
            projectorConfig={projectorConfig}
            globalTheme={globalTheme}
            dispatch={dispatch}
          />
        ) : (
          <OperatorRemoteSecondaryTabs activeTab={activeTab.value} state={state} dispatch={dispatch} />
        )}
      </main>

      <Surface as="footer" tone="canvas" border="top" padding="md" gap="md" className="grid grid-cols-2">
        <Button variant="secondary" size="xl" onClick={() => dispatch({ type: 'NAV_PREV' })}>
          <ChevronLeft className="h-4 w-4" />
          <span>Slide Anterior</span>
        </Button>
        <Button variant="default" size="xl" onClick={() => dispatch({ type: 'NAV_NEXT' })}>
          <span>Próximo Slide</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </Surface>
    </Surface>
  );
}
