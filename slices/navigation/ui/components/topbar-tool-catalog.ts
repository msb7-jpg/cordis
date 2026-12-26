/**
 * @module slices/navigation/ui/components/topbar-tool-catalog
 * @description Catálogo tipado das ferramentas fixáveis nos slots editáveis da barra superior.
 */

import {
  Bell,
  BookOpen,
  Braces,
  FileArchive,
  Monitor,
  Palette,
  QrCode,
  Terminal,
  Timer,
  Trash2,
  Tv,
  Workflow,
} from '@ui/components/ui/icons';
import type { TopBarToolId } from '../../contracts/settings-contracts';
import type { OperatorTopBarStatus, OperatorTopBarToolActions } from '../types/topbar-types';

/** Definição estática de metadados para uma ferramenta fixável na barra superior. */
interface TopBarToolCatalogEntry {
  id: TopBarToolId;
  label: string;
  shortLabel: string;
  icon: typeof BookOpen;
  resolveAction: (tools: OperatorTopBarToolActions) => (() => void) | undefined;
  isActive?: (status: OperatorTopBarStatus) => boolean;
}

/** Catálogo canônico de ferramentas disponíveis para fixar nos slots da barra superior. */
export const TOPBAR_TOOL_CATALOG: readonly TopBarToolCatalogEntry[] = [
  {
    id: 'bible',
    label: 'Bíblia Sagrada (Ctrl+B)',
    shortLabel: 'Bíblia',
    icon: BookOpen,
    resolveAction: tools => tools.operation.onOpenBible,
    isActive: status => Boolean(status.isBibleActive),
  },
  {
    id: 'automations',
    label: 'Automações & OBS',
    shortLabel: 'Automações',
    icon: Workflow,
    resolveAction: tools => tools.system.onOpenAutomation,
  },
  {
    id: 'stage',
    label: 'Palco & Recados',
    shortLabel: 'Palco',
    icon: Tv,
    resolveAction: tools =>
      tools.operation.onOpenStageControl ? () => tools.operation.onOpenStageControl?.('stage') : undefined,
    isActive: status => Boolean(status.hasActivePastorMessage),
  },
  {
    id: 'timer',
    label: 'Cronômetros & Contagem',
    shortLabel: 'Timer',
    icon: Timer,
    resolveAction: tools =>
      tools.operation.onOpenStageControl ? () => tools.operation.onOpenStageControl?.('timer') : undefined,
    isActive: status => Boolean(status.hasRunningTimer),
  },
  {
    id: 'alerts',
    label: 'Alertas na Tela',
    shortLabel: 'Alertas',
    icon: Bell,
    resolveAction: tools =>
      tools.operation.onOpenStageControl ? () => tools.operation.onOpenStageControl?.('alerts') : undefined,
    isActive: status => Boolean(status.hasActiveAlert),
  },
  {
    id: 'theme',
    label: 'Tema da Projeção',
    shortLabel: 'Tema',
    icon: Palette,
    resolveAction: tools => tools.operation.onOpenTheme,
  },
  {
    id: 'monitors',
    label: 'Monitores',
    shortLabel: 'Monitores',
    icon: Monitor,
    resolveAction: tools => tools.operation.onOpenMonitorConfig,
  },
  {
    id: 'holyrics-import',
    label: 'Importar do Holyrics',
    shortLabel: 'Importar',
    icon: FileArchive,
    resolveAction: tools => tools.system.onOpenHolyricsImport,
  },
  {
    id: 'trash',
    label: 'Lixeira',
    shortLabel: 'Lixeira',
    icon: Trash2,
    resolveAction: tools => tools.system.onOpenTrash,
  },
  {
    id: 'remote',
    label: 'Controle Remoto',
    shortLabel: 'Remoto',
    icon: QrCode,
    resolveAction: tools => tools.operation.onOpenRemotePairing,
  },
  {
    id: 'cli',
    label: 'Linha de Comando (CLI)',
    shortLabel: 'CLI',
    icon: Terminal,
    resolveAction: tools => tools.system.onOpenCli,
  },
  {
    id: 'settings',
    label: 'Configurações (settings.json)',
    shortLabel: 'Config JSON',
    icon: Braces,
    resolveAction: tools => tools.system.onOpenSettings,
  },
];

/** Mapa rápido por `TopBarToolId`. */
export const TOPBAR_TOOL_MAP: Record<TopBarToolId, TopBarToolCatalogEntry> = Object.fromEntries(
  TOPBAR_TOOL_CATALOG.map(entry => [entry.id, entry]),
) as Record<TopBarToolId, TopBarToolCatalogEntry>;
