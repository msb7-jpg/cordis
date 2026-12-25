/**
 * @module slices/automation/ui/hooks/automation-error-formatter
 * @description Traduz erros de validação (incluindo arrays JSON Zod e daemon desatualizado) para mensagens claras em português.
 */

import type { Node } from '@xyflow/react';
import type { AutomationNode } from '../../contracts/automation-contracts';

const NODES_SECTION = 'nodes' as const;
const KIND_FIELD = 'kind' as const;

const FIELD_LABELS: Readonly<Record<string, string>> = {
  kind: 'tipo de nó',
  label: 'nome do nó',
  title: 'título',
  description: 'mensagem',
  url: 'URL',
  durationMs: 'duração',
  timeoutMs: 'tempo limite',
  variant: 'tipo de notificação',
};

interface RawZodIssue {
  path?: Array<string | number>;
  message?: string;
}

function resolveIssueSubject(path: Array<string | number>, nodes?: Node[]): string {
  const [section, index, field] = path;
  if (section === NODES_SECTION && typeof index === 'number') {
    const targetNode = nodes?.[index]?.data as unknown as AutomationNode | undefined;
    const nodeName = targetNode?.label ? `"${targetNode.label}"` : `#${index + 1}`;
    const fieldName = typeof field === 'string' ? (FIELD_LABELS[field] ?? field) : null;
    return fieldName ? `no nó ${nodeName} (${fieldName})` : `no nó ${nodeName}`;
  }
  return path.length > 0 ? `(${path.join('.')})` : '';
}

function formatSingleZodIssue(issue: RawZodIssue, nodes?: Node[]): string {
  const path = issue.path ?? [];
  const rawMessage = issue.message ?? '';
  const isStaleKindError =
    path[path.length - 1] === KIND_FIELD &&
    rawMessage.includes('expected one of') &&
    !rawMessage.includes('NOTIFY_OPERATOR');
  if (isStaleKindError) {
    return 'O daemon em execução está desatualizado e não suporta este tipo de nó. Feche o Cordis instalado ou reinicie o daemon na porta 4040.';
  }
  const subject = resolveIssueSubject(path, nodes);
  if (rawMessage.toLowerCase().includes('url')) return `Informe uma URL válida ${subject}.`.trim();
  if (rawMessage.toLowerCase().includes('too small') || rawMessage.toLowerCase().includes('>=1')) {
    return `Preencha o campo obrigatório ${subject}.`.trim();
  }
  return subject ? `Configuração inválida ${subject}.` : 'Configuração de automação inválida.';
}

/**
 * Converte erros brutos (incluindo arrays JSON de validação Zod) em mensagem curta e clara em português.
 *
 * @param error - Exceção capturada ao salvar ou testar o grafo.
 * @param fallback - Texto padrão caso o erro não possua mensagem legível.
 * @param nodes - Nós atuais do canvas para exibir o nome do nó afetado em vez de índices técnicos.
 * @returns Descrição concisa pronta para exibição no HUD de notificação.
 */
export function formatCompactError(error: unknown, fallback: string, nodes?: Node[]): string {
  const raw = error instanceof Error ? error.message.trim() : '';
  if (!raw) return fallback;
  if (raw.startsWith('[')) {
    try {
      const parsed = JSON.parse(raw) as RawZodIssue[];
      if (parsed[0]) return formatSingleZodIssue(parsed[0], nodes);
    } catch {
      return fallback;
    }
  }
  return raw.length > 160 ? `${raw.slice(0, 157)}...` : raw;
}
