/**
 * @module slices/liturgy/ui/components/LiturgyItemCard
 * @description Card individual de item polimórfico renderizado na coluna do roteiro litúrgico.
 */

import { Music, BookOpen, Film, FileText, Clock, Presentation } from '@ui/components/ui/icons';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/live-strip/FrozenIndicatorIcon';
import { isFrozenLiturgyItem, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Card } from '@ui/components/ui/card';
import { ReorderDragHandle } from '@ui/components/ui/motion/reorder-list';
import { Surface } from '@ui/components/ui/surface';
import type { LiturgyItem } from '../../../contracts/liturgy-schema';

/** Callbacks de Drag & Drop agrupados para o card do roteiro litúrgico. */
interface LiturgyItemDragHandlers {
  onDragStart: (event: React.DragEvent, index: number) => void;
  onDragOver: (event: React.DragEvent, index: number) => void;
  onDragEnd?: () => void;
  onDrop: (event: React.DragEvent, index: number) => void;
}

/**
 * Propriedades do card de item litúrgico na coluna de roteiro.
 */
interface LiturgyItemCardProps {
  item: LiturgyItem;
  index: number;
  isLive: boolean;
  isSelected?: boolean;
  isDragging?: boolean;
  isDropTarget?: boolean;
  onSelect: (item: LiturgyItem) => void;
  onProject?: (item: LiturgyItem) => void;
  onContextMenu: (event: React.MouseEvent, item: LiturgyItem) => void;
  drag: LiturgyItemDragHandlers;
}

type ItemMeta = {
  label: string;
  icon: typeof Music;
  subtitle: string;
};

function getMediaMeta(item: Extract<LiturgyItem, { type: 'MEDIA' }>): ItemMeta {
  const isVideo = item.mediaType === 'VIDEO';
  return {
    label: isVideo ? 'Vídeo' : 'Imagem',
    icon: Film,
    subtitle: isVideo ? 'Vídeo / Loop' : 'Imagem de fundo',
  };
}

function getTextMeta(item: Extract<LiturgyItem, { type: 'TEXT' }>): ItemMeta {
  const isNotice = item.category === 'ALERT' || item.category === 'ANNOUNCEMENT';
  const linesCount = item.content.length;
  return {
    label: isNotice ? 'Aviso' : 'Anotação',
    icon: FileText,
    subtitle: `${linesCount} ${linesCount === 1 ? 'linha' : 'linhas'}`,
  };
}

const ITEM_META_RESOLVERS: { [K in LiturgyItem['type']]: (item: Extract<LiturgyItem, { type: K }>) => ItemMeta } = {
  SONG: item => ({ label: 'Louvor', icon: Music, subtitle: item.artist || 'Acervo musical' }),
  BIBLE: item => ({ label: 'Escrituras', icon: BookOpen, subtitle: `Versão ${item.version || 'ACF'}` }),
  MEDIA: getMediaMeta,
  PPTX: () => ({ label: 'Arquivo', icon: Presentation, subtitle: 'Apresentação / Slides' }),
  COUNTDOWN: item => ({
    label: 'Contagem',
    icon: Clock,
    subtitle: `${Math.round((item.targetDurationSeconds || 300) / 60)} min cronometrados`,
  }),
  TEXT: getTextMeta,
};

function getItemMeta(item: LiturgyItem): ItemMeta {
  const resolver = ITEM_META_RESOLVERS[item.type] as (entry: LiturgyItem) => ItemMeta;
  return resolver(item);
}

/**
 * Card de exibição do item com superfície limpa, semântica Preview vs Live e Drag & Drop.
 */
export function LiturgyItemCard({
  item,
  index,
  isLive,
  isSelected = false,
  isDragging = false,
  isDropTarget = false,
  onSelect,
  onProject,
  onContextMenu,
  drag,
}: LiturgyItemCardProps) {
  const meta = getItemMeta(item);
  const Icon = meta.icon;
  const frozenSnapshot = useFrozenSnapshot();
  const isFrozenItem = isFrozenLiturgyItem(frozenSnapshot, item);

  return (
    <div className="relative flex flex-col">
      {isDropTarget && (
        <Surface
          tone="accent-solid"
          radius="full"
          aria-hidden="true"
          data-testid="liturgy-drop-indicator"
          className="pointer-events-none absolute -top-0.5 right-1 left-1 z-10 h-0.5"
        />
      )}
      <Card
        variant={isLive ? 'positive' : isSelected ? 'muted' : 'ghost'}
        padding="sm"
        dimmed={isDragging}
        interactive
        data-selectable-id={item.id}
        onDragOver={event => drag.onDragOver(event, index)}
        onDrop={event => drag.onDrop(event, index)}
        onContextMenu={event => onContextMenu(event, item)}
        onClick={() => onSelect(item)}
        onDoubleClick={() => onProject?.(item)}
        className="relative flex flex-col"
      >
        <div className="flex flex-col pr-6">
          <div className="flex items-center justify-between gap-1">
            <span
              className={
                isLive
                  ? 'flex items-center gap-1.5 font-mono text-caption font-medium uppercase text-foreground-soft'
                  : isSelected
                    ? 'flex items-center gap-1.5 font-mono text-caption font-medium uppercase text-foreground-secondary'
                    : 'flex items-center gap-1.5 font-mono text-caption font-medium uppercase text-subtle-foreground'
              }
            >
              <Icon className="h-3 w-3" strokeWidth={1.75} />
              {meta.label}
            </span>
            {isFrozenItem && <FrozenIndicatorIcon className="h-3 w-3" />}
          </div>

          <p className="mt-1 truncate text-ui font-medium text-foreground">
            <span className="mr-1 font-mono tabular-nums text-subtle-foreground">
              {String(index + 1).padStart(2, '0')}.
            </span>
            {item.title}
          </p>

          <p className="truncate text-xs text-muted-foreground">{meta.subtitle}</p>
        </div>
      </Card>
      <ReorderDragHandle hitArea="strip" size="md" title="Arrastar para reordenar" />
    </div>
  );
}
