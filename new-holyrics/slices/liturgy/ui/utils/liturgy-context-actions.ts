/**
 * @module slices/liturgy/ui/utils/liturgy-context-actions
 * @description Constrói as listas declarativas de ações exibidas no menu de contexto do roteiro litúrgico.
 */

import {
  Trash2,
  Play,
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
  type LucideIcon,
} from 'lucide-react';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import type { LiturgyContextMenuProps } from '../components/LiturgyContextMenu';

/**
 * Representa uma entrada clicável no menu de contexto da liturgia.
 */
export interface MenuActionEntry {
  key: string;
  label: string;
  icon: LucideIcon;
  iconClass: string;
  buttonClass: string;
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
          iconClass: 'text-emerald-400',
          buttonClass: 'hover:bg-emerald-500/20 hover:text-emerald-300',
          onClick: () => props.onProjectItem?.(targetItem),
        }
      : null,
    props.onDuplicateItem
      ? {
          key: 'duplicate',
          label: 'Duplicar no Roteiro',
          icon: Copy,
          iconClass: 'text-zinc-400',
          buttonClass: 'hover:bg-zinc-800',
          onClick: () => props.onDuplicateItem?.(targetItem),
        }
      : null,
    props.onMoveItemUp
      ? {
          key: 'move-up',
          label: 'Mover para Cima',
          icon: ArrowUp,
          iconClass: 'text-zinc-400',
          buttonClass: 'hover:bg-zinc-800',
          onClick: () => props.onMoveItemUp?.(targetItem),
        }
      : null,
    props.onMoveItemDown
      ? {
          key: 'move-down',
          label: 'Mover para Baixo',
          icon: ArrowDown,
          iconClass: 'text-zinc-400',
          buttonClass: 'hover:bg-zinc-800',
          onClick: () => props.onMoveItemDown?.(targetItem),
        }
      : null,
    props.onDeleteItem
      ? {
          key: 'delete',
          label: 'Remover do Roteiro',
          icon: Trash2,
          iconClass: '',
          buttonClass: 'hover:bg-rose-500/20 text-rose-300',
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
    {
      key: 'song',
      label: 'Música Selecionada',
      icon: Music,
      iconClass: 'text-zinc-400',
      buttonClass: 'hover:bg-zinc-900',
    },
    Boolean(props.hasSelectedSong),
  );
  pushAction(
    entries,
    props.onAddSelectedBible,
    {
      key: 'bible',
      label: 'Leitura Bíblica Atual',
      icon: BookOpen,
      iconClass: 'text-amber-400',
      buttonClass: 'hover:bg-zinc-900',
    },
    Boolean(props.hasSelectedBible),
  );
  pushAction(entries, props.onOpenQuickText, {
    key: 'quick-text',
    label: 'Aviso Rápido / Texto',
    icon: MessageSquare,
    iconClass: 'text-amber-400',
    buttonClass: 'hover:bg-zinc-900',
  });
  pushAction(entries, props.onAddCountdown, {
    key: 'countdown',
    label: 'Contagem Regressiva (5 min)',
    icon: Clock,
    iconClass: 'text-emerald-400',
    buttonClass: 'hover:bg-zinc-900',
  });
  pushAction(entries, props.onAddMediaTab, {
    key: 'media',
    label: 'Imagem ou Vídeo...',
    icon: ImageIcon,
    iconClass: 'text-purple-400',
    buttonClass: 'hover:bg-zinc-900',
  });
  pushAction(entries, props.onAddFileTab, {
    key: 'file',
    label: 'Arquivo / Apresentação...',
    icon: Presentation,
    iconClass: 'text-orange-400',
    buttonClass: 'hover:bg-zinc-900',
  });
  pushAction(entries, props.onAddNote, {
    key: 'note',
    label: 'Anotação de Culto',
    icon: FileText,
    iconClass: 'text-indigo-400',
    buttonClass: 'hover:bg-zinc-900',
  });
  return entries;
}
