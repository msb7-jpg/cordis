/**
 * @module slices/navigation/ui/types/topbar-types
 * @description Tipos e agrupamentos de opções da barra superior do operador.
 */

import type { ScreenState } from '@cordis/core';
import type { StageModalTab } from '@slices/stage/contracts/stage-contracts';

/** Status operacional e alertas exibidos na barra superior. */
export interface OperatorTopBarStatus {
  isConnected: boolean;
  monitorCount?: number;
  isOutputLive?: boolean;
  isBlackout?: boolean;
  projectedAt?: number | null;
  projectionMode?: ScreenState['mode'];
  hasActivePastorMessage?: boolean;
  hasRunningTimer?: boolean;
  hasActiveAlert?: boolean;
  isBibleActive?: boolean;
  availableUpdateVersion?: string | null;
}

/** Opções e ações de gerenciamento de evento e liturgia na barra superior. */
export interface OperatorTopBarEventOptions {
  eventTitle?: string;
  onChangeEventTitle?: (nextTitle: string) => void;
  onExportLiturgy?: () => void;
  onImportLiturgy?: (file: File) => void;
  onNewLiturgy?: () => void;
}

/** Ações operacionais e de apoio exibidas no grupo superior do menu Ferramentas. */
interface OperatorTopBarOperationActions {
  onOpenMonitorConfig?: () => void;
  onOpenBible?: () => void;
  onOpenTheme?: () => void;
  onOpenStageControl?: (tab?: StageModalTab) => void;
  onOpenPptxModal?: () => void;
  onOpenBibleDownloads?: () => void;
  onOpenRemotePairing?: () => void;
}

/** Ações de configuração, importação e diagnóstico exibidas no grupo Sistema. */
interface OperatorTopBarSystemActions {
  onOpenSettings?: () => void;
  onOpenKeymap?: () => void;
  onOpenAutomation?: () => void;
  onOpenCli?: () => void;
  onOpenHolyricsImport?: () => void;
  onOpenTrash?: () => void;
  onOpenDiagnostics?: () => void;
}

/** Ações de abertura de modais e ferramentas operacionais agrupadas por responsabilidade. */
export interface OperatorTopBarToolActions {
  onOpenSpotlight: () => void;
  onOpenUpdate?: () => void;
  operation: OperatorTopBarOperationActions;
  system: OperatorTopBarSystemActions;
}
