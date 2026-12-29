/**
 * @module slices/shader-studio/ui/engine/webm-exporter
 * @description Gravação de loop `.webm` (`720p`/`1080p`, `8s–16s`) direto do `<canvas>` WebGL via `MediaRecorder`.
 */

import type { ExportResolution, ShaderPreset } from '../../contracts/shader-studio-contracts';
import { WebGlShaderEngine } from './webgl-shader-engine';

const RESOLUTION_DIMENSIONS: Record<ExportResolution, { width: number; height: number }> = {
  '720p': { width: 1280, height: 720 },
  '1080p': { width: 1920, height: 1080 },
};

function pickSupportedWebmMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return null;
}

/**
 * Converte um Blob para Base64 puro (sem prefixo `data:`).
 *
 * @param blob - Dados binários do vídeo.
 * @returns String Base64 sem cabeçalho MIME.
 */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Falha ao codificar vídeo para envio.'));
    reader.readAsDataURL(blob);
  });
}

interface RecordWebmOptions {
  preset: ShaderPreset;
  resolution: ExportResolution;
  durationSeconds: number;
  onProgress: (percent: number) => void;
}

/**
 * Renderiza um ciclo animado `.webm` em canvas offscreen com progresso em porcentagem.
 *
 * @param options - Opções de preset, resolução, duração e callback de progresso.
 * @returns Blob `.webm` gravado.
 */
export async function recordShaderLoopToWebm(options: RecordWebmOptions): Promise<Blob> {
  const mimeType = pickSupportedWebmMimeType();
  if (!mimeType) {
    throw new Error(
      'Este WebView não suporta gravação WebM nativa. Use um navegador Chromium/Chrome ou instale ffmpeg.',
    );
  }

  const dims = RESOLUTION_DIMENSIONS[options.resolution];
  const offscreen = document.createElement('canvas');
  offscreen.width = dims.width;
  offscreen.height = dims.height;

  const engine = new WebGlShaderEngine(offscreen);
  const fps = 30;
  const stream = offscreen.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: options.resolution === '1080p' ? 8_000_000 : 4_500_000,
  });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = event => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const completed = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Erro durante a gravação do vídeo .webm.'));
  });

  recorder.start();
  const totalMs = options.durationSeconds * 1000;
  const startedAt = performance.now();

  try {
    await new Promise<void>(resolve => {
      const tick = () => {
        const elapsedMs = performance.now() - startedAt;
        const elapsedSeconds = elapsedMs / 1000;
        engine.renderFrame(options.preset, elapsedSeconds * options.preset.speed);
        options.onProgress(Math.min(99, Math.round((elapsedMs / totalMs) * 100)));
        if (elapsedMs >= totalMs) {
          resolve();
          return;
        }
        window.requestAnimationFrame(tick);
      };
      window.requestAnimationFrame(tick);
    });
  } finally {
    recorder.stop();
    stream.getTracks().forEach(track => track.stop());
    engine.dispose();
  }

  const blob = await completed;
  options.onProgress(100);
  return blob;
}
