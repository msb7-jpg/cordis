/**
 * @module slices/navigation/ui/components/TopBarToolsMenu
 * @description Menu suspenso de ferramentas de apoio, palco, controle remoto e configurações do sistema.
 */

import type { ReactNode } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  Braces,
  ChevronDown,
  FileArchive,
  HelpCircle,
  Keyboard,
  Palette,
  Presentation,
  QrCode,
  SlidersHorizontal,
  Terminal,
  Timer,
  Trash2,
  Tv,
  Workflow,
} from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { PopoverMenuPresence } from '@ui/components/ui/popover-menu';
import { tourStore } from '@ui/core/tour/tour-store';
import { useTopBarToolsMenu } from '../hooks/useTopBarMenus';
import type { OperatorTopBarStatus, OperatorTopBarToolActions } from '../types/topbar-types';

/**
 * Propriedades do menu gaveta de ferramentas secundárias do operador.
 */
interface TopBarToolsMenuProps {
  status: Pick<OperatorTopBarStatus, 'isBibleActive' | 'availableUpdateVersion'>;
  actions: OperatorTopBarToolActions;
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
      {entries.map(entry => {
        const handleSelect = entry.onSelect;
        if (!handleSelect) return null;
        return (
          <ContextMenuItem key={entry.key} icon={entry.icon} onClick={() => onSelectAction(handleSelect)}>
            <span className="flex items-center justify-between gap-2">
              <span>{entry.label}</span>
              {entry.isActive && <LiveIndicator variant="dot" />}
            </span>
          </ContextMenuItem>
        );
      })}
    </>
  );
}

function buildOperationEntries(
  actions: OperatorTopBarToolActions['operation'],
  status: Pick<OperatorTopBarStatus, 'isBibleActive' | 'availableUpdateVersion'>,
): ToolsMenuEntry[] {
  const iconClass = 'h-3.5 w-3.5 text-muted-foreground';
  const createEntry = (
    key: string,
    icon: ReactNode,
    label: string,
    onSelect?: () => void,
    isActive?: boolean,
  ): ToolsMenuEntry => ({ key, icon, label, isActive, onSelect });
  const stageEntries: ToolsMenuEntry[] = actions.onOpenStageControl
    ? [
        createEntry('stage', <Tv className={iconClass} strokeWidth={1.75} />, 'Palco & Recados', () =>
          actions.onOpenStageControl?.('stage'),
        ),
        createEntry('timer', <Timer className={iconClass} strokeWidth={1.75} />, 'Cronômetros & Contagem', () =>
          actions.onOpenStageControl?.('timer'),
        ),
        createEntry('alerts', <Bell className={iconClass} strokeWidth={1.75} />, 'Alertas na Tela', () =>
          actions.onOpenStageControl?.('alerts'),
        ),
      ]
    : [];
  return [
    createEntry(
      'bible-open',
      <BookOpen className={iconClass} strokeWidth={1.75} />,
      'Bíblia Sagrada (Ctrl+B)',
      actions.onOpenBible,
      status.isBibleActive,
    ),
    createEntry('theme', <Palette className={iconClass} strokeWidth={1.75} />, 'Tema da Projeção', actions.onOpenTheme),
    ...stageEntries,
    createEntry(
      'pptx',
      <Presentation className={iconClass} strokeWidth={1.75} />,
      'Apresentações (PPTX / PDF)',
      actions.onOpenPptxModal,
    ),
    createEntry(
      'bible',
      <BookOpen className={iconClass} strokeWidth={1.75} />,
      'Traduções Bíblicas Offline',
      actions.onOpenBibleDownloads,
    ),
    createEntry(
      'remote',
      <QrCode className={iconClass} strokeWidth={1.75} />,
      'Controle Remoto via QR Code',
      actions.onOpenRemotePairing,
    ),
  ];
}

function buildSystemEntries(actions: OperatorTopBarToolActions['system']): ToolsMenuEntry[] {
  const iconClass = 'h-3.5 w-3.5 text-muted-foreground';
  const createEntry = (key: string, icon: ReactNode, label: string, onSelect?: () => void): ToolsMenuEntry => ({
    key,
    icon,
    label,
    onSelect,
  });
  return [
    createEntry(
      'settings',
      <Braces className={iconClass} strokeWidth={1.75} />,
      'Configurações (JSON)',
      actions.onOpenSettings,
    ),
    createEntry(
      'keymap',
      <Keyboard className={iconClass} strokeWidth={1.75} />,
      'Atalhos de Teclado',
      actions.onOpenKeymap,
    ),
    createEntry(
      'automation',
      <Workflow className={iconClass} strokeWidth={1.75} />,
      'Automações & OBS Studio',
      actions.onOpenAutomation,
    ),
    createEntry('cli', <Terminal className={iconClass} />, 'Linha de Comando (CLI)', actions.onOpenCli),
    createEntry(
      'holyrics-import',
      <FileArchive className={iconClass} strokeWidth={1.75} />,
      'Importar do Holyrics',
      actions.onOpenHolyricsImport,
    ),
    createEntry('trash', <Trash2 className={iconClass} strokeWidth={1.75} />, 'Lixeira', actions.onOpenTrash),
    createEntry(
      'diagnostics',
      <Activity className={iconClass} strokeWidth={1.75} />,
      'Diagnóstico / Sobre',
      actions.onOpenDiagnostics,
    ),
    createEntry('tour', <HelpCircle className={iconClass} strokeWidth={1.75} />, 'Guia da Interface', () =>
      tourStore.start(),
    ),
  ];
}

/**
 * Renderiza o botão e o menu gaveta de ferramentas operacionais e configurações.
 */
export function TopBarToolsMenu({ status, actions }: TopBarToolsMenuProps) {
  const { isOpen, menuRef, toggleMenu, closeMenu } = useTopBarToolsMenu();

  const triggerAndClose = (action: () => void) => {
    closeMenu();
    action();
  };

  return (
    <div data-tour="tools-menu" className="relative" ref={menuRef}>
      <Button
        variant="ghost"
        onClick={toggleMenu}
        title="Abrir ferramentas de apoio, palco, controle remoto e configurações"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
        <span>Ferramentas</span>
        <ChevronDown className="h-3 w-3 text-muted-foreground" />
      </Button>

      <PopoverMenuPresence isOpen={isOpen} align="right" width="lg">
        <ContextMenuLabel>Operação & Apoio</ContextMenuLabel>
        <ToolsMenuList entries={buildOperationEntries(actions.operation, status)} onSelectAction={triggerAndClose} />
        <ContextMenuSeparator />
        <ContextMenuLabel>Configurações & Sistema</ContextMenuLabel>
        <ToolsMenuList entries={buildSystemEntries(actions.system)} onSelectAction={triggerAndClose} />
      </PopoverMenuPresence>
    </div>
  );
}
