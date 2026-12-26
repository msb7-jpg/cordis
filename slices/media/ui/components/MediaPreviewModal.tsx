/**
 * @module slices/media/ui/components/MediaPreviewModal
 * @description Lightbox de visualização ampliada para imagens, vídeos e faixas de áudio do catálogo.
 */

import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import type { MediaItem } from '../../contracts/media-contracts';
import { getMediaStreamUrl } from '../services/media-urls';

/** Propriedades do modal de preview ampliado de mídia. */
interface MediaPreviewModalProps {
  item: MediaItem;
  onClose: () => void;
  onApplyBackground: (item: MediaItem) => void;
}

/**
 * Modal Lightbox para visualização e projeção rápida de um item de mídia.
 */
export function MediaPreviewModal({ item, onClose, onApplyBackground }: MediaPreviewModalProps) {
  const streamUrl = getMediaStreamUrl(item.id);

  return (
    <Modal isOpen onClose={onClose} size="xl" height="fixed-lg" testId="media-preview-modal">
      <ModalHeader title={item.name} onClose={onClose} />

      <ModalBody padding="none" scrollable={false}>
        <Surface tone="canvas" padding="md" className="flex h-full min-h-0 items-center justify-center">
          {item.type === 'IMAGE' ? (
            <img src={streamUrl} alt={item.name} className="max-h-full max-w-full object-contain" />
          ) : item.type === 'VIDEO' ? (
            <video src={streamUrl} controls autoPlay className="max-h-full max-w-full object-contain" />
          ) : (
            <audio src={streamUrl} controls autoPlay className="w-full max-w-md" />
          )}
        </Surface>
      </ModalBody>

      {item.type !== 'AUDIO' && (
        <ModalFooter>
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
        </ModalFooter>
      )}
    </Modal>
  );
}
