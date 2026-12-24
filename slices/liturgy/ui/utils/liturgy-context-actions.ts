/**
 * @module slices/liturgy/ui/utils/liturgy-context-actions
 * @description Constrói as listas declarativas de ações exibidas no menu de contexto do roteiro litúrgico.
 */

import {
  Trash2,
  Play,
  Pencil,
  Clock,
  FileText,
  MessageSquare,
  Music,
  BookOpen,
  Image as ImageIcon,
  Presentation,
  Copy,
  ArrowUp,
  ArrowDown,
  type IconComponent,
} from '@ui/components/ui/icons';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import type { LiturgyContextMenuProps } from '../components/LiturgyContextMenu';

/**
 * Representa uma entrada clicável no menu de contexto da liturgia.
 */
export interface MenuActionEntry {
  key: string;
  label: string;
  icon: IconComponent;
  iconClass: string;
  destructive?: boolean;
  onClick: () => void;
}

/**
 * Constrói as ações contextuais para o item atualmente sob o cursor.
 *
 * @param props - Propriedades do menu de contexto.
 * @param targetItem - Item litúrgico selecionado pelo clique direito.
 * @returns Lista de ações aplicáveis ao item.
 */
export function buildTargetItemActions(props: LiturgyContextMenuProps, targetItem: LiturgyItem): MenuActionEntry[] {
  const entries: Array<MenuActionEntry | null> = [
    props.onProjectItem
      ? {
          key: 'project',
          label: 'Projetar Agora',
          icon: Play,
          iconClass: 'text-live-foreground',
          onClick: () => props.onProjectItem?.(targetItem),
        }
      : null,
    targetItem.type === 'TEXT' && props.onEditNote
      ? {
          key: 'edit-note',
          label: 'Editar Anotação',
          icon: Pencil,
          iconClass: 'text-muted-foreground',
          onClick: () => props.onEditNote?.(targetItem),
        }
      : null,
    props.onDuplicateItem
      ? {
          key: 'duplicate',
          label: 'Duplicar no Roteiro',
          icon: Copy,
          iconClass: 'text-muted-foreground',
          onClick: () => props.onDuplicateItem?.(targetItem),
        }
      : null,
    props.onMoveItemUp
      ? {
          key: 'move-up',
          label: 'Mover para Cima',
          icon: ArrowUp,
          iconClass: 'text-muted-foreground',
          onClick: () => props.onMoveItemUp?.(targetItem),
        }
      : null,
    props.onMoveItemDown
      ? {
          key: 'move-down',
          label: 'Mover para Baixo',
          icon: ArrowDown,
          iconClass: 'text-muted-foreground',
          onClick: () => props.onMoveItemDown?.(targetItem),
        }
      : null,
    props.onDeleteItem
      ? {
          key: 'delete',
          label: 'Remover do Roteiro',
          icon: Trash2,
          iconClass: '',
          destructive: true,
          onClick: () => props.onDeleteItem?.(targetItem.id),
        }
      : null,
  ];
  return entries.filter((entry): entry is MenuActionEntry => entry !== null);
}

function pushAction(
  entries: MenuActionEntry[],
  onClick: (() => void) | undefined,
  meta: Omit<MenuActionEntry, 'onClick'>,
  enabled = true,
): void {
  if (enabled && onClick) {
    entries.push({ ...meta, onClick });
  }
}

/**
 * Constrói as ações de adição rápida de novos itens ao roteiro.
 *
 * @param props - Propriedades do menu de contexto.
 * @returns Lista de ações de inserção disponíveis.
 */
export function buildAddActions(props: LiturgyContextMenuProps): MenuActionEntry[] {
  const entries: MenuActionEntry[] = [];
  pushAction(
    entries,
    props.onAddSelectedSong,
    { key: 'song', label: 'Música Selecionada', icon: Music, iconClass: 'text-muted-foreground' },
    Boolean(props.hasSelectedSong),
  );
  pushAction(
    entries,
    props.onAddSelectedBible,
    { key: 'bible', label: 'Leitura Bíblica Atual', icon: BookOpen, iconClass: 'text-muted-foreground' },
    Boolean(props.hasSelectedBible),
  );
  pushAction(entries, props.onOpenBibleExplorer, {
    key: 'bible-explorer',
    label: 'Passagem Bíblica...',
    icon: BookOpen,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, props.onOpenQuickText, {
    key: 'quick-text',
    label: 'Aviso Rápido / Texto',
    icon: MessageSquare,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, props.onAddCountdown, {
    key: 'countdown',
    label: 'Contagem Regressiva (5 min)',
    icon: Clock,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, props.onAddMediaTab, {
    key: 'media',
    label: 'Imagem ou Vídeo...',
    icon: ImageIcon,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, props.onAddFileTab, {
    key: 'file',
    label: 'Arquivo / Apresentação...',
    icon: Presentation,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, props.onAddNote, {
    key: 'note',
    label: 'Anotação de Culto',
    icon: FileText,
    iconClass: 'text-muted-foreground',
  });
  return entries;
}
