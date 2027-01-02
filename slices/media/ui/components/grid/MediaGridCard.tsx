/**
 * @module slices/media/ui/components/MediaGridCard
 * @description Card individual de mídia (imagem, vídeo ou áudio) com blur-up progressivo, drag-and-drop e ações rápidas.
 */

import { FrozenIndicatorIcon } from '@ui/components/ui/frozen-indicator-icon';
import { Film, Image, Music } from '@ui/components/ui/icons';
import { MediaThumbCard } from '@ui/components/ui/media-thumb-card';
import { isFrozenMediaItem, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { splitDisplayFileName } from '@ui/core/utils/drag-and-file-helpers';
import type { MediaItem } from '../../../contracts/media-contracts';
import { useMediaGridContext } from '../../context/MediaGridContext';
import { preloadMediaImage } from '../../services/media-aspect-cache';
import { getMediaThumbUrl, getMediaTinyThumbUrl } from '../../services/media-urls';
import { handleMediaCardDragStart, isMediaItemActive } from '../../utils/media-grid-card-helpers';
import { MediaVideoThumb } from '../preview/MediaVideoThumb';

/** Propriedades de um card de mídia na grade virtualizada. */
interface MediaGridCardProps {
  item: MediaItem;
}

function MediaCardTypeIcon({ type }: { type: MediaItem['type'] }) {
  if (type === 'VIDEO') return <Film className="h-3 w-3 text-foreground" />;
  if (type === 'AUDIO') return <Music className="h-3 w-3 text-foreground" />;
  return <Image className="h-3 w-3 text-foreground" />;
}

/**
 * Renderiza um card interativo e arrastável para um item de imagem, vídeo ou áudio.
 */
export function MediaGridCard({ item }: MediaGridCardProps) {
  const { cardActions, selection, filteredMedia, activeBackground, currentAudioTrackId } = useMediaGridContext();
  const { onItemClick, onApplyBackground, onProjectMedia, onDragMediaItem, onOpenCardContextMenu } = cardActions;
  const { selectedIds, isMarqueeActive, isSelected } = selection;

  const isCardSelected = isSelected(item.id);
  const isCurrentlyActive = isMediaItemActive(item, currentAudioTrackId, activeBackground);
  const frozenSnapshot = useFrozenSnapshot();
  const isFrozenCard = isFrozenMediaItem(frozenSnapshot, item.id);
  const cardVariant = isCurrentlyActive ? 'positive' : isCardSelected ? 'selected' : 'default';
  const { stem, extension } = splitDisplayFileName(item.name, item.path);

  const progressiveImage =
    item.type === 'IMAGE'
      ? {
          src: getMediaThumbUrl(item.id),
          placeholderSrc: getMediaTinyThumbUrl(item.id),
          alt: item.name,
        }
      : undefined;

  const fallbackPreview =
    item.type === 'VIDEO' ? (
      <MediaVideoThumb mediaId={item.id} alt={item.name} />
    ) : item.type === 'AUDIO' ? (
      <Music className="h-5 w-5 text-muted-foreground" />
    ) : (
      <Image className="h-5 w-5 text-muted-foreground" />
    );

  return (
    <MediaThumbCard
      role="group"
      data-selectable-id={item.id}
      data-live={isCurrentlyActive ? 'true' : undefined}
      thumbId={item.id}
      variant={cardVariant}
      selected={isCardSelected}
      draggable
      progressiveImage={progressiveImage}
      preview={fallbackPreview}
      topLeft={<MediaCardTypeIcon type={item.type} />}
      topRight={isFrozenCard ? <FrozenIndicatorIcon className="h-3 w-3" /> : undefined}
      title={stem}
      meta={extension || undefined}
      onDragStart={event =>
        handleMediaCardDragStart(event, item, isCardSelected, selectedIds, filteredMedia, onDragMediaItem)
      }
      onClick={event => {
        if (isMarqueeActive) return;
        const { handledAsMultiSelect } = onItemClick(item.id, event);
        if (handledAsMultiSelect) return;
        if (item.type === 'AUDIO') {
          onApplyBackground(item);
        }
      }}
      onDoubleClick={() => onProjectMedia?.(item)}
      onContextMenu={event => {
        event.preventDefault();
        event.stopPropagation();
        if (item.type === 'IMAGE') {
          preloadMediaImage(item.id);
        }
        onOpenCardContextMenu(item, event.clientX, event.clientY, isCardSelected && selectedIds.size > 1);
      }}
    />
  );
}
