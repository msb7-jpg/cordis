/**
 * @module slices/navigation/ui/components/OperatorTopBar
 * @description Barra superior do console do operador com identidade limpa, título editável do evento, busca global centralizada e controles críticos de saída.
 */

import { BookOpen, Download, Search, WifiOff } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Kbd } from '@ui/components/ui/kbd';
import { Surface } from '@ui/components/ui/surface';
import type { StageModalTab } from '@slices/stage/contracts/stage-contracts';
import { useTopBarMenus } from '../hooks/useTopBarMenus';
import { TopBarEventMenu } from './TopBarEventMenu';
import { TopBarStageStatusButtons } from './TopBarStageStatusButtons';
import { TopBarToolsMenu } from './TopBarToolsMenu';
import { WindowControls } from './WindowControls';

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
  isBibleActive?: boolean;
  availableUpdateVersion?: string | null;
  onOpenBible?: () => void;
  onOpenUpdate?: () => void;
  onOpenSpotlight: () => void;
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

function TopBarUpdateButton({
  availableUpdateVersion,
  onOpenUpdate,
}: {
  availableUpdateVersion: string | null;
  onOpenUpdate?: () => void;
}) {
  if (!availableUpdateVersion || !onOpenUpdate) return null;
  return (
    <Button
      variant="positive"
      size="default"
      onClick={onOpenUpdate}
      title={`Nova versão v${availableUpdateVersion} disponível`}
    >
      <Download className="h-3.5 w-3.5" />
      <span>Atualização v{availableUpdateVersion}</span>
    </Button>
  );
}

function TopBarSearchCenter({
  isBibleActive,
  onOpenBible,
  onOpenSpotlight,
}: {
  isBibleActive: boolean;
  onOpenBible?: () => void;
  onOpenSpotlight: () => void;
}) {
  return (
    <div className="flex max-w-lg flex-1 items-center justify-center gap-2">
      <Button
        variant="secondary"
        size="default"
        onClick={onOpenSpotlight}
        title="Busca rápida de músicas, versículos e ações (Ctrl+K)"
        className="min-w-0 flex-1 justify-between"
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate text-muted-foreground">Buscar louvor, versículo ou mídia...</span>
        </span>
        <Kbd variant="recessed" size="xs" className="ml-2">
          Ctrl+K
        </Kbd>
      </Button>

      {onOpenBible && (
        <Button
          variant={isBibleActive ? 'default' : 'ghost'}
          size="default"
          data-testid="topbar-bible-button"
          onClick={onOpenBible}
          title="Abrir Bíblia Sagrada no Workspace (F7)"
          className="shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" />
          <span>Bíblia</span>
          <Kbd variant="recessed" size="xs" className="hidden sm:inline-flex">
            F7
          </Kbd>
        </Button>
      )}
    </div>
  );
}

function TopBarConnectionBadge({ isConnected }: { isConnected: boolean }) {
  if (isConnected) return null;
  return (
    <Badge variant="warning" size="sm" title="Reconectando ao serviço de projeção em segundo plano">
      <WifiOff className="h-3 w-3 animate-pulse" />
      <span>Reconectando...</span>
    </Badge>
  );
}

/**
 * Renderiza o cabeçalho superior do operador com hierarquia Preparar, Operar e Monitorar.
 */
export function OperatorTopBar(props: OperatorTopBarProps) {
  const { isConnected, eventTitle = 'Culto de Celebração', onChangeEventTitle } = props;
  const menus = useTopBarMenus(eventTitle, onChangeEventTitle);

  return (
    <Surface
      as="header"
      tone="canvas"
      border="bottom"
      padding="px-md"
      gap="lg"
      data-tauri-drag-region
      className="relative z-30 grid h-12 grid-cols-[1fr_auto_1fr] items-center select-none"
    >
      <div data-tauri-drag-region className="flex min-w-0 items-center gap-3">
        <div
          data-tauri-drag-region
          className="flex shrink-0 items-center gap-2 text-xs font-semibold tracking-tight text-foreground"
          title="Cordis — Console de Projeção"
        >
          <img src="/favicon.svg?v=2" alt="" className="pointer-events-none h-6 w-6 shrink-0 rounded-md" />
          <span className="pointer-events-none hidden font-medium text-foreground-soft sm:inline">Cordis</span>
        </div>

        <span data-tauri-drag-region className="text-hover">
          /
        </span>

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
          onExportLiturgy={props.onExportLiturgy}
          onImportLiturgy={props.onImportLiturgy}
          onNewLiturgy={props.onNewLiturgy}
        />

        <TopBarConnectionBadge isConnected={isConnected} />
      </div>

      <TopBarSearchCenter
        isBibleActive={Boolean(props.isBibleActive)}
        onOpenBible={props.onOpenBible}
        onOpenSpotlight={props.onOpenSpotlight}
      />

      <div data-tauri-drag-region className="flex shrink-0 items-center justify-end gap-2">
        <TopBarUpdateButton
          availableUpdateVersion={props.availableUpdateVersion ?? null}
          onOpenUpdate={props.onOpenUpdate}
        />
        <TopBarStageStatusButtons
          hasRunningTimer={Boolean(props.hasRunningTimer)}
          hasActivePastorMessage={Boolean(props.hasActivePastorMessage)}
          hasActiveAlert={Boolean(props.hasActiveAlert)}
          onOpenStageControl={props.onOpenStageControl}
        />
        <TopBarToolsMenu
          isOpen={menus.isToolsMenuOpen}
          menuRef={menus.toolsMenuRef}
          hasActivePastorMessage={Boolean(props.hasActivePastorMessage)}
          hasRunningTimer={Boolean(props.hasRunningTimer)}
          hasActiveAlert={Boolean(props.hasActiveAlert)}
          onToggle={menus.toggleToolsMenu}
          onClose={menus.closeToolsMenu}
          onOpenKeymap={props.onOpenKeymap}
          onOpenAutomation={props.onOpenAutomation}
          onOpenSkills={props.onOpenSkills}
          onOpenStageControl={props.onOpenStageControl}
          onOpenRemotePairing={props.onOpenRemotePairing}
          onOpenBibleDownloads={props.onOpenBibleDownloads}
          onOpenPptxModal={props.onOpenPptxModal}
          onOpenHolyricsImport={props.onOpenHolyricsImport}
          onOpenTrash={props.onOpenTrash}
          onOpenDiagnostics={props.onOpenDiagnostics}
        />
        <WindowControls />
      </div>
    </Surface>
  );
}
