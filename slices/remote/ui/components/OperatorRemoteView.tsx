/**
 * @module slices/remote/ui/components/OperatorRemoteView
 * @description Console Web Móvel do Operador via QR Code (`/remote/operator` - RF-26B).
 */

import { useSignal } from '@preact/signals-react';
import {
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Image as ImageIcon,
  ListMusic,
  LyricsOff,
  MonitorOff,
  Snowflake,
} from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Button } from '@ui/components/ui/button';
import { BlurReveal, CollapsibleRegion, PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';
import { OperatorRemoteControlTab } from './OperatorRemoteControlTab';
import { OperatorRemoteSecondaryTabs } from './OperatorRemoteSecondaryTabs';

/** Propriedades do console web móvel do operador. */
interface OperatorRemoteViewProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  dispatch: (command: ActionCommand) => void;
}

type OperatorRemoteTab = 'control' | 'liturgy' | 'bible' | 'alerts';

function OperatorOutputPills({
  outputControl,
  dispatch,
}: {
  outputControl: ScreenState['outputControl'];
  dispatch: (command: ActionCommand) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      <Button
        size="tile"
        variant={outputControl.blackout ? 'subtle' : 'secondary'}
        aria-pressed={outputControl.blackout}
        onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' })}
      >
        <EyeOff className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        <span>Blackout</span>
      </Button>
      <Button
        size="tile"
        variant={outputControl.clearText ? 'subtle' : 'secondary'}
        aria-pressed={outputControl.clearText}
        onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' })}
      >
        <LyricsOff className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        <span>Ocultar</span>
      </Button>
      <Button
        size="tile"
        variant={outputControl.showWallpaper ? 'subtle' : 'secondary'}
        aria-pressed={outputControl.showWallpaper}
        aria-label="Papel de parede"
        onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'showWallpaper' })}
      >
        <ImageIcon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        <span>Fundo</span>
      </Button>
      <Button
        size="tile"
        variant={outputControl.freeze ? 'subtle' : 'secondary'}
        aria-pressed={outputControl.freeze}
        onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' })}
      >
        <Snowflake className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        <span>Congelar</span>
      </Button>
    </div>
  );
}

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
    <Surface tone="canvas" className="flex h-dvh w-full flex-col overflow-hidden select-none">
      <Surface
        as="header"
        tone="canvas"
        border="bottom"
        padding="x-md"
        className="flex min-h-12 shrink-0 items-center justify-between"
      >
        <span className="max-w-44 truncate text-sm font-medium text-foreground-soft">
          {state.foreground.title || 'Telão Ativo'}
        </span>
        <BlurReveal contentKey={`${state.foreground.title}-${state.foreground.slideIndex}`}>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            Slide {state.foreground.slideIndex + 1}/{Math.max(1, state.foreground.totalSlides)}
          </span>
        </BlurReveal>
      </Surface>

      <Surface as="nav" tone="canvas" border="bottom" padding="xs" gap="xs" className="grid shrink-0 grid-cols-4">
        <Button
          size="tile"
          variant={activeTab.value === 'control' ? 'subtle' : 'ghost'}
          onClick={() => (activeTab.value = 'control')}
        >
          <MonitorOff className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>Saída</span>
        </Button>
        <Button
          size="tile"
          variant={activeTab.value === 'liturgy' ? 'subtle' : 'ghost'}
          onClick={() => (activeTab.value = 'liturgy')}
        >
          <ListMusic className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>Culto</span>
        </Button>
        <Button
          size="tile"
          variant={activeTab.value === 'bible' ? 'subtle' : 'ghost'}
          onClick={() => (activeTab.value = 'bible')}
        >
          <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>Bíblia</span>
        </Button>
        <Button
          size="tile"
          variant={activeTab.value === 'alerts' ? 'subtle' : 'ghost'}
          onClick={() => (activeTab.value = 'alerts')}
        >
          <Bell className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>Alertas</span>
        </Button>
      </Surface>

      <main
        className={
          activeTab.value === 'bible'
            ? 'flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 py-3'
            : 'flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden p-4'
        }
      >
        <PresencePanel
          contentKey={activeTab.value}
          direction="up"
          speed="fast"
          mode="enter-only"
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex flex-col gap-4">
            {activeTab.value === 'control' ? (
              <OperatorRemoteControlTab
                state={state}
                stageState={stageState}
                projectorConfig={projectorConfig}
                globalTheme={globalTheme}
                dispatch={dispatch}
              />
            ) : (
              <OperatorRemoteSecondaryTabs
                activeTab={activeTab.value}
                state={state}
                stageState={stageState}
                dispatch={dispatch}
              />
            )}
          </div>
        </PresencePanel>
      </main>

      <Surface as="footer" tone="canvas" border="top" padding="md" gap="sm" className="flex shrink-0 flex-col">
        <CollapsibleRegion isOpen={activeTab.value === 'control'}>
          <div className="pb-2">
            <OperatorOutputPills outputControl={state.outputControl} dispatch={dispatch} />
          </div>
        </CollapsibleRegion>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" size="xl" onClick={() => dispatch({ type: 'NAV_PREV' })}>
            <ChevronLeft className="h-4 w-4 shrink-0" />
            <span>Slide Anterior</span>
          </Button>
          <Button variant="default" size="xl" onClick={() => dispatch({ type: 'NAV_NEXT' })}>
            <span>Próximo Slide</span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </Button>
        </div>
      </Surface>
    </Surface>
  );
}
