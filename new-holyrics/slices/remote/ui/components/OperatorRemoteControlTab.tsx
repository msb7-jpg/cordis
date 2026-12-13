/**
 * @module slices/remote/ui/components/OperatorRemoteControlTab
 * @description Aba principal de controle de saída, preview 16:9 e carrossel de slides do console móvel do operador.
 */

import { EyeOff, FileText, ImageOff, Snowflake, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActionCommand, ScreenState } from '@lumen/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Button } from '@ui/components/ui/button';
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
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span className="font-mono uppercase">Preview do Telão (16:9)</span>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="secondary" onClick={() => dispatch({ type: 'NAV_PREV' })} title="Slide Anterior">
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="secondary" onClick={() => dispatch({ type: 'NAV_NEXT' })} title="Próximo Slide">
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-zinc-800 bg-black shadow-2xl shadow-black/90">
          <ProjectorScreen
            state={state}
            stageState={stageState}
            config={projectorConfig}
            globalTheme={globalTheme}
            isPreview={true}
          />
        </div>
      </div>

      {slides.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-mono text-zinc-400 uppercase">
            Slides ({state.foreground.slideIndex + 1}/{slides.length})
          </span>
          <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-2">
            {slides.map((slide, idx) => {
              const isActive = state.foreground.slideIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => dispatch({ type: 'NAV_GOTO', slideIndex: idx })}
                  className={`snap-center shrink-0 w-44 rounded-lg border p-2.5 text-left transition ${
                    isActive
                      ? 'border-emerald-500/70 bg-emerald-950/25 ring-1 ring-emerald-500/40'
                      : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-zinc-300">Slide {idx + 1}</span>
                    {isActive && (
                      <span className="rounded bg-emerald-500/20 px-1 text-[9px] font-bold text-emerald-300">
                        NO AR
                      </span>
                    )}
                  </div>
                  {slide.imageUrl ? (
                    <img
                      src={slide.imageUrl}
                      alt={`Slide ${idx + 1}`}
                      className="aspect-video w-full rounded bg-black object-contain"
                    />
                  ) : (
                    <p className="line-clamp-3 text-[11px] text-zinc-200 leading-snug">{slide.content.join(' ')}</p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button
          variant={state.outputControl.blackout ? 'activeDanger' : 'danger'}
          className="h-14 text-sm font-semibold"
          onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' })}
        >
          <EyeOff className="h-4 w-4" />
          <span>Blackout (F1)</span>
        </Button>

        <Button
          variant={state.outputControl.clearText ? 'activeInfo' : 'secondary'}
          className="h-14 text-sm font-semibold"
          onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' })}
        >
          <FileText className="h-4 w-4" />
          <span>Ocultar Letra</span>
        </Button>

        <Button
          variant={state.outputControl.clearBg ? 'activeInfo' : 'secondary'}
          className="h-14 text-sm font-semibold"
          onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearBg' })}
        >
          <ImageOff className="h-4 w-4" />
          <span>Limpar Fundo</span>
        </Button>

        <Button
          variant={state.outputControl.freeze ? 'activeInfo' : 'secondary'}
          className="h-14 text-sm font-semibold"
          onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' })}
        >
          <Snowflake className="h-4 w-4" />
          <span>Congelar</span>
        </Button>
      </div>
    </div>
  );
}
