/**
 * @module slices/media/ui/components/MediaContextItemSection
 * @description Seção de ações individuais de item no menu de contexto de mídia e arquivos.
 */

import {
  Trash2,
  Tv,
  Image as ImageIcon,
  Headphones,
  Eye,
  Pencil,
  ExternalLink,
  Plus,
  BookOpen,
  Palette,
} from '@ui/components/ui/icons';
import { ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import type { MediaContextItemTarget, MediaContextItemActions } from '../types/media-context-menu-types';

/** Propriedades da seção de item individual do menu de contexto. */
interface MediaContextItemSectionProps {
  target: MediaContextItemTarget;
  actions: MediaContextItemActions;
}

type ItemMenuAction = {
  key: string;
  label: string;
  icon: typeof Trash2;
  iconClass: string;
  destructive?: boolean;
  onClick: () => void;
};

function appendItemAction(
  list: ItemMenuAction[],
  handler: (() => void) | undefined,
  meta: Omit<ItemMenuAction, 'onClick'>,
  enabled = true,
): void {
  if (enabled && handler) {
    list.push({ ...meta, onClick: handler });
  }
}

function buildItemMenuActions(props: MediaContextItemSectionProps): ItemMenuAction[] {
  const isAudio = Boolean(props.target.isAudioItem);
  const primaryLabel =
    props.target.primaryActionLabel || (isAudio ? 'Reproduzir Áudio' : 'Definir como Fundo de Louvor');
  const actions: ItemMenuAction[] = [];

  appendItemAction(
    actions,
    props.actions.onProjectFullscreen,
    { key: 'fullscreen', label: 'Projetar em Tela Cheia', icon: Tv, iconClass: 'text-live-foreground' },
    !isAudio,
  );
  appendItemAction(actions, props.actions.onPrimaryAction, {
    key: 'primary',
    label: primaryLabel,
    icon: isAudio ? Headphones : ImageIcon,
    iconClass: 'text-muted-foreground',
  });
  appendItemAction(
    actions,
    props.actions.onCopyToWorshipBg,
    { key: 'copy-worship-bg', label: 'Copiar para Fundo de Louvor', icon: Palette, iconClass: 'text-muted-foreground' },
    !isAudio,
  );
  appendItemAction(
    actions,
    props.actions.onCopyToBibleBg,
    {
      key: 'copy-bible-bg',
      label: 'Copiar para Fundo da Bíblia',
      icon: BookOpen,
      iconClass: 'text-muted-foreground',
    },
    !isAudio,
  );
  appendItemAction(actions, props.actions.onAddToLiturgy, {
    key: 'liturgy',
    label: 'Adicionar ao Roteiro',
    icon: Plus,
    iconClass: 'text-muted-foreground',
  });
  appendItemAction(actions, props.actions.onPreviewItem, {
    key: 'preview',
    label: 'Visualizar Preview',
    icon: Eye,
    iconClass: 'text-muted-foreground',
  });
  appendItemAction(actions, props.actions.onRevealFile, {
    key: 'reveal',
    label: 'Abrir Local do Arquivo no Explorador do SO',
    icon: ExternalLink,
    iconClass: 'text-muted-foreground',
  });
  appendItemAction(actions, props.actions.onRenameItem, {
    key: 'rename',
    label: 'Renomear',
    icon: Pencil,
    iconClass: 'text-muted-foreground',
  });
  appendItemAction(actions, props.actions.onDeleteItem, {
    key: 'delete',
    label: 'Excluir',
    icon: Trash2,
    iconClass: '',
    destructive: true,
  });

  return actions;
}

/**
 * Renderiza ações contextuais para um único item selecionado na grade de mídias ou arquivos.
 */
export function MediaContextItemSection(props: MediaContextItemSectionProps) {
  const actions = buildItemMenuActions(props);

  return (
    <>
      {props.target.itemLabel && (
        <>
          <ContextMenuLabel>{props.target.itemLabel}</ContextMenuLabel>
          <ContextMenuSeparator />
        </>
      )}
      {actions.map(action => {
        const Icon = action.icon;
        return (
          <ContextMenuItem
            key={action.key}
            destructive={action.destructive}
            icon={<Icon className={`h-3.5 w-3.5 ${action.iconClass}`} strokeWidth={1.75} />}
            onClick={() => {
              props.actions.onClose();
              action.onClick();
            }}
          >
            {action.label}
          </ContextMenuItem>
        );
      })}
    </>
  );
}
