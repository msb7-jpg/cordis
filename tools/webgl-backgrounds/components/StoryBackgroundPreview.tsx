/**
 * @module tools/webgl-backgrounds/components/StoryBackgroundPreview
 * @description Wrapper de preview WebGL para histórias do Storybook com loop animado e gancho de exportação `.webm` via Playwright.
 */

import { useEffect, useRef, useState } from 'react';
import type { ExportResolution, ShaderPreset } from '../contracts/shader-studio-contracts';
import { WebGlShaderEngine } from '../engine/webgl-shader-engine';
import { blobToBase64, recordShaderLoopToWebmWithPoster } from '../engine/webm-exporter';
import { ShaderCanvasStage } from './ShaderCanvasStage';

declare global {
  interface Window {
    __CORDIS_EXPORT_WEBM__?: (options: {
      resolution: ExportResolution;
      durationSeconds: number;
      bakeScrim: boolean;
    }) => Promise<{ webmBase64: string; posterBase64: string }>;
  }
}

/** Props compartilhadas pelo palco de preview nas histórias por família. */
export interface StoryBackgroundPreviewProps {
  preset: ShaderPreset;
  showTextOverlay: boolean;
  isPaused: boolean;
  exportScope: 'WORSHIP_BG' | 'BIBLE_BG';
}

/**
 * Renderiza o `ShaderPreset` em tempo real no `ShaderCanvasStage` e expõe exportação determinística para o CLI.
 *
 * @param props - Preset resolvido, overlay de texto, pausa e escopo de exibição.
 * @returns Palco 16:9 com o canvas WebGL ativo.
 */
export function StoryBackgroundPreview({
  preset,
  showTextOverlay,
  isPaused,
  exportScope,
}: StoryBackgroundPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const presetRef = useRef<ShaderPreset>(preset);
  const pausedRef = useRef<boolean>(isPaused);
  const [webglError, setWebglError] = useState<string | null>(null);

  presetRef.current = preset;
  pausedRef.current = isPaused;

  useEffect(() => {
    window.__CORDIS_EXPORT_WEBM__ = async ({ resolution, durationSeconds, bakeScrim }) => {
      const result = await recordShaderLoopToWebmWithPoster({
        preset: presetRef.current,
        resolution,
        durationSeconds,
        bakeScrim,
        onProgress: () => undefined,
      });
      const webmBase64 = await blobToBase64(result.blob);
      return { webmBase64, posterBase64: result.posterBase64 };
    };
    return () => {
      delete window.__CORDIS_EXPORT_WEBM__;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: WebGlShaderEngine | null = null;
    try {
      engine = new WebGlShaderEngine(canvas);
      setWebglError(null);
    } catch (error) {
      setWebglError(error instanceof Error ? error.message : 'Falha ao inicializar WebGL.');
      return;
    }

    let frameId = 0;
    let shaderTime = 2.0;
    let lastMs = performance.now();

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextWidth = Math.max(1, Math.round(rect.width * dpr));
      const nextHeight = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
    };

    const tick = (nowMs: number) => {
      syncSize();
      const dtSeconds = Math.min(0.1, Math.max(0, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      if (!pausedRef.current) {
        shaderTime += dtSeconds * presetRef.current.speed;
      }
      engine?.renderFrame(presetRef.current, shaderTime);
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
      engine?.dispose();
    };
  }, []);

  return (
    <div className="flex h-[calc(100vh-2rem)] w-full items-center justify-center bg-background p-4">
      <ShaderCanvasStage
        canvasRef={canvasRef}
        showTextOverlay={showTextOverlay}
        webglError={webglError}
        exportScope={exportScope}
        scrimPercent={preset.scrimPercent}
      />
    </div>
  );
}
