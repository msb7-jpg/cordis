/**
 * @module slices/automation/daemon/dag-condition-evaluator
 * @description Avaliador puro de nós condicionais (CONDITION) para o motor DAG de automações.
 */

import type { ScreenState } from '@lumen/core';
import type { AutomationNode, ConditionOperator } from '../contracts/automation-contracts';

const FIELD_EXTRACTORS: Readonly<Record<string, (state: ScreenState) => string>> = {
  mode: state => state.mode,
  slideIndex: state => String(state.foreground.slideIndex),
  tag: state => state.foreground.content.join(' '),
  content: state => state.foreground.content.join(' '),
  outputControl: state =>
    String(
      state.outputControl.blackout ||
        state.outputControl.clearText ||
        state.outputControl.clearBg ||
        state.outputControl.freeze,
    ),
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

  const extractor = FIELD_EXTRACTORS[config.field];
  const actualValue = extractor ? extractor(state) : '';
  const evaluator = OPERATOR_EVALUATORS[config.operator];
  return evaluator ? evaluator(actualValue, config.value) : false;
}
