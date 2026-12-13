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
} from 'lucide-react';
import { Button } from '@ui/components/ui/button';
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
  onOpenStageControl?: (tab?: StageModalTab) => void;
  onOpenRemotePairing?: () => void;
  onOpenBibleDownloads?: () => void;
  onOpenPptxModal?: () => void;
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
          <button
            key={entry.key}
            type="button"
            onClick={() => onSelectAction(entry.onSelect!)}
            className="flex w-full items-center justify-between gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-zinc-800 transition"
          >
            <span className="flex items-center gap-2.5">
              {entry.icon}
              <span>{entry.label}</span>
            </span>
            {entry.isActive && <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />}
          </button>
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
          icon: <Tv className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
          label: 'Palco & Recados',
          isActive: actions.hasActivePastorMessage,
          onSelect: () => actions.onOpenStageControl?.('stage'),
        },
        {
          key: 'timer',
          icon: <Timer className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
          label: 'Cronômetros & Contagem',
          isActive: actions.hasRunningTimer,
          onSelect: () => actions.onOpenStageControl?.('timer'),
        },
        {
          key: 'alerts',
          icon: <Bell className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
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
      icon: <Presentation className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
      label: 'Apresentações (PPTX / PDF)',
      onSelect: actions.onOpenPptxModal,
    },
    {
      key: 'bible',
      icon: <BookOpen className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
      label: 'Traduções Bíblicas Offline',
      onSelect: actions.onOpenBibleDownloads,
    },
    {
      key: 'remote',
      icon: <QrCode className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
      label: 'Controle Remoto via QR Code',
      onSelect: actions.onOpenRemotePairing,
    },
  ];
}

function buildSystemEntries(actions: ToolsMenuActionProps): ToolsMenuEntry[] {
  return [
    {
      key: 'keymap',
      icon: <Keyboard className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
      label: 'Atalhos de Teclado',
      onSelect: actions.onOpenKeymap,
    },
    {
      key: 'automation',
      icon: <Workflow className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
      label: 'Automações & OBS Studio',
      onSelect: actions.onOpenAutomation,
    },
    {
      key: 'diagnostics',
      icon: <Activity className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />,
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
        variant="secondary"
        onClick={onToggle}
        title="Abrir ferramentas de apoio, palco, controle remoto e configurações"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
        <span>Ferramentas</span>
        <ChevronDown className="h-3 w-3 text-zinc-400" />
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-60 rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 shadow-xl z-50 text-xs text-zinc-200">
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Operação & Apoio
          </div>
          <ToolsMenuList entries={buildOperationEntries(actions)} onSelectAction={triggerAndClose} />
          <div className="my-1 border-t border-zinc-800" />
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Configurações & Sistema
          </div>
          <ToolsMenuList entries={buildSystemEntries(actions)} onSelectAction={triggerAndClose} />
        </div>
      )}
    </div>
  );
}
