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
import { formatCompactError } from '../hooks/automation-error-formatter';

describe('Automation UI (labels & history trace)', () => {
  it('exibe rótulos amigáveis em português sem jargão FSM na barra de ferramentas', () => {
    const html = renderToString(
      <AutomationCanvasToolbar
        obsConnected={false}
        obsPort={4455}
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

  it('traduz erro de daemon desatualizado e exibe nome do nó em erros de validação', () => {
    const staleDaemonError = new Error(
      JSON.stringify([
        {
          code: 'invalid_value',
          path: ['nodes', 2, 'kind'],
          message: 'Invalid option: expected one of "TRIGGER"|"CONDITION"|"ACTION_OBS"|"ACTION_HTTP"',
        },
      ]),
    );
    expect(formatCompactError(staleDaemonError, 'fallback')).toContain('daemon em execução está desatualizado');

    const titleError = new Error(
      JSON.stringify([{ code: 'too_small', path: ['nodes', 0, 'title'], message: 'Too small: >=1' }]),
    );
    const formatted = formatCompactError(titleError, 'fallback', [
      { id: 'n1', position: { x: 0, y: 0 }, data: { label: 'Aviso Refrão' } },
    ]);
    expect(formatted).toContain('Aviso Refrão');
    expect(formatted).toContain('título');
  });
});
