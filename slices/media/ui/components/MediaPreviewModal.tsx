/**
 * @module slices/media/ui/components/MediaPreviewModal
 * @description Lightbox de visualização ampliada para imagens, vídeos e faixas de áudio do catálogo.
 */

import { Button } from '@ui/components/ui/button';
import { Lightbox } from '@ui/components/ui/lightbox';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import type { MediaItem } from '../../contracts/media-contracts';
import { getMediaStreamUrl } from '../services/media-urls';

/** Propriedades do modal de preview ampliado de mídia. */
interface MediaPreviewModalProps {
  item: MediaItem;
  onClose: () => void;
  onApplyBackground: (item: MediaItem) => void;
}

/**
 * Lightbox em tela cheia para imagens e vídeos, ou modal compacto para prévia de áudio.
 */
export function MediaPreviewModal({ item, onClose, onApplyBackground }: MediaPreviewModalProps) {
  const streamUrl = getMediaStreamUrl(item.id);

  if (item.type === 'AUDIO') {
    return (
      <Modal isOpen onClose={onClose} size="sm" height="auto" testId="media-preview-modal">
        <ModalHeader title={item.name} onClose={onClose} />
        <ModalBody padding="md" scrollable={false}>
          <audio src={streamUrl} controls autoPlay className="w-full" />
        </ModalBody>
      </Modal>
    );
  }

  return (
    <Lightbox
      isOpen
      onClose={onClose}
      title={item.name}
      testId="media-preview-modal"
      action={
        <Button
          variant="accent"
          size="sm"
          onClick={() => {
            onApplyBackground(item);
            onClose();
          }}
        >
          Projetar no Telão
        </Button>
      }
    >
      {item.type === 'IMAGE' ? (
        <img src={streamUrl} alt={item.name} className="max-h-[90vh] max-w-[92vw] object-contain" />
      ) : (
        <video src={streamUrl} controls autoPlay className="max-h-[90vh] max-w-[92vw] object-contain" />
      )}
    </Lightbox>
  );
}
