/**
 * @module slices/automation/daemon/dag-condition-evaluator
 * @description Avaliador puro de nós condicionais (CONDITION) para o motor DAG de automações.
 */

import type { OutputControlMask, ScreenState } from '@cordis/core';
import type { AutomationNode, ConditionOperator } from '../contracts/automation-contracts';

const OUTPUT_CONTROL_TARGETS: ReadonlySet<string> = new Set<keyof OutputControlMask>([
  'blackout',
  'clearText',
  'clearBg',
  'freeze',
]);

const FIELD_EXTRACTORS: Readonly<Record<string, (state: ScreenState) => string>> = {
  mode: state => state.mode,
  slideIndex: state => String(state.foreground.slideIndex),
  tag: state =>
    [state.foreground.title, state.foreground.reference, ...state.foreground.content].filter(Boolean).join(' '),
  content: state => state.foreground.content.join(' '),
  outputControl: state => {
    const activeFlags = (Object.keys(state.outputControl) as Array<keyof OutputControlMask>).filter(
      key => state.outputControl[key],
    );
    return activeFlags.length > 0 ? activeFlags.join(',') : 'none';
  },
};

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
    outputControl.blackout || outputControl.clearText || outputControl.clearBg || outputControl.freeze;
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
 * @returns Booleano indicando se a condição foi satisfeita.
 */
export function evaluateConditionNode(node: AutomationNode, state: ScreenState): boolean {
  const config = node.conditionConfig;
  if (!config) return true;

  if (config.field === OUTPUT_CONTROL_FIELD) {
    return evaluateOutputControlCondition(state.outputControl, config.operator, config.value);
  }

  const extractor = FIELD_EXTRACTORS[config.field];
  const actualValue = extractor ? extractor(state) : '';
  const evaluator = OPERATOR_EVALUATORS[config.operator];
  return evaluator ? evaluator(actualValue, config.value) : false;
}
