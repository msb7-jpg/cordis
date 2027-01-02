/**
 * @module slices/media/ui/components/MediaPreviewModal
 * @description Lightbox com animação FLIP spring GPU-composited (`ui-layouts/media-modal`) para imagens, vídeos (sempre mutados e montados após o spring) e áudio (sem autoplay).
 */

import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Music } from '@ui/components/ui/icons';
import { Lightbox } from '@ui/components/ui/lightbox';
import { isSkippingAnimations } from '@ui/components/ui/motion/MotionProvider';
import { Surface } from '@ui/components/ui/surface';
import { useSettingsQuery } from '@slices/navigation/ui/queries/settings-queries';
import type { MediaItem } from '../../../contracts/media-contracts';
import { getCachedMediaAspectRatio, setCachedMediaAspectRatio } from '../../services/media-aspect-cache';
import { getMediaStreamUrl, getMediaThumbUrl } from '../../services/media-urls';

/** Propriedades do modal de preview ampliado de mídia. */
interface MediaPreviewModalProps {
  item: MediaItem | null;
  onClose: () => void;
  onApplyBackground: (item: MediaItem) => void;
}

interface PreviewContentProps {
  item: MediaItem | null;
  isOpen: boolean;
  isFullReady: boolean;
  shouldMountVideo: boolean;
  previewStartMuted: boolean;
  onClose: () => void;
  onMediaReady: (mediaId: string, width: number, height: number) => void;
}

function PreviewContent({
  item,
  isOpen,
  isFullReady,
  shouldMountVideo,
  previewStartMuted,
  onClose,
  onMediaReady,
}: PreviewContentProps) {
  if (!item) return null;
  const streamUrl = getMediaStreamUrl(item.id);

  if (item.type === 'AUDIO') {
    return (
      <Surface
        tone="elevated"
        border="subtle"
        radius="2xl"
        padding="lg"
        gap="md"
        className="flex h-full w-full flex-col justify-between"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Surface tone="accent" radius="md" padding="sm" className="flex shrink-0 items-center justify-center">
            <Music className="h-5 w-5 text-accent" strokeWidth={1.75} />
          </Surface>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground-strong">{item.name}</p>
            <p className="truncate text-caption text-muted-foreground">Prévia de áudio (sem reprodução automática)</p>
          </div>
        </div>
        <audio src={streamUrl} controls preload="metadata" className="w-full" />
      </Surface>
    );
  }

  const thumbUrl = getMediaThumbUrl(item.id);
  const readyClass = isFullReady ? 'opacity-100' : 'opacity-0';

  if (item.type === 'IMAGE') {
    return (
      <div className="relative h-full w-full">
        <img src={thumbUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
        <img
          src={streamUrl}
          alt={item.name}
          onClick={onClose}
          onLoad={event => {
            onMediaReady(item.id, event.currentTarget.naturalWidth, event.currentTarget.naturalHeight);
          }}
          className={`relative h-full w-full cursor-zoom-out object-cover transition-opacity duration-150 ${readyClass}`}
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <img src={thumbUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
      {shouldMountVideo && (
        <video
          src={streamUrl}
          controls={isOpen}
          autoPlay
          muted={previewStartMuted}
          loop
          playsInline
          onLoadedData={event => {
            onMediaReady(item.id, event.currentTarget.videoWidth, event.currentTarget.videoHeight);
          }}
          className={`relative h-full w-full object-cover transition-opacity duration-150 ${readyClass}`}
        />
      )}
    </div>
  );
}

function resolvePreviewAspectRatio(
  item: MediaItem | null,
  detectedRatio: { id: string; ratio: number } | null,
): number | undefined {
  if (!item || item.type === 'AUDIO') return undefined;
  if (detectedRatio?.id === item.id) return detectedRatio.ratio;
  return getCachedMediaAspectRatio(item.id, item.resolution);
}

function canMountVideoPreview(item: MediaItem | null, videoMountedId: string | null): boolean {
  if (item?.type !== 'VIDEO') return false;
  return isSkippingAnimations() || videoMountedId === item.id;
}

/**
 * Lightbox unificado com transição FLIP spring GPU-composited para imagens, vídeos (mutados inicialmente e
 * montados após o spring para fluidez em 4K) e faixas de áudio (modo compacto sem autoplay).
 */
export function MediaPreviewModal({ item, onClose, onApplyBackground }: MediaPreviewModalProps) {
  const { data: settings } = useSettingsQuery();
  const loadedMediaId = useSignal<string | null>(null);
  const videoMountedId = useSignal<string | null>(null);
  const detectedRatio = useSignal<{ id: string; ratio: number } | null>(null);

  const isOpen = item !== null;
  const isAudio = item?.type === 'AUDIO';
  const isFullReady = item !== null && loadedMediaId.value === item.id;
  const shouldMountVideo = canMountVideoPreview(item, videoMountedId.value);
  const aspectRatio = resolvePreviewAspectRatio(item, detectedRatio.value);

  const handleMediaReady = (mediaId: string, width: number, height: number) => {
    loadedMediaId.value = mediaId;
    if (width > 0 && height > 0) {
      setCachedMediaAspectRatio(mediaId, width, height);
      detectedRatio.value = { id: mediaId, ratio: width / height };
    }
  };

  const handleClose = () => {
    videoMountedId.value = null;
    onClose();
  };

  return (
    <Lightbox
      isOpen={isOpen}
      onClose={handleClose}
      size={isAudio ? 'compact' : 'full'}
      originSelector={item ? `[data-media-thumb="${item.id}"]` : undefined}
      aspectRatio={aspectRatio}
      title={isAudio ? undefined : item?.name}
      testId="media-preview-modal"
      onOpenComplete={() => {
        if (item?.type === 'VIDEO' && videoMountedId.value !== item.id) {
          videoMountedId.value = item.id;
        }
      }}
      action={
        item &&
        !isAudio && (
          <Button
            variant="accent"
            size="sm"
            onClick={() => {
              onApplyBackground(item);
              handleClose();
            }}
          >
            Projetar no Telão
          </Button>
        )
      }
    >
      <PreviewContent
        item={item}
        isOpen={isOpen}
        isFullReady={isFullReady}
        shouldMountVideo={shouldMountVideo}
        previewStartMuted={settings.media.previewStartMuted}
        onClose={handleClose}
        onMediaReady={handleMediaReady}
      />
    </Lightbox>
  );
}
