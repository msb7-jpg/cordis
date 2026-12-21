/**
 * @module slices/media/ui/hooks/useVideoThumbnailFallback
 * @description Extração client-side de miniatura de vídeo via `<video>` + `<canvas>` quando `ffmpeg` não está disponível no host.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { resolveApiBaseUrl } from '@ui/core/network/http-client';

const THUMB_WIDTH = 480;
const THUMB_HEIGHT = 270;
const JPEG_QUALITY = 0.78;
const MAX_CONCURRENT_EXTRACTIONS = 2;

let activeExtractions = 0;
const pendingQueue: Array<() => void> = [];

function scheduleExtraction<TResult>(task: () => Promise<TResult>): Promise<TResult> {
  return new Promise<TResult>((resolve, reject) => {
    const runTask = () => {
      activeExtractions += 1;
      task()
        .then(resolve, reject)
        .finally(() => {
          activeExtractions -= 1;
          const nextTask = pendingQueue.shift();
          if (nextTask) nextTask();
        });
    };

    if (activeExtractions < MAX_CONCURRENT_EXTRACTIONS) {
      runTask();
    } else {
      pendingQueue.push(runTask);
    }
  });
}

function drawCoverFrame(canvas: HTMLCanvasElement, video: HTMLVideoElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx || video.videoWidth <= 0 || video.videoHeight <= 0) return;

  const sourceRatio = video.videoWidth / video.videoHeight;
  const targetRatio = THUMB_WIDTH / THUMB_HEIGHT;
  let cropWidth = video.videoWidth;
  let cropHeight = video.videoHeight;
  let cropX = 0;
  let cropY = 0;

  if (sourceRatio > targetRatio) {
    cropWidth = video.videoHeight * targetRatio;
    cropX = (video.videoWidth - cropWidth) / 2;
  } else {
    cropHeight = video.videoWidth / targetRatio;
    cropY = (video.videoHeight - cropHeight) / 2;
  }

  ctx.drawImage(video, cropX, cropY, cropWidth, cropHeight, 0, 0, THUMB_WIDTH, THUMB_HEIGHT);
}

function captureVideoFrameBlob(mediaId: string): Promise<Blob | null> {
  return new Promise(resolve => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.crossOrigin = 'anonymous';

    let settled = false;
    const finish = (blob: Blob | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.pause();
      video.removeAttribute('src');
      video.load();
      resolve(blob);
    };

    const timer = window.setTimeout(() => finish(null), 8000);

    video.onloadedmetadata = () => {
      const targetTime =
        video.duration > 0 && Number.isFinite(video.duration) ? Math.min(1, video.duration * 0.1) : 0.5;
      try {
        video.currentTime = targetTime;
      } catch {
        finish(null);
      }
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = THUMB_WIDTH;
      canvas.height = THUMB_HEIGHT;
      drawCoverFrame(canvas, video);
      canvas.toBlob(blob => finish(blob), 'image/jpeg', JPEG_QUALITY);
    };

    video.onerror = () => finish(null);
    video.src = `${resolveApiBaseUrl()}/api/media/stream/${encodeURIComponent(mediaId)}`;
  });
}

function uploadCachedThumbnail(mediaId: string, blob: Blob): void {
  void fetch(`${resolveApiBaseUrl()}/api/media/thumb/${encodeURIComponent(mediaId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg' },
    body: blob,
  }).catch(() => undefined);
}

/**
 * Gera uma miniatura local para vídeos quando `/api/media/thumb/:id` falha ou retorna 204.
 *
 * @param mediaId - Identificador do item de vídeo.
 * @param isVideo - Indica se o item é do tipo vídeo.
 * @param shouldExtract - Ativa a extração apenas após falha no carregamento server-side.
 * @returns Object URL da miniatura gerada ou `null` enquanto indisponível.
 */
export function useVideoThumbnailFallback(mediaId: string, isVideo: boolean, shouldExtract: boolean): string | null {
  const generatedUrl = useSignal<string | null>(null);

  useEffect(() => {
    if (!isVideo || !shouldExtract) {
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;

    void scheduleExtraction(() => captureVideoFrameBlob(mediaId)).then(blob => {
      if (cancelled || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      generatedUrl.value = objectUrl;
      uploadCachedThumbnail(mediaId, blob);
    });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [generatedUrl, isVideo, mediaId, shouldExtract]);

  return generatedUrl.value;
}
