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
  flowId: 'culto',
  position: { x: 0, y: 0 },
  data: { triggerType: 'ON_BLACKOUT' },
};
const triggerTwo: AutomationNode = {
  id: 'trig-2',
  kind: 'TRIGGER',
  flowId: 'culto',
  position: { x: 0, y: 120 },
  data: { triggerType: 'ON_SONG_START' },
};
const mergeNode: AutomationNode = {
  id: 'merge-1',
  kind: 'MERGE',
  flowId: 'culto',
  position: { x: 200, y: 60 },
  data: { label: 'Unir' },
};
const actionNode: AutomationNode = {
  id: 'act-1',
  kind: 'ACTION',
  flowId: 'culto',
  position: { x: 400, y: 60 },
  data: { actionType: 'OBS_SWITCH_SCENE', payload: { sceneName: 'Palco' } },
};

describe('validateGraphAcyclic — convergência MERGE', () => {
  it('aceita múltiplos gatilhos convergindo no mesmo nó MERGE (happy)', () => {
    const edges: AutomationEdge[] = [
      { id: 'edge-1', source: 'trig-1', target: 'merge-1' },
      { id: 'edge-2', source: 'trig-2', target: 'merge-1' },
      { id: 'edge-3', source: 'merge-1', target: 'act-1' },
    ];
    expect(validateGraphAcyclic([triggerOne, triggerTwo, mergeNode, actionNode], edges).isValid).toBe(true);
  });

  it('rejeita múltiplos gatilhos no mesmo fluxo sem nó MERGE comum (sad)', () => {
    const edges: AutomationEdge[] = [
      { id: 'edge-1', source: 'trig-1', target: 'act-1' },
      { id: 'edge-2', source: 'trig-2', target: 'act-1' },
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
