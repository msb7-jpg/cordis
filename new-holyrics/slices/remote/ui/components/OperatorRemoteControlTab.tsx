/**
 * @module slices/remote/ui/components/OperatorRemoteControlTab
 * @description Aba principal de controle de saída, carrossel 16:9 com swipe e miniaturas do console móvel do operador.
 */

import { EyeOff, FileText, ImageOff, Snowflake, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActionCommand, ScreenState } from '@lumen/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Button } from '@ui/components/ui/button';
import { SlideStageCarousel } from './SlideStageCarousel';
import { RemoteSlideStrip } from './RemoteSlideStrip';

/**
 * Propriedades da aba de saída do console móvel do operador.
 */
interface OperatorRemoteControlTabProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  dispatch: (command: ActionCommand) => void;
}

/**
 * Exibe o preview 16:9 ao vivo com swipe lateral, carrossel de miniaturas e botões de controle de saída.
 */
export function OperatorRemoteControlTab({
  state,
  stageState,
  projectorConfig,
  globalTheme,
  dispatch,
}: OperatorRemoteControlTabProps) {
  const slides = state.foreground.slides ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-caption text-muted-foreground">
          <span className="font-mono uppercase">Preview do Telão (16:9)</span>
          <div className="flex items-center gap-1">
            <Button
              size="icon-sm"
              variant="secondary"
              onClick={() => dispatch({ type: 'NAV_PREV' })}
              aria-label="Slide Anterior"
              title="Slide Anterior"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon-sm"
              variant="secondary"
              onClick={() => dispatch({ type: 'NAV_NEXT' })}
              aria-label="Próximo Slide"
              title="Próximo Slide"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        <SlideStageCarousel
          state={state}
          stageState={stageState}
          projectorConfig={projectorConfig}
          globalTheme={globalTheme}
          dispatch={dispatch}
        />
      </div>

      <RemoteSlideStrip
        slides={slides}
        activeSlideIndex={state.foreground.slideIndex}
        liveBadgeLabel="NO AR"
        dispatch={dispatch}
      />

      <div className="grid grid-cols-2 gap-3">
        <Button
          size="2xl"
          variant={state.outputControl.blackout ? 'destructive-solid' : 'destructive'}
          onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' })}
        >
          <EyeOff className="h-4 w-4" />
          <span>Blackout (F1)</span>
        </Button>

        <Button
          size="2xl"
          variant={state.outputControl.clearText ? 'subtle' : 'secondary'}
          onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' })}
        >
          <FileText className="h-4 w-4" />
          <span>Ocultar Letra</span>
        </Button>

        <Button
          size="2xl"
          variant={state.outputControl.clearBg ? 'subtle' : 'secondary'}
          onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearBg' })}
        >
          <ImageOff className="h-4 w-4" />
          <span>Limpar Fundo</span>
        </Button>

        <Button
          size="2xl"
          variant={state.outputControl.freeze ? 'subtle' : 'secondary'}
          onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' })}
        >
          <Snowflake className="h-4 w-4" />
          <span>Congelar</span>
        </Button>
      </div>
    </div>
  );
}
