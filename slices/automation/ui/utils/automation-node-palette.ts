/**
 * @module slices/automation/ui/utils/automation-node-palette
 * @description Catálogo categorizado de nós do editor de automações e filtro por texto para o menu `+ Adicionar Nó`.
 */

import {
  Bell,
  Clock,
  GitBranch,
  GitMerge,
  Globe,
  Layers,
  Lightbulb,
  Video,
  Zap,
  type IconComponent,
} from '@ui/components/ui/icons';
import type { AutomationNode } from '../../contracts/automation-contracts';

/**
 * Entrada individual exibida na paleta de criação de nós.
 */
interface NodePaletteItem {
  kind: AutomationNode['kind'];
  label: string;
  description: string;
  keywords: readonly string[];
  Icon: IconComponent;
}

/**
 * Categoria exibida no menu suspenso `+ Adicionar Nó`.
 */
interface NodePaletteGroup {
  id: 'triggers' | 'logic' | 'actions';
  label: string;
  items: readonly NodePaletteItem[];
}

/**
 * Grupos canônicos de nós do grafo DAG (estilo n8n / Power Automate).
 */
const NODE_PALETTE_GROUPS: readonly NodePaletteGroup[] = [
  {
    id: 'triggers',
    label: 'Gatilhos',
    items: [
      {
        kind: 'TRIGGER',
        label: 'Gatilho',
        description: 'Inicia o fluxo em troca de slide, item ou webhook',
        keywords: ['inicio', 'trigger', 'webhook', 'slide', 'evento'],
        Icon: Zap,
      },
    ],
  },
  {
    id: 'logic',
    label: 'Lógica & Controle',
    items: [
      {
        kind: 'MERGE',
        label: 'Unir (OR)',
        description: 'Converge múltiplos gatilhos ou ramificações em uma única saída',
        keywords: ['or', 'ou', 'merge', 'unir', 'juntar', 'convergir', 'gatilhos'],
        Icon: GitMerge,
      },
      {
        kind: 'CONDITION',
        label: 'Condição',
        description: 'Filtra execução por texto, modo ou estado do telão',
        keywords: ['filtro', 'if', 'regra', 'regex', 'tag'],
        Icon: GitBranch,
      },
      {
        kind: 'SWITCH',
        label: 'Switch (Múltiplas Regras)',
        description: 'Direciona para cenas/ações diferentes (ex.: cores do fundo)',
        keywords: ['switch', 'router', 'caso', 'cor', 'fundo', 'multi'],
        Icon: GitBranch,
      },
      {
        kind: 'ACTION_DELAY',
        label: 'Aguardar',
        description: 'Pausa antes de executar o próximo nó',
        keywords: ['delay', 'espera', 'tempo', 'pausa', 'ms'],
        Icon: Clock,
      },
    ],
  },
  {
    id: 'actions',
    label: 'Ações',
    items: [
      {
        kind: 'ACTION_OBS',
        label: 'OBS Studio',
        description: 'Troca cenas, fontes, áudio ou transmissão',
        keywords: ['obs', 'cena', 'stream', 'audio', 'gravacao', 'video'],
        Icon: Video,
      },
      {
        kind: 'ACTION_LUMIKIT',
        label: 'Lumikit DMX',
        description: 'Aciona cenas (cor e ícone) ou blackout no Lumikit SHOW',
        keywords: ['lumikit', 'dmx', 'luz', 'iluminacao', 'cena', 'blackout', 'show'],
        Icon: Lightbulb,
      },
      {
        kind: 'ACTION_FSM',
        label: 'Ação no Telão',
        description: 'Navega slides, fundo ou controles de saída',
        keywords: ['telao', 'blackout', 'congelar', 'fundo', 'slide', 'fsm'],
        Icon: Layers,
      },
      {
        kind: 'ACTION_HTTP',
        label: 'Requisição HTTP',
        description: 'Chama APIs externas (mesas, DMX, webhooks)',
        keywords: ['http', 'rest', 'api', 'dmx', 'lumikit', 'webhook', 'post', 'get'],
        Icon: Globe,
      },
      {
        kind: 'NOTIFY_OPERATOR',
        label: 'Notificar',
        description: 'Exibe alerta rápido para o operador',
        keywords: ['toast', 'aviso', 'alerta', 'operador', 'mensagem'],
        Icon: Bell,
      },
    ],
  },
];

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function matchesPaletteItem(item: NodePaletteItem, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (normalizeSearchText(item.label).includes(normalizedQuery)) return true;
  if (normalizeSearchText(item.description).includes(normalizedQuery)) return true;
  return item.keywords.some(keyword => normalizeSearchText(keyword).includes(normalizedQuery));
}

/**
 * Filtra os grupos e itens da paleta de nós ignorando acentos e capitalização.
 *
 * @param searchQuery - Texto digitado no campo de busca do menu.
 * @returns Grupos não vazios contendo os nós compatíveis.
 */
export function filterNodePaletteGroups(searchQuery: string): NodePaletteGroup[] {
  const normalized = normalizeSearchText(searchQuery);
  if (!normalized) return [...NODE_PALETTE_GROUPS];

  return NODE_PALETTE_GROUPS.map(group => {
    const groupMatches = normalizeSearchText(group.label).includes(normalized);
    const items = groupMatches ? group.items : group.items.filter(item => matchesPaletteItem(item, normalized));
    return { ...group, items };
  }).filter(group => group.items.length > 0);
}
