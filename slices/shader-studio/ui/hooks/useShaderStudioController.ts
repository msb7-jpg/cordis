/**
 * @module slices/shader-studio/ui/hooks/useShaderStudioController
 * @description Controlador do Estúdio de Fundos Animados (WebGL único, parâmetros reativos e exportação `.webm`).
 */

import { useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@ui/components/ui/sonner';
import { mediaQueryKeys } from '@slices/media/ui/queries/media-queries';
import type { ExportResolution, ShaderPreset } from '../../contracts/shader-studio-contracts';
import { SHADER_PRESETS } from '../engine/shader-presets';
import { WebGlShaderEngine } from '../engine/webgl-shader-engine';
import { blobToBase64, recordShaderLoopToWebm } from '../engine/webm-exporter';
import { saveGeneratedWebmBackground } from '../services/shader-studio-service';

const DEFAULT_PRESET = SHADER_PRESETS[0]!;

/**
 * Gerencia estado do preset ativo, ciclo de render WebGL e gravação/envio de vídeo `.webm`.
 *
 * @param isOpen - Indica se o modal do Estúdio está aberto.
 * @returns Referências, sinais de controle e ação de exportação `.webm`.
 */
export function useShaderStudioController(isOpen: boolean) {
  const queryClient = useQueryClient();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const preset = useSignal<ShaderPreset>(DEFAULT_PRESET);
  const presetRef = useRef<ShaderPreset>(DEFAULT_PRESET);

  const showTextOverlay = useSignal(true);
  const isPaused = useSignal(false);
  const pausedRef = useRef(false);

  const activePreset = preset.value;
  const activePaused = isPaused.value;
  useEffect(() => {
    presetRef.current = activePreset;
    pausedRef.current = activePaused;
  }, [activePreset, activePaused]);

  const exportName = useSignal('fundo-cordis');
  const exportScope = useSignal<'WORSHIP_BG' | 'BIBLE_BG'>('WORSHIP_BG');
  const exportResolution = useSignal<ExportResolution>('720p');
  const exportDuration = useSignal<8 | 12 | 16>(8);
  const isExporting = useSignal(false);
  const exportProgress = useSignal(0);
  const webglError = useSignal<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: WebGlShaderEngine | null = null;
    try {
      engine = new WebGlShaderEngine(canvas);
      webglError.value = null;
    } catch (error) {
      webglError.value = error instanceof Error ? error.message : 'WebGL indisponível.';
      return;
    }

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const observer = new ResizeObserver(syncSize);
    observer.observe(canvas);
    syncSize();

    let rafId = 0;
    let shaderTime = 0;
    let lastNow = performance.now();

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      const deltaSeconds = Math.min(0.1, (now - lastNow) * 0.001);
      lastNow = now;
      if (!pausedRef.current) {
        shaderTime += deltaSeconds * presetRef.current.speed;
      }
      engine?.renderFrame(presetRef.current, shaderTime);
    };
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      engine?.dispose();
    };
  }, [isOpen, webglError]);

  const updatePreset = (updater: (prev: ShaderPreset) => ShaderPreset) => {
    preset.value = updater(preset.value);
  };

  const selectPreset = (next: ShaderPreset) => {
    preset.value = next;
    exportName.value = next.id;
  };

  const exportWebm = async () => {
    if (isExporting.value) return;
    isExporting.value = true;
    exportProgress.value = 0;
    try {
      const blob = await recordShaderLoopToWebm({
        preset: preset.value,
        resolution: exportResolution.value,
        durationSeconds: exportDuration.value,
        onProgress: percent => {
          exportProgress.value = percent;
        },
      });
      const videoBase64 = await blobToBase64(blob);
      await saveGeneratedWebmBackground({
        filename: exportName.value,
        scope: exportScope.value,
        videoBase64,
      });
      await queryClient.invalidateQueries({ queryKey: mediaQueryKeys.all });
      toast.success('Fundo animado salvo na biblioteca.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Falha ao exportar vídeo .webm.');
    } finally {
      isExporting.value = false;
    }
  };

  return {
    canvasRef,
    preset,
    showTextOverlay,
    isPaused,
    exportName,
    exportScope,
    exportResolution,
    exportDuration,
    isExporting,
    exportProgress,
    webglError,
    updatePreset,
    selectPreset,
    exportWebm,
  };
}
