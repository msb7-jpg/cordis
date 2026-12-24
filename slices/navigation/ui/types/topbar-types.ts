/**
 * @module slices/navigation/ui/types/topbar-types
 * @description Tipos e agrupamentos de opções da barra superior do operador.
 */

import type { StageModalTab } from '@slices/stage/contracts/stage-contracts';

/** Status operacional e alertas exibidos na barra superior. */
export interface OperatorTopBarStatus {
  isConnected: boolean;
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

/** Ações de abertura de modais e ferramentas operacionais. */
export interface OperatorTopBarToolActions {
  onOpenBible?: () => void;
  onOpenTheme?: () => void;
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
