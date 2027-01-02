/**
 * @module tools/webgl-backgrounds/components/ShaderCanvasStage
 * @description Palco 16:9 flush do Estúdio de Fundos com canvas WebGL único e prévia 1920x1080 escalada fiel ao telão (`ForegroundTextDisplay`).
 */

import { INITIAL_SCREEN_STATE, type ForegroundLayer, type MasterMode, type ScreenState } from '@cordis/core';
import {
  DEFAULT_PROJECTOR_CONFIG,
  mergeProjectorWithTheme,
  type GlobalThemeConfig,
} from '@slices/navigation/contracts/projector-contracts';
import { ForegroundTextDisplay } from '@slices/navigation/ui/components/projector/ForegroundTextDisplay';
import { useProjectorPreview } from '@slices/navigation/ui/hooks/useProjectorPreview';
import type { CSSProperties, RefObject } from 'react';
import { Surface } from '@ui/components/ui/surface';

interface ShaderCanvasStageProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  showTextOverlay: boolean;
  webglError: string | null;
  exportScope: 'WORSHIP_BG' | 'BIBLE_BG';
  scrimPercent: number;
  globalTheme?: GlobalThemeConfig | null;
}

const WORSHIP_SAMPLE_FOREGROUND: ForegroundLayer = {
  ...INITIAL_SCREEN_STATE.foreground,
  title: 'Prévia de Louvor',
  content: ['Santo, Santo, Santo é o Senhor', 'Toda a terra está cheia da Tua glória'],
  slideIndex: 0,
  totalSlides: 1,
};

const BIBLE_SAMPLE_FOREGROUND: ForegroundLayer = {
  ...INITIAL_SCREEN_STATE.foreground,
  title: 'Prévia Bíblica',
  content: ['O vento sopra onde quer, e ouves a sua voz,', 'mas não sabes de onde vem, nem para onde vai.'],
  reference: 'João 3:8 · ACF',
  slideIndex: 0,
  totalSlides: 1,
};

const SAMPLE_PREVIEW_STATE: ScreenState = {
  ...INITIAL_SCREEN_STATE,
  mode: 'SONG',
};

/**
 * Renderiza o preview 16:9 do shader ativo com a mesma escala virtual 1920x1080 do `ProjectorScreen`.
 *
 * @param props - Referência do canvas, visibilidade da legenda, escopo (`Louvor` / `Bíblia`), scrim e tema global.
 * @returns Elemento JSX do palco de visualização.
 */
export function ShaderCanvasStage({
  canvasRef,
  showTextOverlay,
  webglError,
  exportScope,
  scrimPercent,
  globalTheme = null,
}: ShaderCanvasStageProps) {
  const mode: MasterMode = exportScope === 'BIBLE_BG' ? 'BIBLE' : 'SONG';
  const sampleForeground = mode === 'BIBLE' ? BIBLE_SAMPLE_FOREGROUND : WORSHIP_SAMPLE_FOREGROUND;
  const effectiveConfig = mergeProjectorWithTheme(DEFAULT_PROJECTOR_CONFIG, globalTheme);
  const { previewWrapperRef, previewScale } = useProjectorPreview(
    SAMPLE_PREVIEW_STATE,
    true,
    effectiveConfig.resolution.width,
  );
  const scrimIntensity = Math.min(1, Math.max(0, scrimPercent / 100));
  const scrimOpacity = showTextOverlay ? Math.max(0.75, Math.min(1, scrimIntensity + 0.35)) : scrimIntensity;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
      <Surface
        ref={previewWrapperRef}
        tone="well"
        border="all"
        radius="lg"
        overflow="hidden"
        className="relative aspect-video max-h-full w-full max-w-full"
      >
        {webglError ? (
          <Surface tone="canvas" padding="lg" className="flex h-full w-full items-center justify-center">
            <span className="text-center text-xs text-destructive-foreground">{webglError}</span>
          </Surface>
        ) : (
          <canvas ref={canvasRef} className="block h-full w-full" />
        )}

        {!webglError && scrimOpacity > 0 && (
          <div
            aria-hidden="true"
            className="projector-legibility-scrim pointer-events-none absolute inset-0 z-20"
            style={{ '--scrim-opacity': scrimOpacity } as CSSProperties}
          />
        )}

        {showTextOverlay && !webglError && (
          <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
            <div className="projector-scaled-stage" style={{ '--preview-scale': previewScale } as CSSProperties}>
              <ForegroundTextDisplay
                foreground={sampleForeground}
                mode={mode}
                config={effectiveConfig}
                isPreview={false}
              />
            </div>
          </div>
        )}
      </Surface>
    </div>
  );
}
