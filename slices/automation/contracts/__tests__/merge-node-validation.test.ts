/**
 * @module slices/automation/contracts/__tests__/merge-node-validation.test
 * @description Testes happy/sad/edge para convergência obrigatória de múltiplos gatilhos via nó `MERGE`.
 */

import { describe, expect, it } from 'bun:test';
import type { AutomationEdge, AutomationNode } from '../automation-contracts';
import { validateGraphAcyclic } from '../dag-validator';

const triggerOne: AutomationNode = {
  id: 'trig-1',
  kind: 'TRIGGER',
  label: 'Blackout',
  flowId: 'culto',
  position: { x: 0, y: 0 },
};
const triggerTwo: AutomationNode = {
  id: 'trig-2',
  kind: 'TRIGGER',
  label: 'Início de música',
  flowId: 'culto',
  position: { x: 0, y: 120 },
};
const mergeNode: AutomationNode = {
  id: 'merge-1',
  kind: 'MERGE',
  label: 'Unir',
  flowId: 'culto',
  position: { x: 200, y: 60 },
};
const actionNode: AutomationNode = {
  id: 'act-1',
  kind: 'ACTION_OBS',
  label: 'Trocar cena',
  flowId: 'culto',
  position: { x: 400, y: 60 },
};

describe('validateGraphAcyclic — convergência MERGE', () => {
  it('aceita múltiplos gatilhos convergindo no mesmo nó MERGE (happy)', () => {
    const edges: AutomationEdge[] = [
      { id: 'edge-1', source: 'trig-1', target: 'merge-1', conditionOutcome: 'always' },
      { id: 'edge-2', source: 'trig-2', target: 'merge-1', conditionOutcome: 'always' },
      { id: 'edge-3', source: 'merge-1', target: 'act-1', conditionOutcome: 'always' },
    ];
    expect(validateGraphAcyclic([triggerOne, triggerTwo, mergeNode, actionNode], edges).isValid).toBe(true);
  });

  it('rejeita múltiplos gatilhos no mesmo fluxo sem nó MERGE comum (sad)', () => {
    const edges: AutomationEdge[] = [
      { id: 'edge-1', source: 'trig-1', target: 'act-1', conditionOutcome: 'always' },
      { id: 'edge-2', source: 'trig-2', target: 'act-1', conditionOutcome: 'always' },
    ];
    const result = validateGraphAcyclic([triggerOne, triggerTwo, actionNode], edges);
    expect(result.isValid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('permite gatilhos independentes em fluxos diferentes sem MERGE (edge)', () => {
    const otherFlowTrigger: AutomationNode = { ...triggerTwo, id: 'trig-other', flowId: 'encerramento' };
    expect(validateGraphAcyclic([triggerOne, otherFlowTrigger, actionNode], []).isValid).toBe(true);
  });
});
