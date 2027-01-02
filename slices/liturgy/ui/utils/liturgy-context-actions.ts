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
import type { LiturgyContextMenuProps } from '../components/schedule/LiturgyContextMenu';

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
  const { actions } = props;
  const entries: Array<MenuActionEntry | null> = [
    actions.onProjectItem
      ? {
          key: 'project',
          label: 'Projetar Agora',
          icon: Play,
          iconClass: 'text-live-foreground',
          onClick: () => actions.onProjectItem?.(targetItem),
        }
      : null,
    targetItem.type === 'BIBLE' && actions.onOpenInBible
      ? {
          key: 'open-in-bible',
          label: 'Abrir na Bíblia',
          icon: BookOpen,
          iconClass: 'text-muted-foreground',
          onClick: () => actions.onOpenInBible?.(targetItem),
        }
      : null,
    targetItem.type === 'TEXT' && actions.onEditNote
      ? {
          key: 'edit-note',
          label: 'Editar Anotação',
          icon: Pencil,
          iconClass: 'text-muted-foreground',
          onClick: () => actions.onEditNote?.(targetItem),
        }
      : null,
    actions.onDuplicateItem
      ? {
          key: 'duplicate',
          label: 'Duplicar no Roteiro',
          icon: Copy,
          iconClass: 'text-muted-foreground',
          onClick: () => actions.onDuplicateItem?.(targetItem),
        }
      : null,
    actions.onMoveItemUp
      ? {
          key: 'move-up',
          label: 'Mover para Cima',
          icon: ArrowUp,
          iconClass: 'text-muted-foreground',
          onClick: () => actions.onMoveItemUp?.(targetItem),
        }
      : null,
    actions.onMoveItemDown
      ? {
          key: 'move-down',
          label: 'Mover para Baixo',
          icon: ArrowDown,
          iconClass: 'text-muted-foreground',
          onClick: () => actions.onMoveItemDown?.(targetItem),
        }
      : null,
    actions.onDeleteItem
      ? {
          key: 'delete',
          label: 'Remover do Roteiro',
          icon: Trash2,
          iconClass: '',
          destructive: true,
          onClick: () => actions.onDeleteItem?.(targetItem.id),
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
  const { target, actions } = props;
  const entries: MenuActionEntry[] = [];
  pushAction(
    entries,
    actions.onAddSelectedSong,
    { key: 'song', label: 'Música Selecionada', icon: Music, iconClass: 'text-muted-foreground' },
    Boolean(target.hasSelectedSong),
  );
  pushAction(
    entries,
    actions.onAddSelectedBible,
    { key: 'bible', label: 'Leitura Bíblica Atual', icon: BookOpen, iconClass: 'text-muted-foreground' },
    Boolean(target.hasSelectedBible),
  );
  pushAction(entries, actions.onOpenBibleExplorer, {
    key: 'bible-explorer',
    label: 'Passagem Bíblica...',
    icon: BookOpen,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, actions.onOpenQuickText, {
    key: 'quick-text',
    label: 'Aviso Rápido / Texto',
    icon: MessageSquare,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, actions.onAddCountdown, {
    key: 'countdown',
    label: 'Contagem Regressiva (5 min)',
    icon: Clock,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, actions.onAddMediaTab, {
    key: 'media',
    label: 'Imagem ou Vídeo...',
    icon: ImageIcon,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, actions.onAddFileTab, {
    key: 'file',
    label: 'Arquivo / Apresentação...',
    icon: Presentation,
    iconClass: 'text-muted-foreground',
  });
  pushAction(entries, actions.onAddNote, {
    key: 'note',
    label: 'Anotação de Culto',
    icon: FileText,
    iconClass: 'text-muted-foreground',
  });
  return entries;
}
