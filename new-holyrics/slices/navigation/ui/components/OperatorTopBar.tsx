/**
 * @module slices/navigation/ui/components/OperatorTopBar
 * @description Barra superior do console do operador com identidade limpa, título editável do evento, busca global centralizada e controles críticos de saída.
 */

import { Search, WifiOff } from 'lucide-react';
import type { StageModalTab } from '@slices/stage/contracts/stage-contracts';
import { useTopBarMenus } from '../hooks/useTopBarMenus';
import { TopBarEventMenu } from './TopBarEventMenu';
import { TopBarToolsMenu } from './TopBarToolsMenu';

/**
 * Propriedades da barra superior do console do operador.
 */
interface OperatorTopBarProps {
  isConnected: boolean;
  hasActivePastorMessage?: boolean;
  hasRunningTimer?: boolean;
  hasActiveAlert?: boolean;
  eventTitle?: string;
  onChangeEventTitle?: (nextTitle: string) => void;
  onExportLiturgy?: () => void;
  onImportLiturgy?: (file: File) => void;
  onNewLiturgy?: () => void;
  onOpenSpotlight: () => void;
  onOpenKeymap?: () => void;
  onOpenAutomation?: () => void;
  onOpenStageControl?: (tab?: StageModalTab) => void;
  onOpenRemotePairing?: () => void;
  onOpenBibleDownloads?: () => void;
  onOpenPptxModal?: () => void;
  onOpenDiagnostics?: () => void;
}

/**
 * Renderiza o cabeçalho superior do operador com hierarquia Preparar, Operar e Monitorar.
 */
export function OperatorTopBar({
  isConnected,
  hasActivePastorMessage = false,
  hasRunningTimer = false,
  hasActiveAlert = false,
  eventTitle = 'Culto de Celebração',
  onChangeEventTitle,
  onExportLiturgy,
  onImportLiturgy,
  onNewLiturgy,
  onOpenSpotlight,
  onOpenKeymap,
  onOpenAutomation,
  onOpenStageControl,
  onOpenRemotePairing,
  onOpenBibleDownloads,
  onOpenPptxModal,
  onOpenDiagnostics,
}: OperatorTopBarProps) {
  const menus = useTopBarMenus(eventTitle, onChangeEventTitle);

  return (
    <header className="relative z-30 flex h-12 items-center justify-between border-b border-zinc-800/80 bg-zinc-950 px-4 select-none gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="flex items-center gap-2 text-zinc-100 font-semibold text-xs tracking-tight shrink-0"
          title="LumenLite — Console de Projeção"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-900 border border-zinc-800">
            <span className="h-2 w-2 rounded-full bg-zinc-100" />
          </span>
          <span className="hidden sm:inline text-zinc-300 font-medium">LumenLite</span>
        </div>

        <span className="text-zinc-700">/</span>

        <TopBarEventMenu
          eventTitle={eventTitle}
          isEditingTitle={menus.isEditingTitle}
          draftTitle={menus.draftTitle}
          isMenuOpen={menus.isEventMenuOpen}
          menuRef={menus.eventMenuRef}
          importInputRef={menus.importInputRef}
          onDraftTitleChange={menus.setDraftTitle}
          onStartEditingTitle={menus.startEditingTitle}
          onCancelEditingTitle={menus.cancelEditingTitle}
          onCommitTitle={menus.commitTitle}
          onToggleMenu={menus.toggleEventMenu}
          onCloseMenu={menus.closeEventMenu}
          onExportLiturgy={onExportLiturgy}
          onImportLiturgy={onImportLiturgy}
          onNewLiturgy={onNewLiturgy}
        />

        {!isConnected && (
          <div
            className="flex items-center gap-1.5 rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-300"
            title="Reconectando ao serviço de projeção em segundo plano"
          >
            <WifiOff className="h-3 w-3 animate-pulse" />
            <span>Reconectando...</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 justify-center max-w-md">
        <button
          type="button"
          onClick={onOpenSpotlight}
          title="Busca rápida de músicas, versículos e ações (Ctrl+K)"
          className="flex w-full items-center justify-between rounded-md bg-zinc-900 hover:bg-zinc-800/80 px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition border border-zinc-800"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.75} />
            <span className="truncate">Buscar hino, versículo ou mídia...</span>
          </span>
          <kbd className="ml-2 rounded text-[10px] tabular-nums font-mono bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 text-zinc-400 shrink-0">
            Ctrl+K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <TopBarToolsMenu
          isOpen={menus.isToolsMenuOpen}
          menuRef={menus.toolsMenuRef}
          hasActivePastorMessage={hasActivePastorMessage}
          hasRunningTimer={hasRunningTimer}
          hasActiveAlert={hasActiveAlert}
          onToggle={menus.toggleToolsMenu}
          onClose={menus.closeToolsMenu}
          onOpenKeymap={onOpenKeymap}
          onOpenAutomation={onOpenAutomation}
          onOpenStageControl={onOpenStageControl}
          onOpenRemotePairing={onOpenRemotePairing}
          onOpenBibleDownloads={onOpenBibleDownloads}
          onOpenPptxModal={onOpenPptxModal}
          onOpenDiagnostics={onOpenDiagnostics}
        />
      </div>
    </header>
  );
}
