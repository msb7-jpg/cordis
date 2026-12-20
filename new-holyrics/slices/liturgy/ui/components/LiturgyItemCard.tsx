/**
 * @module slices/liturgy/ui/components/LiturgyItemCard
 * @description Card individual de item polimórfico renderizado na coluna do roteiro litúrgico.
 */

import { Music, BookOpen, Film, FileText, Clock, Presentation } from 'lucide-react';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import type { LiturgyItem } from '../../contracts/liturgy-schema';

/**
 * Propriedades do card de item litúrgico na coluna de roteiro.
 */
interface LiturgyItemCardProps {
  item: LiturgyItem;
  index: number;
  isLive: boolean;
  isSelected?: boolean;
  isDragging?: boolean;
  onSelect: (item: LiturgyItem) => void;
  onProject?: (item: LiturgyItem) => void;
  onContextMenu: (event: React.MouseEvent, item: LiturgyItem) => void;
  onDragStart: (event: React.DragEvent, index: number) => void;
  onDragOver: (event: React.DragEvent, index: number) => void;
  onDrop: (event: React.DragEvent, index: number) => void;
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
  onSelect,
  onProject,
  onContextMenu,
  onDragStart,
  onDragOver,
  onDrop,
}: LiturgyItemCardProps) {
  const meta = getItemMeta(item);
  const Icon = meta.icon;

  return (
    <Card
      variant={isLive ? 'default' : isSelected ? 'muted' : 'ghost'}
      padding="sm"
      dimmed={isDragging}
      interactive
      draggable
      onDragStart={event => onDragStart(event, index)}
      onDragOver={event => onDragOver(event, index)}
      onDrop={event => onDrop(event, index)}
      onContextMenu={event => onContextMenu(event, item)}
      onClick={() => onSelect(item)}
      onDoubleClick={() => onProject?.(item)}
      className="relative flex flex-col"
    >
      <div className="flex items-center justify-between gap-1">
        <span
          className={
            isLive
              ? 'flex items-center gap-1.5 font-mono text-2xs font-medium uppercase text-foreground-soft'
              : isSelected
                ? 'flex items-center gap-1.5 font-mono text-2xs font-medium uppercase text-foreground-secondary'
                : 'flex items-center gap-1.5 font-mono text-2xs font-medium uppercase text-subtle-foreground'
          }
        >
          <Icon className="h-3 w-3" strokeWidth={1.75} />
          {meta.label}
        </span>
        {isLive && <LiveIndicator variant="dot" />}
      </div>

      <p className="mt-1 truncate text-xs font-medium text-foreground">
        <span className="mr-1 font-mono tabular-nums text-subtle-foreground">
          {String(index + 1).padStart(2, '0')}.
        </span>
        {item.title}
      </p>

      <p className="truncate text-caption text-muted-foreground">{meta.subtitle}</p>
    </Card>
  );
}
