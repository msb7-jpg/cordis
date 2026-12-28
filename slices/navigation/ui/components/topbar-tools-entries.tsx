/**
 * @module slices/navigation/ui/components/topbar-tools-entries
 * @description Definição das entradas de Operação & Apoio e Configurações & Sistema do menu Ferramentas.
 */

import type { ReactNode } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  Braces,
  FileArchive,
  HelpCircle,
  Keyboard,
  Paintbrush,
  Presentation,
  QrCode,
  Terminal,
  Timer,
  Trash2,
  Tv,
  Workflow,
} from '@ui/components/ui/icons';
import { ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { Surface } from '@ui/components/ui/surface';
import { tourStore } from '@ui/core/tour/tour-store';
import type { OperatorTopBarStatus, OperatorTopBarToolActions } from '../types/topbar-types';

interface ToolsMenuEntry {
  key: string;
  icon: ReactNode;
  label: string;
  isActive?: boolean;
  onSelect?: () => void;
}

const iconClass = 'h-3.5 w-3.5 text-muted-foreground';

function createEntry(
  key: string,
  icon: ReactNode,
  label: string,
  onSelect?: () => void,
  isActive?: boolean,
): ToolsMenuEntry {
  return { key, icon, label, isActive, onSelect };
}

/**
 * Monta as entradas da seção Operação & Apoio.
 *
 * @param actions - Ações de operação encaminhadas ao menu.
 * @param status - Estado resumido da barra superior.
 * @returns Lista de itens do menu de operação.
 */
function buildOperationEntries(
  actions: OperatorTopBarToolActions['operation'],
  status: Pick<OperatorTopBarStatus, 'isBibleActive' | 'availableUpdateVersion'>,
): ToolsMenuEntry[] {
  const stageEntries: ToolsMenuEntry[] = actions.onOpenStageControl
    ? [
        createEntry('stage', <Tv className={iconClass} />, 'Palco & Recados', () =>
          actions.onOpenStageControl?.('stage'),
        ),
        createEntry('timer', <Timer className={iconClass} />, 'Cronômetros & Contagem', () =>
          actions.onOpenStageControl?.('timer'),
        ),
        createEntry('alerts', <Bell className={iconClass} />, 'Alertas na Tela', () =>
          actions.onOpenStageControl?.('alerts'),
        ),
      ]
    : [];
  return [
    createEntry(
      'bible-open',
      <BookOpen className={iconClass} />,
      'Bíblia Sagrada (Ctrl+B)',
      actions.onOpenBible,
      status.isBibleActive,
    ),
    createEntry('theme', <Paintbrush className={iconClass} />, 'Tema da Projeção', actions.onOpenTheme),
    ...stageEntries,
    createEntry('pptx', <Presentation className={iconClass} />, 'Apresentações (PPTX / PDF)', actions.onOpenPptxModal),
    createEntry(
      'bible',
      <BookOpen className={iconClass} />,
      'Traduções Bíblicas Offline',
      actions.onOpenBibleDownloads,
    ),
    createEntry('remote', <QrCode className={iconClass} />, 'Controle Remoto via QR Code', actions.onOpenRemotePairing),
  ];
}

/**
 * Monta as entradas da seção Configurações & Sistema.
 *
 * @param actions - Ações de sistema encaminhadas ao menu.
 * @returns Lista de itens do menu de sistema.
 */
function buildSystemEntries(actions: OperatorTopBarToolActions['system']): ToolsMenuEntry[] {
  return [
    createEntry('settings', <Braces className={iconClass} />, 'Configurações (JSON)', actions.onOpenSettings),
    createEntry('keymap', <Keyboard className={iconClass} />, 'Atalhos de Teclado', actions.onOpenKeymap),
    createEntry('automation', <Workflow className={iconClass} />, 'Automações & OBS Studio', actions.onOpenAutomation),
    createEntry('cli', <Terminal className={iconClass} />, 'Linha de Comando (CLI)', actions.onOpenCli),
    createEntry(
      'holyrics-import',
      <FileArchive className={iconClass} />,
      'Importar do Holyrics',
      actions.onOpenHolyricsImport,
    ),
    createEntry('trash', <Trash2 className={iconClass} />, 'Lixeira', actions.onOpenTrash),
    createEntry('diagnostics', <Activity className={iconClass} />, 'Diagnóstico / Sobre', actions.onOpenDiagnostics),
    createEntry('tour', <HelpCircle className={iconClass} />, 'Guia da Interface', tourStore.confirmAndStart),
  ];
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

/**
 * Propriedades das seções do menu Ferramentas com destaque contextual no tour.
 */
interface TopBarToolsMenuSectionsProps {
  status: Pick<OperatorTopBarStatus, 'isBibleActive' | 'availableUpdateVersion'>;
  actions: OperatorTopBarToolActions;
  isOperationHighlighted: boolean;
  isSystemHighlighted: boolean;
  onSelectAction: (action: () => void) => void;
}

/**
 * Renderiza as duas seções do menu Ferramentas com destaque opcional durante o guia.
 */
export function TopBarToolsMenuSections({
  status,
  actions,
  isOperationHighlighted,
  isSystemHighlighted,
  onSelectAction,
}: TopBarToolsMenuSectionsProps) {
  return (
    <>
      <Surface
        tone={isOperationHighlighted ? 'positive' : 'transparent'}
        border={isOperationHighlighted ? 'positive' : 'none'}
        radius="md"
      >
        <ContextMenuLabel>Operação & Apoio</ContextMenuLabel>
        <ToolsMenuList entries={buildOperationEntries(actions.operation, status)} onSelectAction={onSelectAction} />
      </Surface>
      <ContextMenuSeparator />
      <Surface
        tone={isSystemHighlighted ? 'positive' : 'transparent'}
        border={isSystemHighlighted ? 'positive' : 'none'}
        radius="md"
      >
        <ContextMenuLabel>Configurações & Sistema</ContextMenuLabel>
        <ToolsMenuList entries={buildSystemEntries(actions.system)} onSelectAction={onSelectAction} />
      </Surface>
    </>
  );
}
