/**
 * @module tools/webgl-backgrounds/engine/webm-exporter
 * @description Gravação determinística de loop `.webm` (`720p`/`1080p`, `8s–16s`) + poster JPEG direto do `<canvas>` WebGL via `MediaRecorder`.
 */

import type { ExportResolution, ShaderPreset } from '../contracts/shader-studio-contracts';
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

export interface RecordWebmOptions {
  preset: ShaderPreset;
  resolution: ExportResolution;
  durationSeconds: number;
  bakeScrim?: boolean;
  onProgress: (percent: number) => void;
}

export interface RecordedWebmResult {
  blob: Blob;
  posterBase64: string;
}

/**
 * Desenha o gradiente de escurecimento (scrim) no canvas 2D para famílias sem uniform `u_scrim`.
 */
function paintScrimOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, scrimPercent: number): void {
  const intensity = Math.min(1, Math.max(0, scrimPercent / 100));
  if (intensity <= 0) return;
  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.15,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72,
  );
  gradient.addColorStop(0, `rgba(0, 0, 0, ${intensity * 0.72})`);
  gradient.addColorStop(1, `rgba(0, 0, 0, ${intensity * 0.92})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Renderiza um ciclo animado `.webm` + poster JPEG em canvas offscreen com progresso em porcentagem.
 *
 * @param options - Opções de preset, resolução, duração, scrim e callback de progresso.
 * @returns Blob `.webm` gravado e poster JPEG em Base64 puro.
 */
export async function recordShaderLoopToWebmWithPoster(options: RecordWebmOptions): Promise<RecordedWebmResult> {
  const mimeType = pickSupportedWebmMimeType();
  if (!mimeType) {
    throw new Error(
      'Este WebView não suporta gravação WebM nativa. Use um navegador Chromium/Chrome ou instale ffmpeg.',
    );
  }

  const bakeScrim = options.bakeScrim ?? true;
  const effectivePreset: ShaderPreset = bakeScrim ? options.preset : { ...options.preset, scrimPercent: 0 };
  const needsCanvasScrim = bakeScrim && effectivePreset.family === 'chromatic-flame' && effectivePreset.scrimPercent > 0;

  const dims = RESOLUTION_DIMENSIONS[options.resolution];
  const glCanvas = document.createElement('canvas');
  glCanvas.width = dims.width;
  glCanvas.height = dims.height;

  const outputCanvas = needsCanvasScrim ? document.createElement('canvas') : glCanvas;
  outputCanvas.width = dims.width;
  outputCanvas.height = dims.height;
  const outCtx = needsCanvasScrim ? outputCanvas.getContext('2d') : null;

  const engine = new WebGlShaderEngine(glCanvas);
  const fps = 30;
  const stream = outputCanvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: options.resolution === '1080p' ? 4_000_000 : 2_800_000,
  });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = event => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const completed = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Erro durante a gravação do vídeo .webm.'));
  });

  // Warm up shader compilation before starting MediaRecorder so frame 0 is ready immediately.
  engine.renderFrame(effectivePreset, 2.0);
  if (outCtx) {
    outCtx.drawImage(glCanvas, 0, 0);
    paintScrimOverlay(outCtx, dims.width, dims.height, effectivePreset.scrimPercent);
  }

  recorder.start();
  const totalMs = options.durationSeconds * 1000;
  const posterCaptureMs = Math.min(800, totalMs * 0.25);
  let posterBase64 = '';
  const startedAt = performance.now();

  try {
    await new Promise<void>(resolve => {
      const tick = () => {
        const elapsedMs = performance.now() - startedAt;
        const elapsedSeconds = elapsedMs / 1000;
        engine.renderFrame(effectivePreset, elapsedSeconds * effectivePreset.speed);
        if (outCtx) {
          outCtx.drawImage(glCanvas, 0, 0);
          paintScrimOverlay(outCtx, dims.width, dims.height, effectivePreset.scrimPercent);
        }
        if (!posterBase64 && elapsedMs >= posterCaptureMs) {
          const dataUrl = outputCanvas.toDataURL('image/jpeg', 0.86);
          const commaIdx = dataUrl.indexOf(',');
          posterBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
        }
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
  if (!posterBase64) {
    posterBase64 = await blobToBase64(new Blob([], { type: 'image/jpeg' }));
  }
  options.onProgress(100);
  return { blob, posterBase64 };
}
