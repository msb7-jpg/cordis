/**
 * @module slices/media/ui/components/MediaContextItemSection
 * @description Seção de ações individuais de item no menu de contexto de mídia e arquivos.
 */

import {
  Trash2,
  Presentation,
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

/** Propriedades da seção de item individual do menu de contexto. */
interface MediaContextItemSectionProps {
  itemLabel?: string;
  isAudioItem?: boolean;
  primaryActionLabel?: string;
  onClose: () => void;
  onProjectFullscreen?: () => void;
  onPrimaryAction?: () => void;
  onCopyToWorshipBg?: () => void;
  onCopyToBibleBg?: () => void;
  onPreviewItem?: () => void;
  onAddToLiturgy?: () => void;
  onRevealFile?: () => void;
  onRenameItem?: () => void;
  onDeleteItem?: () => void;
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
  const isAudio = Boolean(props.isAudioItem);
  const primaryLabel = props.primaryActionLabel || (isAudio ? 'Reproduzir Áudio' : 'Definir como Fundo de Louvor');
  const actions: ItemMenuAction[] = [];

  appendItemAction(
    actions,
    props.onProjectFullscreen,
    { key: 'fullscreen', label: 'Projetar em Tela Cheia', icon: Presentation, iconClass: 'text-live-foreground' },
    !isAudio,
  );
  appendItemAction(actions, props.onPrimaryAction, {
    key: 'primary',
    label: primaryLabel,
    icon: isAudio ? Headphones : ImageIcon,
    iconClass: isAudio ? 'text-accent' : 'text-muted-foreground',
  });
  appendItemAction(
    actions,
    props.onCopyToWorshipBg,
    { key: 'copy-worship-bg', label: 'Copiar para Fundo de Louvor', icon: Palette, iconClass: 'text-accent' },
    !isAudio,
  );
  appendItemAction(
    actions,
    props.onCopyToBibleBg,
    {
      key: 'copy-bible-bg',
      label: 'Copiar para Fundo da Bíblia',
      icon: BookOpen,
      iconClass: 'text-warning-foreground',
    },
    !isAudio,
  );
  appendItemAction(actions, props.onAddToLiturgy, {
    key: 'liturgy',
    label: 'Adicionar ao Roteiro',
    icon: Plus,
    iconClass: 'text-muted-foreground',
  });
  appendItemAction(actions, props.onPreviewItem, {
    key: 'preview',
    label: 'Visualizar Preview',
    icon: Eye,
    iconClass: 'text-muted-foreground',
  });
  appendItemAction(actions, props.onRevealFile, {
    key: 'reveal',
    label: 'Abrir Local do Arquivo no Explorador do SO',
    icon: ExternalLink,
    iconClass: 'text-muted-foreground',
  });
  appendItemAction(actions, props.onRenameItem, {
    key: 'rename',
    label: 'Renomear',
    icon: Pencil,
    iconClass: 'text-warning-foreground',
  });
  appendItemAction(actions, props.onDeleteItem, {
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
      {props.itemLabel && (
        <>
          <ContextMenuLabel>{props.itemLabel}</ContextMenuLabel>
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
              props.onClose();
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
