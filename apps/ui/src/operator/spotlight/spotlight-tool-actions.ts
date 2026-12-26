/**
 * @module ui/operator/spotlight/spotlight-tool-actions
 * @description Catálogo de ações do menu Ferramentas exposto na Command Palette (`SpotlightDialog`).
 */

import {
  Activity,
  Bell,
  BookOpen,
  Braces,
  FileArchive,
  Keyboard,
  Monitor,
  Palette,
  Presentation,
  QrCode,
  Terminal,
  Timer,
  Trash2,
  Tv,
  Workflow,
} from '@ui/components/ui/icons';
import type { SpotlightToolActions } from './operator-tool-actions';

/** Entrada pesquisável da Command Palette derivada de `Ferramentas`. */
export interface SpotlightToolEntry {
  key: string;
  label: string;
  shortcut?: string;
  icon: typeof Monitor;
  keywords: readonly string[];
  onSelect: () => void;
}

function createToolEntry(
  key: string,
  label: string,
  icon: typeof Monitor,
  keywords: readonly string[],
  onSelect?: () => void,
  shortcut?: string,
): SpotlightToolEntry | null {
  if (!onSelect) return null;
  return { key, label, icon, keywords, onSelect, shortcut };
}

function buildOperationToolEntries(operation: SpotlightToolActions['operation']): Array<SpotlightToolEntry | null> {
  const openStage = operation.onOpenStageControl;
  return [
    createToolEntry(
      'monitor',
      'Configurar Monitores & Projetor',
      Monitor,
      ['monitor', 'hdmi', 'telao', 'projetor'],
      operation.onOpenMonitorConfig,
    ),
    createToolEntry(
      'bible-open',
      'Bíblia Sagrada',
      BookOpen,
      ['biblia', 'versiculo', 'escritura', 'ctrl+b'],
      operation.onOpenBible,
      'Ctrl+B',
    ),
    createToolEntry(
      'theme',
      'Tema da Projeção',
      Palette,
      ['tema', 'fundo', 'fonte', 'wallpaper', 'cor'],
      operation.onOpenTheme,
    ),
    createToolEntry(
      'stage',
      'Palco & Recados',
      Tv,
      ['palco', 'stage', 'recado', 'pastor', 'pulpito'],
      openStage ? () => openStage('stage') : undefined,
    ),
    createToolEntry(
      'timer',
      'Cronômetros & Contagem',
      Timer,
      ['cronometro', 'timer', 'contagem', 'relogio'],
      openStage ? () => openStage('timer') : undefined,
    ),
    createToolEntry(
      'alerts',
      'Alertas na Tela',
      Bell,
      ['alerta', 'aviso', 'bercario', 'veiculo'],
      openStage ? () => openStage('alerts') : undefined,
    ),
    createToolEntry(
      'pptx',
      'Apresentações (PPTX / PDF)',
      Presentation,
      ['pptx', 'pdf', 'powerpoint', 'slides', 'arquivos'],
      operation.onOpenPptxModal,
    ),
    createToolEntry(
      'bible-downloads',
      'Traduções Bíblicas Offline',
      BookOpen,
      ['traducao', 'versoes', 'biblia', 'download', 'nvi', 'ara'],
      operation.onOpenBibleDownloads,
    ),
    createToolEntry(
      'remote',
      'Controle Remoto via QR Code',
      QrCode,
      ['remoto', 'celular', 'qr', 'mobile', 'preacher'],
      operation.onOpenRemotePairing,
    ),
  ];
}

function buildSystemToolEntries(system: SpotlightToolActions['system']): Array<SpotlightToolEntry | null> {
  return [
    createToolEntry(
      'settings',
      'Configurações (settings.json)',
      Braces,
      ['settings', 'configuracoes', 'config', 'json', 'preferencias', 'topbar', 'slots', 'editor'],
      system.onOpenSettings,
    ),
    createToolEntry(
      'keymap',
      'Atalhos de Teclado',
      Keyboard,
      ['atalho', 'teclado', 'shortcut', 'keymap'],
      system.onOpenKeymap,
    ),
    createToolEntry(
      'automation',
      'Automações & OBS Studio',
      Workflow,
      ['automacao', 'obs', 'fluxo', 'workflow'],
      system.onOpenAutomation,
    ),
    createToolEntry(
      'cli',
      'Linha de Comando (CLI)',
      Terminal,
      ['cli', 'terminal', 'comando', 'agente'],
      system.onOpenCli,
    ),
    createToolEntry(
      'holyrics-import',
      'Importar do Holyrics',
      FileArchive,
      ['holyrics', 'importar', 'backup', 'hbac', 'zip'],
      system.onOpenHolyricsImport,
    ),
    createToolEntry(
      'trash',
      'Abrir Lixeira',
      Trash2,
      ['lixeira', 'trash', 'restaurar', 'excluido'],
      system.onOpenTrash,
    ),
    createToolEntry(
      'diagnostics',
      'Diagnóstico / Sobre',
      Activity,
      ['diagnostico', 'sobre', 'versao', 'atualizacao', 'log'],
      system.onOpenDiagnostics,
    ),
  ];
}

/**
 * Constrói a lista completa de comandos do menu `Ferramentas` para busca no Spotlight.
 *
 * @param tools - Callbacks operacionais e de sistema disponíveis no console.
 * @returns Entradas habilitadas com rótulos, atalhos e palavras-chave.
 */
export function buildSpotlightToolEntries(tools?: SpotlightToolActions): SpotlightToolEntry[] {
  if (!tools) return [];
  const candidates = [...buildOperationToolEntries(tools.operation), ...buildSystemToolEntries(tools.system)];
  return candidates.filter((entry): entry is SpotlightToolEntry => entry !== null);
}

/**
 * Verifica se uma entrada de ferramenta corresponde ao termo pesquisado.
 *
 * @param entry - Entrada do catálogo de ferramentas.
 * @param normalizedQuery - Termo já em minúsculas e sem espaços extras.
 * @returns `true` quando a entrada deve aparecer na lista filtrada.
 */
export function matchesSpotlightTool(entry: SpotlightToolEntry, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (entry.label.toLowerCase().includes(normalizedQuery)) return true;
  return entry.keywords.some(keyword => keyword.includes(normalizedQuery));
}
