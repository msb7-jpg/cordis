/**
 * @module slices/navigation/ui/components/TopBarToolsMenu
 * @description Menu suspenso de ferramentas de apoio, palco, controle remoto e configurações do sistema.
 */

import type { ReactNode, RefObject } from 'react';
import {
  Keyboard,
  Workflow,
  Timer,
  Tv,
  Bell,
  QrCode,
  BookOpen,
  Presentation,
  SlidersHorizontal,
  Activity,
  ChevronDown,
  Trash2,
  FileArchive,
  Palette,
} from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { PopoverMenu } from '@ui/components/ui/popover-menu';
import type { StageModalTab } from '@slices/stage/contracts/stage-contracts';

/**
 * Propriedades do menu gaveta de ferramentas secundárias do operador.
 */
interface TopBarToolsMenuProps {
  isOpen: boolean;
  menuRef: RefObject<HTMLDivElement | null>;
  hasActivePastorMessage: boolean;
  hasRunningTimer: boolean;
  hasActiveAlert: boolean;
  onToggle: () => void;
  onClose: () => void;
  onOpenKeymap?: () => void;
  onOpenAutomation?: () => void;
  onOpenSkills?: () => void;
  onOpenStageControl?: (tab?: StageModalTab) => void;
  onOpenRemotePairing?: () => void;
  onOpenBible?: () => void;
  onOpenTheme?: () => void;
  onOpenBibleDownloads?: () => void;
  onOpenPptxModal?: () => void;
  onOpenHolyricsImport?: () => void;
  onOpenTrash?: () => void;
  onOpenDiagnostics?: () => void;
}

interface ToolsMenuEntry {
  key: string;
  icon: ReactNode;
  label: string;
  isActive?: boolean;
  onSelect?: () => void;
}

function ToolsMenuList({
  entries,
  onSelectAction,
}: {
  entries: ToolsMenuEntry[];
  onSelectAction: (action: () => void) => void;
}) {
  return (
    <>
      {entries.map(entry =>
        entry.onSelect ? (
          <ContextMenuItem key={entry.key} icon={entry.icon} onClick={() => onSelectAction(entry.onSelect!)}>
            <span className="flex items-center justify-between gap-2">
              <span>{entry.label}</span>
              {entry.isActive && <LiveIndicator variant="dot" />}
            </span>
          </ContextMenuItem>
        ) : null,
      )}
    </>
  );
}

type ToolsMenuActionProps = Omit<TopBarToolsMenuProps, 'isOpen' | 'menuRef' | 'onToggle' | 'onClose'>;

function buildOperationEntries(actions: ToolsMenuActionProps): ToolsMenuEntry[] {
  const iconCls = 'h-3.5 w-3.5 text-muted-foreground';
  const entry = (
    key: string,
    icon: ReactNode,
    label: string,
    onSelect?: () => void,
    isActive?: boolean,
  ): ToolsMenuEntry => ({ key, icon, label, isActive, onSelect });
  const stage: ToolsMenuEntry[] = actions.onOpenStageControl
    ? [
        entry(
          'stage',
          <Tv className={iconCls} strokeWidth={1.75} />,
          'Palco & Recados',
          () => actions.onOpenStageControl?.('stage'),
          actions.hasActivePastorMessage,
        ),
        entry(
          'timer',
          <Timer className={iconCls} strokeWidth={1.75} />,
          'Cronômetros & Contagem',
          () => actions.onOpenStageControl?.('timer'),
          actions.hasRunningTimer,
        ),
        entry(
          'alerts',
          <Bell className={iconCls} strokeWidth={1.75} />,
          'Alertas Lower Third',
          () => actions.onOpenStageControl?.('alerts'),
          actions.hasActiveAlert,
        ),
      ]
    : [];
  return [
    entry(
      'bible-open',
      <BookOpen className={iconCls} strokeWidth={1.75} />,
      'Bíblia Sagrada (F7)',
      actions.onOpenBible,
    ),
    entry('theme', <Palette className={iconCls} strokeWidth={1.75} />, 'Tema da Projeção', actions.onOpenTheme),
    ...stage,
    entry(
      'pptx',
      <Presentation className={iconCls} strokeWidth={1.75} />,
      'Apresentações (PPTX / PDF)',
      actions.onOpenPptxModal,
    ),
    entry(
      'bible',
      <BookOpen className={iconCls} strokeWidth={1.75} />,
      'Traduções Bíblicas Offline',
      actions.onOpenBibleDownloads,
    ),
    entry(
      'remote',
      <QrCode className={iconCls} strokeWidth={1.75} />,
      'Controle Remoto via QR Code',
      actions.onOpenRemotePairing,
    ),
  ];
}

function buildSystemEntries(actions: ToolsMenuActionProps): ToolsMenuEntry[] {
  const iconCls = 'h-3.5 w-3.5 text-muted-foreground';
  const mkEntry = (key: string, icon: ReactNode, label: string, onSelect?: () => void): ToolsMenuEntry => ({
    key,
    icon,
    label,
    onSelect,
  });
  return [
    mkEntry('keymap', <Keyboard className={iconCls} strokeWidth={1.75} />, 'Atalhos de Teclado', actions.onOpenKeymap),
    mkEntry(
      'automation',
      <Workflow className={iconCls} strokeWidth={1.75} />,
      'Automações & OBS Studio',
      actions.onOpenAutomation,
    ),
    mkEntry('skills', <Keyboard className={iconCls} strokeWidth={1.75} />, 'Skills & CLI', actions.onOpenSkills),
    mkEntry(
      'holyrics-import',
      <FileArchive className={iconCls} strokeWidth={1.75} />,
      'Importar do Holyrics',
      actions.onOpenHolyricsImport,
    ),
    mkEntry('trash', <Trash2 className={iconCls} strokeWidth={1.75} />, 'Lixeira', actions.onOpenTrash),
    mkEntry(
      'diagnostics',
      <Activity className={iconCls} strokeWidth={1.75} />,
      'Diagnóstico / Sobre',
      actions.onOpenDiagnostics,
    ),
  ];
}

/**
 * Renderiza o botão e o menu gaveta de ferramentas operacionais e configurações.
 */
export function TopBarToolsMenu({ isOpen, menuRef, onToggle, onClose, ...actions }: TopBarToolsMenuProps) {
  const triggerAndClose = (action: () => void) => {
    onClose();
    action();
  };

  return (
    <div className="relative" ref={menuRef}>
      <Button
        variant="ghost"
        onClick={onToggle}
        title="Abrir ferramentas de apoio, palco, controle remoto e configurações"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
        <span>Ferramentas</span>
        <ChevronDown className="h-3 w-3 text-muted-foreground" />
      </Button>

      {isOpen && (
        <PopoverMenu align="right" width="lg">
          <ContextMenuLabel>Operação & Apoio</ContextMenuLabel>
          <ToolsMenuList entries={buildOperationEntries(actions)} onSelectAction={triggerAndClose} />
          <ContextMenuSeparator />
          <ContextMenuLabel>Configurações & Sistema</ContextMenuLabel>
          <ToolsMenuList entries={buildSystemEntries(actions)} onSelectAction={triggerAndClose} />
        </PopoverMenu>
      )}
    </div>
  );
}
