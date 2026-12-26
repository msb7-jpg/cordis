/**
 * @module slices/media/ui/components/MediaPreviewModal
 * @description Lightbox em tela cheia com animação FLIP spring (`ui-layouts/media-modal`) para imagens, vídeos (sempre mutados ao iniciar) e áudio.
 */

import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Lightbox } from '@ui/components/ui/lightbox';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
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
  onClose: () => void;
  onMediaReady: (mediaId: string, width: number, height: number) => void;
}

function VisualPreviewContent({ item, isOpen, isFullReady, onClose, onMediaReady }: VisualPreviewContentProps) {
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
    </div>
  );
}

/**
 * Lightbox em tela cheia para imagens e vídeos (sempre mutados inicialmente por segurança durante cultos ao vivo),
 * ou modal compacto para prévia manual de áudio (sem autoplay).
 */
export function MediaPreviewModal({ item, onClose, onApplyBackground }: MediaPreviewModalProps) {
  const loadedMediaId = useSignal<string | null>(null);
  const detectedRatio = useSignal<{ id: string; ratio: number } | null>(null);

  const isAudioOpen = item?.type === 'AUDIO';
  const visualItem = item && item.type !== 'AUDIO' ? item : null;
  const isVisualOpen = Boolean(visualItem);
  const isFullReady = visualItem !== null && loadedMediaId.value === visualItem.id;
  const aspectRatio = visualItem
    ? detectedRatio.value?.id === visualItem.id
      ? detectedRatio.value.ratio
      : getCachedMediaAspectRatio(visualItem.id, visualItem.resolution)
    : undefined;

  const handleMediaReady = (mediaId: string, width: number, height: number) => {
    loadedMediaId.value = mediaId;
    if (width > 0 && height > 0) {
      setCachedMediaAspectRatio(mediaId, width, height);
      detectedRatio.value = { id: mediaId, ratio: width / height };
    }
  };

  return (
    <>
      <Modal isOpen={isAudioOpen} onClose={onClose} size="sm" height="auto" testId="media-preview-modal">
        <ModalHeader title={isAudioOpen ? item.name : ''} onClose={onClose} />
        <ModalBody padding="md" scrollable={false}>
          {isAudioOpen && <audio src={getMediaStreamUrl(item.id)} controls preload="metadata" className="w-full" />}
        </ModalBody>
      </Modal>

      <Lightbox
        isOpen={isVisualOpen}
        onClose={onClose}
        originSelector={visualItem ? `[data-media-thumb="${visualItem.id}"]` : undefined}
        aspectRatio={aspectRatio}
        title={visualItem?.name}
        testId="media-preview-modal"
        action={
          visualItem && (
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                onApplyBackground(visualItem);
                onClose();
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
          onClose={onClose}
          onMediaReady={handleMediaReady}
        />
      </Lightbox>
    </>
  );
}
