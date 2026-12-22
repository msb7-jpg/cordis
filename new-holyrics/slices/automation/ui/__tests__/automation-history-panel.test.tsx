/**
 * @module slices/automation/ui/__tests__/automation-history-panel.test
 * @description Testes unitários para o painel de histórico e labels localizadas de automações.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { ReactFlowProvider } from '@xyflow/react';
import { AutomationHistoryPanel } from '../components/AutomationHistoryPanel';
import { AutomationCanvasToolbar } from '../components/AutomationCanvasToolbar';
import { ActionNode } from '../components/ActionNode';

describe('Automation UI (labels & history trace)', () => {
  it('exibe rótulos amigáveis em português sem jargão FSM na barra de ferramentas', () => {
    const html = renderToString(
      <AutomationCanvasToolbar
        obsConnected={false}
        obsPort={4455}
        saveStatus={null}
        errorMessage={null}
        hasTestTrigger
        onAddNode={() => {}}
        onRunTest={() => {}}
        onSave={() => {}}
      />,
    );

    expect(html).toContain('Ação no Telão');
    expect(html).toContain('OBS Desconectado · Configurar');
    expect(html).toContain('Requisição HTTP');
    expect(html).toContain('Aguardar');
    expect(html).not.toContain('Ação FSM');
  });

  it('exibe histórico com status e gatilho localizados', () => {
    const html = renderToString(
      <AutomationHistoryPanel
        history={[
          {
            id: 'exec-1',
            timestamp: Date.now(),
            triggerType: 'ON_SLIDE_CHANGE',
            nodesExecuted: 2,
            status: 'success',
            details: '2 nó(s) executado(s) com sucesso.',
            steps: [
              {
                nodeId: 'trigger-1',
                kind: 'TRIGGER',
                label: 'Troca de Slide',
                status: 'success',
                durationMs: 1,
                summary: 'Gatilho disparado',
                input: { mode: 'SONG' },
                output: { triggered: true },
              },
            ],
          },
        ]}
        onRefresh={() => {}}
        onClear={() => {}}
      />,
    );

    expect(html).toContain('Concluído');
    expect(html).toContain('Troca de Slide');
    expect(html).not.toContain('ON_SLIDE_CHANGE');
  });

  it('renderiza ActionNode de telão sem sigla técnica FSM', () => {
    const html = renderToString(
      <ReactFlowProvider>
        <ActionNode
          data={{
            id: 'act-1',
            kind: 'ACTION_FSM',
            label: 'Ocultar texto',
            position: { x: 0, y: 0 },
            actionFsmConfig: { commandType: 'TOGGLE_OUTPUT_CONTROL', outputControlTarget: 'clearText' },
          }}
        />
      </ReactFlowProvider>,
    );

    expect(html).toContain('Telão');
    expect(html).not.toContain('FSM Projeção');
    expect(html).not.toContain('TOGGLE_OUTPUT_CONTROL');
  });
});
