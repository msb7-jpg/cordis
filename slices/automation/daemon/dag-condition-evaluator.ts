/**
 * @module slices/automation/daemon/dag-condition-evaluator
 * @description Avaliador puro de nós condicionais (`CONDITION`) e de roteamento múltiplo (`SWITCH`) para o motor DAG.
 */

import type { OutputControlMask, ScreenState } from '@cordis/core';
import type { AutomationNode, ConditionOperator } from '../contracts/automation-contracts';

const MEDIA_STREAM_PREFIX = '/api/media/stream/' as const;

const OUTPUT_CONTROL_TARGETS: ReadonlySet<string> = new Set<keyof OutputControlMask>([
  'blackout',
  'clearText',
  'clearBg',
  'showWallpaper',
  'freeze',
]);

/** Contexto opcional de avaliação para resolver metadados externos (ex.: nome legível do arquivo de fundo). */
interface ConditionEvalContext {
  resolveBackgroundName?: (source: string) => string;
}

/** Resultado detalhado da avaliação de um nó `SWITCH` (first-match-wins). */
interface SwitchEvaluationResult {
  matchedCaseId: string;
  actualValue: string;
  expectedValue: string | null;
}

function defaultResolveBackgroundName(source: string): string {
  const trimmed = source.trim();
  if (!trimmed.startsWith(MEDIA_STREAM_PREFIX)) return trimmed;
  return trimmed.slice(MEDIA_STREAM_PREFIX.length) || trimmed;
}

type FieldExtractor = (state: ScreenState, resolveBackgroundName: (source: string) => string) => string;

const FIELD_EXTRACTORS: Readonly<Record<string, FieldExtractor>> = {
  mode: state => state.mode,
  slideIndex: state => String(state.foreground.slideIndex),
  title: state => state.foreground.title ?? '',
  tag: state =>
    [state.foreground.title, state.foreground.reference, ...state.foreground.content].filter(Boolean).join(' '),
  content: state => state.foreground.content.join(' '),
  backgroundSource: state => state.background.source,
  backgroundType: state => state.background.type,
  backgroundName: (state, resolveBackgroundName) => resolveBackgroundName(state.background.source),
  outputControl: state => {
    const activeFlags = (Object.keys(state.outputControl) as Array<keyof OutputControlMask>).filter(
      key => state.outputControl[key],
    );
    return activeFlags.length > 0 ? activeFlags.join(',') : 'none';
  },
};

function extractFieldValue(field: string, state: ScreenState, evalContext?: ConditionEvalContext): string {
  const extractor = FIELD_EXTRACTORS[field];
  if (!extractor) return '';
  return extractor(state, evalContext?.resolveBackgroundName ?? defaultResolveBackgroundName);
}

const OPERATOR_EVALUATORS: Readonly<Record<ConditionOperator, (actual: string, expected: string) => boolean>> = {
  equals: (actual, expected) => actual.toLowerCase() === expected.toLowerCase(),
  not_equals: (actual, expected) => actual.toLowerCase() !== expected.toLowerCase(),
  contains: (actual, expected) => actual.toLowerCase().includes(expected.toLowerCase()),
  not_contains: (actual, expected) => !actual.toLowerCase().includes(expected.toLowerCase()),
  starts_with: (actual, expected) => actual.toLowerCase().startsWith(expected.toLowerCase()),
  greater_than: (actual, expected) => Number(actual) > Number(expected),
  less_than: (actual, expected) => Number(actual) < Number(expected),
  regex: (actual, expected) => {
    try {
      return new RegExp(expected, 'i').test(actual);
    } catch {
      return false;
    }
  },
};

const OUTPUT_CONTROL_FIELD = 'outputControl' as const;
const ANY_FLAG_VALUE = 'any' as const;
const TRUE_FLAG_VALUE = 'true' as const;
const NOT_EQUALS_OP = 'not_equals' as const;

function evaluateOutputControlCondition(
  outputControl: OutputControlMask,
  operator: ConditionOperator,
  expected: string,
): boolean {
  const normalized = expected.trim();
  const isAnyActive =
    outputControl.blackout ||
    outputControl.clearText ||
    outputControl.clearBg ||
    outputControl.showWallpaper ||
    outputControl.freeze;
  const matched =
    normalized === ANY_FLAG_VALUE || normalized === TRUE_FLAG_VALUE
      ? isAnyActive
      : OUTPUT_CONTROL_TARGETS.has(normalized)
        ? outputControl[normalized as keyof OutputControlMask]
        : false;
  return operator === NOT_EQUALS_OP ? !matched : matched;
}

/**
 * Avalia um nó condicional do grafo DAG contra o estado atual da tela.
 *
 * @param node - Nó condicional contendo campo, operador e valor esperado.
 * @param state - Estado atômico atual da projeção.
 * @param evalContext - Contexto opcional para resolução de nome de fundo.
 * @returns Booleano indicando se a condição foi satisfeita.
 */
export function evaluateConditionNode(
  node: AutomationNode,
  state: ScreenState,
  evalContext?: ConditionEvalContext,
): boolean {
  const config = node.conditionConfig;
  if (!config) return true;

  if (config.field === OUTPUT_CONTROL_FIELD) {
    return evaluateOutputControlCondition(state.outputControl, config.operator, config.value);
  }

  const actualValue = extractFieldValue(config.field, state, evalContext);
  const evaluator = OPERATOR_EVALUATORS[config.operator];
  return evaluator ? evaluator(actualValue, config.value) : false;
}

/**
 * Avalia um nó `SWITCH` em ordem (first-match-wins) retornando o ID do caso vencedor ou `'default'`.
 *
 * @param node - Nó `SWITCH` contendo campo e lista ordenada de casos.
 * @param state - Estado atômico atual da projeção.
 * @param evalContext - Contexto opcional para resolução de nome de fundo.
 * @returns Resultado com `matchedCaseId`, valor real extraído e valor esperado que casou.
 */
export function evaluateSwitchNode(
  node: AutomationNode,
  state: ScreenState,
  evalContext?: ConditionEvalContext,
): SwitchEvaluationResult {
  const config = node.switchConfig;
  if (!config) return { matchedCaseId: 'default', actualValue: '', expectedValue: null };

  const actualValue = extractFieldValue(config.field, state, evalContext);
  for (const switchCase of config.cases) {
    const matched =
      config.field === OUTPUT_CONTROL_FIELD
        ? evaluateOutputControlCondition(state.outputControl, switchCase.operator, switchCase.value)
        : OPERATOR_EVALUATORS[switchCase.operator](actualValue, switchCase.value);
    if (matched) {
      return { matchedCaseId: switchCase.id, actualValue, expectedValue: switchCase.value };
    }
  }

  return { matchedCaseId: 'default', actualValue, expectedValue: null };
}
