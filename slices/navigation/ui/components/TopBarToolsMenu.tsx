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
  const stageEntries: ToolsMenuEntry[] = actions.onOpenStageControl
    ? [
        {
          key: 'stage',
          icon: <Tv className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
          label: 'Palco & Recados',
          isActive: actions.hasActivePastorMessage,
          onSelect: () => actions.onOpenStageControl?.('stage'),
        },
        {
          key: 'timer',
          icon: <Timer className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
          label: 'Cronômetros & Contagem',
          isActive: actions.hasRunningTimer,
          onSelect: () => actions.onOpenStageControl?.('timer'),
        },
        {
          key: 'alerts',
          icon: <Bell className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
          label: 'Alertas Lower Third',
          isActive: actions.hasActiveAlert,
          onSelect: () => actions.onOpenStageControl?.('alerts'),
        },
      ]
    : [];

  return [
    ...stageEntries,
    {
      key: 'pptx',
      icon: <Presentation className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Apresentações (PPTX / PDF)',
      onSelect: actions.onOpenPptxModal,
    },
    {
      key: 'bible',
      icon: <BookOpen className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Traduções Bíblicas Offline',
      onSelect: actions.onOpenBibleDownloads,
    },
    {
      key: 'remote',
      icon: <QrCode className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Controle Remoto via QR Code',
      onSelect: actions.onOpenRemotePairing,
    },
  ];
}

function buildSystemEntries(actions: ToolsMenuActionProps): ToolsMenuEntry[] {
  return [
    {
      key: 'keymap',
      icon: <Keyboard className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Atalhos de Teclado',
      onSelect: actions.onOpenKeymap,
    },
    {
      key: 'automation',
      icon: <Workflow className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Automações & OBS Studio',
      onSelect: actions.onOpenAutomation,
    },
    {
      key: 'skills',
      icon: <Keyboard className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Skills & CLI',
      onSelect: actions.onOpenSkills,
    },
    {
      key: 'holyrics-import',
      icon: <FileArchive className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Importar do Holyrics',
      onSelect: actions.onOpenHolyricsImport,
    },
    {
      key: 'trash',
      icon: <Trash2 className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Lixeira',
      onSelect: actions.onOpenTrash,
    },
    {
      key: 'diagnostics',
      icon: <Activity className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />,
      label: 'Diagnóstico / Sobre',
      onSelect: actions.onOpenDiagnostics,
    },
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
