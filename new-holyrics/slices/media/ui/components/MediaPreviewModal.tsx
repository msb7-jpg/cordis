/**
 * @module slices/media/ui/components/MediaPreviewModal
 * @description Lightbox de visualização ampliada para imagens, vídeos e faixas de áudio do catálogo.
 */

import { X } from 'lucide-react';
import type { MediaItem } from '../../contracts/media-contracts';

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
  const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-xs"
    >
      <div
        onClick={event => event.stopPropagation()}
        className="flex w-full max-w-3xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <span className="text-xs font-semibold text-white truncate">{item.name}</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-center bg-black p-4 min-h-[300px] max-h-[65vh]">
          {item.type === 'IMAGE' ? (
            <img src={streamUrl} alt={item.name} className="max-h-[60vh] max-w-full object-contain" />
          ) : item.type === 'VIDEO' ? (
            <video src={streamUrl} controls autoPlay className="max-h-[60vh] max-w-full object-contain" />
          ) : (
            <audio src={streamUrl} controls autoPlay className="w-full max-w-md" />
          )}
        </div>

        {item.type !== 'AUDIO' && (
          <div className="flex justify-end gap-2 border-t border-zinc-800 px-4 py-3 bg-zinc-950">
            <button
              type="button"
              onClick={() => {
                onApplyBackground(item);
                onClose();
              }}
              className="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-sky-400 transition"
            >
              Projetar no Telão
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
