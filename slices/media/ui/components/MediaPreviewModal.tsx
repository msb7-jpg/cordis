/**
 * @module slices/media/ui/components/MediaPreviewModal
 * @description Lightbox em tela cheia com animação FLIP spring GPU-composited (`ui-layouts/media-modal`) para imagens, vídeos (sempre mutados e montados após o spring) e áudio.
 */

import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Lightbox } from '@ui/components/ui/lightbox';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { isSkippingAnimations } from '@ui/components/ui/motion/MotionProvider';
import type { MediaItem } from '../../contracts/media-contracts';
import { getCachedMediaAspectRatio, setCachedMediaAspectRatio } from '../services/media-aspect-cache';
import { getMediaStreamUrl, getMediaThumbUrl } from '../services/media-urls';

/** Propriedades do modal de preview ampliado de mídia. */
interface MediaPreviewModalProps {
  item: MediaItem | null;
  onClose: () => void;
  onApplyBackground: (item: MediaItem) => void;
}

interface VisualPreviewContentProps {
  item: MediaItem | null;
  isOpen: boolean;
  isFullReady: boolean;
  shouldMountVideo: boolean;
  onClose: () => void;
  onMediaReady: (mediaId: string, width: number, height: number) => void;
}

function VisualPreviewContent({
  item,
  isOpen,
  isFullReady,
  shouldMountVideo,
  onClose,
  onMediaReady,
}: VisualPreviewContentProps) {
  if (!item) return null;
  const streamUrl = getMediaStreamUrl(item.id);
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
          muted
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
  visualItem: MediaItem | null,
  detectedRatio: { id: string; ratio: number } | null,
): number | undefined {
  if (!visualItem) return undefined;
  if (detectedRatio?.id === visualItem.id) return detectedRatio.ratio;
  return getCachedMediaAspectRatio(visualItem.id, visualItem.resolution);
}

function canMountVideoPreview(visualItem: MediaItem | null, videoMountedId: string | null): boolean {
  if (visualItem?.type !== 'VIDEO') return false;
  return isSkippingAnimations() || videoMountedId === visualItem.id;
}

/**
 * Lightbox em tela cheia para imagens e vídeos (sempre mutados inicialmente por segurança durante cultos ao vivo;
 * vídeo só monta após o término da transição spring para evitar queda de frames em 4K),
 * ou modal compacto para prévia manual de áudio (sem autoplay).
 */
export function MediaPreviewModal({ item, onClose, onApplyBackground }: MediaPreviewModalProps) {
  const loadedMediaId = useSignal<string | null>(null);
  const videoMountedId = useSignal<string | null>(null);
  const detectedRatio = useSignal<{ id: string; ratio: number } | null>(null);

  const isAudioOpen = item?.type === 'AUDIO';
  const visualItem = item && item.type !== 'AUDIO' ? item : null;
  const isVisualOpen = Boolean(visualItem);
  const isFullReady = visualItem !== null && loadedMediaId.value === visualItem.id;
  const shouldMountVideo = canMountVideoPreview(visualItem, videoMountedId.value);
  const aspectRatio = resolvePreviewAspectRatio(visualItem, detectedRatio.value);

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
    <>
      <Modal isOpen={isAudioOpen} onClose={handleClose} size="sm" height="auto" testId="media-preview-modal">
        <ModalHeader title={isAudioOpen ? item.name : ''} onClose={handleClose} />
        <ModalBody padding="md" scrollable={false}>
          {isAudioOpen && <audio src={getMediaStreamUrl(item.id)} controls preload="metadata" className="w-full" />}
        </ModalBody>
      </Modal>

      <Lightbox
        isOpen={isVisualOpen}
        onClose={handleClose}
        originSelector={visualItem ? `[data-media-thumb="${visualItem.id}"]` : undefined}
        aspectRatio={aspectRatio}
        title={visualItem?.name}
        testId="media-preview-modal"
        onOpenComplete={() => {
          if (visualItem?.type === 'VIDEO' && videoMountedId.value !== visualItem.id) {
            videoMountedId.value = visualItem.id;
          }
        }}
        action={
          visualItem && (
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                onApplyBackground(visualItem);
                handleClose();
              }}
            >
              Projetar no Telão
            </Button>
          )
        }
      >
        <VisualPreviewContent
          item={visualItem}
          isOpen={isVisualOpen}
          isFullReady={isFullReady}
          shouldMountVideo={shouldMountVideo}
          onClose={handleClose}
          onMediaReady={handleMediaReady}
        />
      </Lightbox>
    </>
  );
}
