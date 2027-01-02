/**
 * @module slices/navigation/ui/components/BackgroundVideoLoop
 * @description Componente de vídeo em background com double-buffering para o telão e modo leve para previews.
 */

import type { BackgroundLayer } from '@cordis/core';
import { Surface } from '@ui/components/ui/surface';
import { BlurredFillImage } from './BlurredFillImage';
import { useBackgroundVideo } from '../../hooks/useBackgroundVideo';

/**
 * Propriedades do renderizador de camada de fundo com suporte a vídeo em loop.
 */
interface BackgroundVideoLoopProps {
  background: BackgroundLayer;
  crossfadeDurationMs?: number;
  isPreview?: boolean;
  isFullscreenMedia?: boolean;
  useBlurFill?: boolean;
  projectedAt?: number | null;
  overlayPaused?: boolean;
  disableMediaTelemetry?: boolean;
  visuallyHidden?: boolean;
}

interface DoubleBufferedVideoProps {
  source: string;
  activeBuffer: 'A' | 'B';
  crossfadeDurationMs: number;
  containerRef: ReturnType<typeof useBackgroundVideo>['containerRef'];
  videoRefA: ReturnType<typeof useBackgroundVideo>['videoRefA'];
  videoRefB: ReturnType<typeof useBackgroundVideo>['videoRefB'];
}

function DoubleBufferedVideo({
  source,
  activeBuffer,
  crossfadeDurationMs,
  containerRef,
  videoRefA,
  videoRefB,
}: DoubleBufferedVideoProps) {
  return (
    <Surface
      ref={containerRef}
      tone="scrim"
      overflow="hidden"
      className="pointer-events-none absolute inset-0"
      style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
    >
      <video
        ref={videoRefA}
        src={source}
        autoPlay
        muted
        playsInline
        preload="auto"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity ${
          activeBuffer === 'A' ? 'z-10 opacity-100' : 'z-0 opacity-0'
        }`}
        style={{ transitionDuration: `${crossfadeDurationMs}ms` }}
      />

      <video
        ref={videoRefB}
        src={source}
        muted
        playsInline
        preload="metadata"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity ${
          activeBuffer === 'B' ? 'z-10 opacity-100' : 'z-0 opacity-0'
        }`}
        style={{ transitionDuration: `${crossfadeDurationMs}ms` }}
      />

      <Surface tone="scrim-soft" className="pointer-events-none absolute inset-0 z-20" />
    </Surface>
  );
}

interface PreviewVideoLayerProps {
  videoKey: string;
  source: string;
  isFullscreenMedia: boolean;
  visuallyHidden?: boolean;
  containerRef: ReturnType<typeof useBackgroundVideo>['containerRef'];
  previewVideoRef: ReturnType<typeof useBackgroundVideo>['previewVideoRef'];
}

function PreviewVideoLayer({
  videoKey,
  source,
  isFullscreenMedia,
  visuallyHidden = false,
  containerRef,
  previewVideoRef,
}: PreviewVideoLayerProps) {
  return (
    <Surface
      ref={containerRef}
      tone="scrim"
      overflow="hidden"
      className="pointer-events-none absolute inset-0"
      style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
    >
      <video
        key={videoKey}
        ref={previewVideoRef}
        src={source}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        className={`absolute inset-0 h-full w-full ${isFullscreenMedia ? 'object-contain' : 'object-cover'} ${visuallyHidden ? 'opacity-0' : ''}`}
      />
      {!isFullscreenMedia && <Surface tone="scrim-soft" className="pointer-events-none absolute inset-0 z-20" />}
    </Surface>
  );
}

/**
 * Renderizador de fundo com double buffering de vídeo no telão, reprodução sincronizada de mídia e modo leve em previews.
 */
export function BackgroundVideoLoop({
  background,
  crossfadeDurationMs = 200,
  isPreview = false,
  isFullscreenMedia = false,
  useBlurFill = isFullscreenMedia,
  projectedAt = null,
  overlayPaused = false,
  disableMediaTelemetry = false,
  visuallyHidden = false,
}: BackgroundVideoLoopProps) {
  const { activeBuffer, containerRef, previewVideoRef, fullscreenVideoRef, videoRefA, videoRefB } = useBackgroundVideo({
    background,
    crossfadeDurationMs,
    isPreview,
    isFullscreenMedia,
    projectedAt,
    overlayPaused,
    disableMediaTelemetry,
  });
  const videoKey = `${background.source}::${projectedAt ?? 0}`;

  if (background.type === 'color') {
    return (
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{ backgroundColor: background.source || 'var(--color-canvas)' }}
      />
    );
  }

  if (background.type === 'image') {
    if (useBlurFill) {
      return (
        <div className="absolute inset-0">
          <BlurredFillImage src={background.source} />
        </div>
      );
    }
    return (
      <img
        src={background.source}
        alt=""
        decoding="async"
        style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
        className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
      />
    );
  }

  if (isPreview) {
    return (
      <PreviewVideoLayer
        videoKey={videoKey}
        source={background.source}
        isFullscreenMedia={isFullscreenMedia}
        visuallyHidden={visuallyHidden}
        containerRef={containerRef}
        previewVideoRef={previewVideoRef}
      />
    );
  }

  if (isFullscreenMedia) {
    return (
      <Surface ref={containerRef} tone="scrim" overflow="hidden" className="pointer-events-none absolute inset-0">
        <video
          key={videoKey}
          ref={fullscreenVideoRef}
          src={background.source}
          autoPlay={!overlayPaused}
          playsInline
          preload="auto"
          className={`absolute inset-0 h-full w-full object-contain ${visuallyHidden ? 'opacity-0' : ''}`}
        />
      </Surface>
    );
  }

  return (
    <DoubleBufferedVideo
      source={background.source}
      activeBuffer={activeBuffer}
      crossfadeDurationMs={crossfadeDurationMs}
      containerRef={containerRef}
      videoRefA={videoRefA}
      videoRefB={videoRefB}
    />
  );
}
