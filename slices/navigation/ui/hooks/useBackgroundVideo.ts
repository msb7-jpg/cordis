/**
 * @module slices/navigation/ui/hooks/useBackgroundVideo
 * @description Hook de controle de double-buffering, visibilidade e reprodução sincronizada de vídeos de fundo.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';
import type { BackgroundLayer } from '@cordis/core';
import { attachFullscreenVideoSync, attachPreviewVideoMirror } from '../utils/fullscreen-video-sync';

/**
 * Identificador do buffer de vídeo ativo no double-buffering.
 */
type VideoBufferId = 'A' | 'B';

/**
 * Parâmetros de controle do hook de vídeo de fundo.
 */
interface UseBackgroundVideoOptions {
  background: BackgroundLayer;
  crossfadeDurationMs: number;
  isPreview: boolean;
  isFullscreenMedia: boolean;
  projectedAt?: number | null;
  overlayPaused?: boolean;
  disableMediaTelemetry?: boolean;
}

/**
 * Referências de DOM e buffer ativo retornados pelo hook de vídeo de fundo.
 */
interface BackgroundVideoState {
  activeBuffer: VideoBufferId;
  containerRef: RefObject<HTMLDivElement | null>;
  previewVideoRef: RefObject<HTMLVideoElement | null>;
  fullscreenVideoRef: RefObject<HTMLVideoElement | null>;
  videoRefA: RefObject<HTMLVideoElement | null>;
  videoRefB: RefObject<HTMLVideoElement | null>;
}

function isMatchingActiveVideo(
  currentVideo: HTMLVideoElement,
  videoA: HTMLVideoElement,
  activeBuffer: VideoBufferId,
): boolean {
  const expectedBuffer: VideoBufferId = currentVideo === videoA ? 'A' : 'B';
  return expectedBuffer === activeBuffer;
}

function shouldTriggerLoopCrossfade(currentVideo: HTMLVideoElement, isSwapping: boolean): boolean {
  if (isSwapping || currentVideo.duration <= 0.5) return false;
  return currentVideo.duration - currentVideo.currentTime <= 0.25;
}

/**
 * Gerencia ciclo de vida, visibilidade e double-buffering contínuo de vídeos de fundo do projetor.
 *
 * @param options - Camada de fundo, duração do crossfade e flags de modo.
 * @returns Estado do buffer ativo e referências dos elementos de mídia.
 */
export function useBackgroundVideo(options: UseBackgroundVideoOptions): BackgroundVideoState {
  const {
    background,
    crossfadeDurationMs,
    isPreview,
    isFullscreenMedia,
    projectedAt = null,
    overlayPaused = false,
    disableMediaTelemetry = false,
  } = options;
  const activeBuffer = useSignal<VideoBufferId>('A');
  const activeBufferRef = useRef<VideoBufferId>('A');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const fullscreenVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoRefA = useRef<HTMLVideoElement | null>(null);
  const videoRefB = useRef<HTMLVideoElement | null>(null);
  const isVisibleRef = useRef(true);

  useEffect(() => {
    if (isPreview || !isFullscreenMedia || disableMediaTelemetry || background.type !== 'video' || !background.source) {
      return;
    }
    const video = fullscreenVideoRef.current;
    if (!video) return;

    return attachFullscreenVideoSync(
      video,
      background.source,
      Boolean(background.muted),
      Boolean(background.loop),
      overlayPaused,
    );
  }, [
    background.loop,
    background.muted,
    background.source,
    background.type,
    disableMediaTelemetry,
    isFullscreenMedia,
    isPreview,
    overlayPaused,
    projectedAt,
  ]);

  useEffect(() => {
    if (
      !isPreview ||
      !isFullscreenMedia ||
      disableMediaTelemetry ||
      background.type !== 'video' ||
      !background.source
    ) {
      return;
    }
    const video = previewVideoRef.current;
    if (!video) return;

    return attachPreviewVideoMirror(video, background.source, Boolean(background.loop), overlayPaused);
  }, [
    background.loop,
    background.source,
    background.type,
    disableMediaTelemetry,
    isFullscreenMedia,
    isPreview,
    overlayPaused,
    projectedAt,
  ]);

  useEffect(() => {
    if (background.type !== 'video' || isFullscreenMedia) return;
    const container = containerRef.current;
    if (!container) return;

    const syncPlayback = (visible: boolean) => {
      isVisibleRef.current = visible;
      const targetVideo = isPreview
        ? previewVideoRef.current
        : activeBufferRef.current === 'A'
          ? videoRefA.current
          : videoRefB.current;
      if (!targetVideo) return;
      if (visible) {
        targetVideo.play().catch(() => {});
      } else {
        targetVideo.pause();
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              if (entry) {
                syncPlayback(entry.isIntersecting && !document.hidden);
              }
            },
            { threshold: 0.05 },
          )
        : null;

    observer?.observe(container);

    const handleVisibilityChange = () => {
      syncPlayback(!document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [background.type, background.source, isFullscreenMedia, isPreview]);

  useEffect(() => {
    if (isPreview || isFullscreenMedia || background.type !== 'video' || !background.source) return;
    const videoA = videoRefA.current;
    const videoB = videoRefB.current;
    if (!videoA || !videoB) return;

    activeBufferRef.current = 'A';
    activeBuffer.value = 'A';

    let isSwapping = false;
    let pauseTimer: number | undefined;

    const handleTimeUpdate = (event: Event) => {
      const currentVideo = event.target as HTMLVideoElement;
      if (!isMatchingActiveVideo(currentVideo, videoA, activeBufferRef.current)) return;
      if (!shouldTriggerLoopCrossfade(currentVideo, isSwapping)) return;

      isSwapping = true;
      const nextBuffer: VideoBufferId = activeBufferRef.current === 'A' ? 'B' : 'A';
      const incomingVideo = nextBuffer === 'A' ? videoA : videoB;
      const outgoingVideo = nextBuffer === 'A' ? videoB : videoA;

      incomingVideo.currentTime = 0;
      if (isVisibleRef.current) {
        incomingVideo.play().catch(() => {});
      }

      activeBufferRef.current = nextBuffer;
      activeBuffer.value = nextBuffer;

      pauseTimer = window.setTimeout(() => {
        outgoingVideo.pause();
        isSwapping = false;
      }, crossfadeDurationMs + 50);
    };

    videoA.addEventListener('timeupdate', handleTimeUpdate);
    videoB.addEventListener('timeupdate', handleTimeUpdate);

    videoB.pause();
    if (isVisibleRef.current) {
      videoA.play().catch(() => {});
    }

    return () => {
      if (pauseTimer !== undefined) {
        window.clearTimeout(pauseTimer);
      }
      videoA.removeEventListener('timeupdate', handleTimeUpdate);
      videoB.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [background.type, background.source, crossfadeDurationMs, isFullscreenMedia, isPreview, activeBuffer]);

  return {
    activeBuffer: activeBuffer.value,
    containerRef,
    previewVideoRef,
    fullscreenVideoRef,
    videoRefA,
    videoRefB,
  };
}
