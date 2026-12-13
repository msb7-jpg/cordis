/**
 * @module slices/remote/ui/components/OperatorRemoteView
 * @description Console Web Móvel do Operador via QR Code (`/remote/operator` - RF-26B).
 * Permite controle volante das principais funções da cabine pelo celular/tablet:
 * Controles de Saída (Blackout, Ocultar Letra, Limpar Fundo, Congelar), Navegação do Culto, Bíblia Rápida e Alertas.
 */

import { useSignal } from '@preact/signals-react';
import { ChevronLeft, ChevronRight, BookOpen, Bell, ListMusic, MonitorOff } from 'lucide-react';
import type { ActionCommand, ScreenState } from '@lumen/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Button } from '@ui/components/ui/button';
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
    <div className="flex min-h-screen w-full flex-col bg-zinc-950 text-zinc-100 select-none">
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 truncate max-w-[180px]">
            {state.foreground.title || 'Telão Ativo'}
          </span>
        </div>
        <span className="tabular-nums font-mono text-xs text-zinc-400">
          Slide {state.foreground.slideIndex + 1}/{Math.max(1, state.foreground.totalSlides)}
        </span>
      </header>

      <nav className="grid grid-cols-4 gap-1 border-b border-zinc-800 bg-zinc-950 p-2">
        <Button
          size="sm"
          variant={activeTab.value === 'control' ? 'activeInfo' : 'ghost'}
          onClick={() => {
            activeTab.value = 'control';
          }}
        >
          <MonitorOff className="h-3.5 w-3.5" />
          <span>Saída</span>
        </Button>
        <Button
          size="sm"
          variant={activeTab.value === 'liturgy' ? 'activeInfo' : 'ghost'}
          onClick={() => {
            activeTab.value = 'liturgy';
          }}
        >
          <ListMusic className="h-3.5 w-3.5" />
          <span>Culto</span>
        </Button>
        <Button
          size="sm"
          variant={activeTab.value === 'bible' ? 'activeInfo' : 'ghost'}
          onClick={() => {
            activeTab.value = 'bible';
          }}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Bíblia</span>
        </Button>
        <Button
          size="sm"
          variant={activeTab.value === 'alerts' ? 'activeInfo' : 'ghost'}
          onClick={() => {
            activeTab.value = 'alerts';
          }}
        >
          <Bell className="h-3.5 w-3.5" />
          <span>Alertas</span>
        </Button>
      </nav>

      <main className="flex flex-1 flex-col gap-4 p-4 overflow-y-auto">
        {activeTab.value === 'control' ? (
          <OperatorRemoteControlTab
            state={state}
            stageState={stageState}
            projectorConfig={projectorConfig}
            globalTheme={globalTheme}
            dispatch={dispatch}
          />
        ) : (
          <OperatorRemoteSecondaryTabs activeTab={activeTab.value} dispatch={dispatch} />
        )}
      </main>

      <footer className="grid grid-cols-2 gap-3 border-t border-zinc-800 bg-zinc-950 p-4">
        <Button variant="secondary" size="lg" className="h-12" onClick={() => dispatch({ type: 'NAV_PREV' })}>
          <ChevronLeft className="h-4 w-4" />
          <span>Slide Anterior</span>
        </Button>
        <Button variant="default" size="lg" className="h-12" onClick={() => dispatch({ type: 'NAV_NEXT' })}>
          <span>Próximo Slide</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </footer>
    </div>
  );
}
