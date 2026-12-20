/**
 * @module slices/remote/ui/components/OperatorRemoteControlTab
 * @description Aba principal de controle de saída, preview 16:9 e carrossel de slides do console móvel do operador.
 */

import { EyeOff, FileText, ImageOff, Snowflake, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActionCommand, ScreenState } from '@lumen/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen';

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
 * Exibe o preview 16:9 ao vivo, carrossel de slides e botões de controle de saída.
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
        <Surface
          tone="canvas"
          border="all"
          radius="xl"
          shadow="2xl"
          overflow="hidden"
          className="relative aspect-video w-full"
        >
          <ProjectorScreen
            state={state}
            stageState={stageState}
            config={projectorConfig}
            globalTheme={globalTheme}
            isPreview={true}
          />
        </Surface>
      </div>

      {slides.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-caption uppercase text-muted-foreground">
            Slides ({state.foreground.slideIndex + 1}/{slides.length})
          </span>
          <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2">
            {slides.map((slide, idx) => {
              const isActive = state.foreground.slideIndex === idx;
              return (
                <Card
                  key={idx}
                  variant={isActive ? 'positive' : 'default'}
                  padding="sm"
                  interactive
                  onClick={() => dispatch({ type: 'NAV_GOTO', slideIndex: idx })}
                  className="w-44 shrink-0 snap-center text-left"
                >
                  <div className="mb-1 flex items-center justify-between text-2xs">
                    <span className="font-semibold text-foreground-soft">Slide {idx + 1}</span>
                    {isActive && (
                      <Badge variant="positive" size="xs">
                        NO AR
                      </Badge>
                    )}
                  </div>
                  {slide.imageUrl ? (
                    <img
                      src={slide.imageUrl}
                      alt={`Slide ${idx + 1}`}
                      className="aspect-video w-full rounded bg-scrim object-contain"
                    />
                  ) : (
                    <p className="line-clamp-3 text-caption leading-snug text-foreground-secondary">
                      {slide.content.join(' ')}
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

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
