/**
 * @module slices/navigation/ui/components/BackgroundVideoLoop
 * @description Componente de vídeo em background com double-buffering para o telão e modo leve para previews.
 *
 * ## Responsabilidades:
 * - No telão principal (`isPreview = false`): renderizar dois elementos `video` (Buffer A e B) com crossfade suave (~200ms) sem dual-autoplay simultâneo.
 * - No preview do console/remoto (`isPreview = true`): renderizar apenas um `video` leve com `preload="metadata"` e pausa automática quando oculto.
 * - Suportar backgrounds estáticos de imagem (com `decoding="async"`) e cor sólida.
 */

import type { BackgroundLayer } from '@lumen/core';
import { useBackgroundVideo } from '../hooks/useBackgroundVideo';

/**
 * Propriedades do renderizador de camada de fundo com suporte a vídeo em loop.
 */
interface BackgroundVideoLoopProps {
  background: BackgroundLayer;
  crossfadeDurationMs?: number;
  isPreview?: boolean;
  isFullscreenMedia?: boolean;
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
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden bg-black pointer-events-none"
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
          activeBuffer === 'A' ? 'opacity-100 z-10' : 'opacity-0 z-0'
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
          activeBuffer === 'B' ? 'opacity-100 z-10' : 'opacity-0 z-0'
        }`}
        style={{ transitionDuration: `${crossfadeDurationMs}ms` }}
      />

      <div className="absolute inset-0 bg-black/30 z-20 pointer-events-none" />
    </div>
  );
}

interface PreviewVideoLayerProps {
  source: string;
  isFullscreenMedia: boolean;
  containerRef: ReturnType<typeof useBackgroundVideo>['containerRef'];
  previewVideoRef: ReturnType<typeof useBackgroundVideo>['previewVideoRef'];
}

function PreviewVideoLayer({ source, isFullscreenMedia, containerRef, previewVideoRef }: PreviewVideoLayerProps) {
  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden bg-black pointer-events-none"
      style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
    >
      <video
        ref={previewVideoRef}
        src={source}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        className={`absolute inset-0 h-full w-full ${isFullscreenMedia ? 'object-contain' : 'object-cover'}`}
      />
      {!isFullscreenMedia && <div className="absolute inset-0 bg-black/30 z-20 pointer-events-none" />}
    </div>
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
}: BackgroundVideoLoopProps) {
  const { activeBuffer, containerRef, previewVideoRef, fullscreenVideoRef, videoRefA, videoRefB } = useBackgroundVideo({
    background,
    crossfadeDurationMs,
    isPreview,
    isFullscreenMedia,
  });

  if (background.type === 'color') {
    return (
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{ backgroundColor: background.source || '#0F172A' }}
      />
    );
  }

  if (background.type === 'image') {
    return (
      <img
        src={background.source}
        alt=""
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
      />
    );
  }

  if (isPreview) {
    return (
      <PreviewVideoLayer
        source={background.source}
        isFullscreenMedia={isFullscreenMedia}
        containerRef={containerRef}
        previewVideoRef={previewVideoRef}
      />
    );
  }

  if (isFullscreenMedia) {
    return (
      <div ref={containerRef} className="absolute inset-0 overflow-hidden bg-black pointer-events-none">
        <video
          ref={fullscreenVideoRef}
          src={background.source}
          autoPlay
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-contain"
        />
      </div>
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
