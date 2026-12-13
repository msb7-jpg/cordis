/**
 * @module slices/media/ui/components/MediaContextItemSection
 * @description Seção de ações individuais de item no menu de contexto de mídia e arquivos.
 */

import { Trash2, Presentation, Image as ImageIcon, Headphones, Eye, Pencil, ExternalLink, Plus } from 'lucide-react';

/** Propriedades da seção de item individual do menu de contexto. */
interface MediaContextItemSectionProps {
  itemLabel?: string;
  isAudioItem?: boolean;
  primaryActionLabel?: string;
  onClose: () => void;
  onProjectFullscreen?: () => void;
  onPrimaryAction?: () => void;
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
  buttonClass: string;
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
    {
      key: 'fullscreen',
      label: 'Projetar em Tela Cheia',
      icon: Presentation,
      iconClass: 'text-emerald-400',
      buttonClass: 'text-zinc-200 hover:bg-zinc-800',
    },
    !isAudio,
  );
  appendItemAction(actions, props.onPrimaryAction, {
    key: 'primary',
    label: primaryLabel,
    icon: isAudio ? Headphones : ImageIcon,
    iconClass: isAudio ? 'text-sky-400' : 'text-zinc-400',
    buttonClass: 'text-zinc-200 hover:bg-zinc-900',
  });
  appendItemAction(actions, props.onAddToLiturgy, {
    key: 'liturgy',
    label: 'Adicionar ao Roteiro',
    icon: Plus,
    iconClass: 'text-zinc-400',
    buttonClass: 'text-zinc-200 hover:bg-zinc-900',
  });
  appendItemAction(actions, props.onPreviewItem, {
    key: 'preview',
    label: 'Visualizar Preview',
    icon: Eye,
    iconClass: 'text-zinc-400',
    buttonClass: 'text-zinc-200 hover:bg-zinc-900',
  });
  appendItemAction(actions, props.onRevealFile, {
    key: 'reveal',
    label: 'Abrir Local do Arquivo no Explorador do SO',
    icon: ExternalLink,
    iconClass: 'text-zinc-400',
    buttonClass: 'text-zinc-200 hover:bg-zinc-900',
  });
  appendItemAction(actions, props.onRenameItem, {
    key: 'rename',
    label: 'Renomear',
    icon: Pencil,
    iconClass: 'text-amber-400',
    buttonClass: 'text-zinc-200 hover:bg-zinc-900',
  });
  appendItemAction(actions, props.onDeleteItem, {
    key: 'delete',
    label: 'Excluir',
    icon: Trash2,
    iconClass: 'text-rose-400',
    buttonClass: 'text-rose-300 hover:bg-rose-500/10',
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
        <div className="px-3 py-1 text-[10px] font-medium text-zinc-400 truncate border-b border-zinc-800/80">
          {props.itemLabel}
        </div>
      )}
      {actions.map(action => {
        const Icon = action.icon;
        return (
          <button
            key={action.key}
            type="button"
            onClick={() => {
              props.onClose();
              action.onClick();
            }}
            className={`flex w-full items-center gap-2 px-3 py-1.5 text-left ${action.buttonClass}`}
          >
            <Icon className={`h-3.5 w-3.5 ${action.iconClass}`} strokeWidth={1.75} />
            <span>{action.label}</span>
          </button>
        );
      })}
    </>
  );
}
