/**
 * @module slices/automation/ui/__tests__/automation-history-panel.test
 * @description Testes interativos (`happy-dom`) para barra de ferramentas, menu `+ Adicionar Nó`, histórico e erros de automação.
 */

import { describe, expect, it, mock } from 'bun:test';
import { ReactFlowProvider } from '@xyflow/react';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { AutomationHistoryPanel } from '../components/history/AutomationHistoryPanel';
import { AutomationAddNodeMenu } from '../components/canvas/AutomationAddNodeMenu';
import { filterNodePaletteGroups } from '../utils/automation-node-palette';
import { AutomationCanvasToolbar } from '../components/canvas/AutomationCanvasToolbar';
import { ActionNode } from '../components/nodes/ActionNode';
import { formatCompactError } from '../utils/automation-error-formatter';

describe('Automation UI (interatividade, labels & history trace)', () => {
  it('renderiza botão consolidado Adicionar Nó com atributos de acessibilidade corretos', async () => {
    await renderInHappyDom(<AutomationAddNodeMenu onAddNode={() => undefined} />, ({ container }) => {
      const trigger = container.querySelector('[data-testid="add-node-menu-trigger"]');
      expect(trigger?.textContent).toContain('Adicionar Nó');
      expect(trigger?.getAttribute('aria-haspopup')).toBe('menu');
      expect(trigger?.getAttribute('aria-expanded')).toBe('false');
      expect(container.querySelector('[data-testid="add-node-menu-popover"]')).toBeNull();
    });
  });

  it('dispara ações de Testar Fluxo e Salvar Regras na toolbar e filtra paleta sem jargão FSM', async () => {
    const onRunTest = mock(() => undefined);
    const onSave = mock(() => undefined);

    await renderInHappyDom(
      <AutomationCanvasToolbar
        obs={{ connected: false, port: 4455 }}
        hasTestTrigger
        onAddNode={() => undefined}
        onRunTest={onRunTest}
        onSave={onSave}
      />,
      ({ container, click }) => {
        expect(container.textContent).toContain('OBS');
        const buttons = Array.from(container.querySelectorAll('button'));
        const testButton = buttons.find(button => button.textContent?.includes('Testar Fluxo'));
        const saveButton = buttons.find(button => button.textContent?.includes('Salvar Regras'));
        expect(testButton?.textContent).toContain('Testar Fluxo');
        expect(saveButton?.textContent).toContain('Salvar Regras');

        click(testButton!);
        click(saveButton!);
        expect(onRunTest).toHaveBeenCalledTimes(1);
        expect(onSave).toHaveBeenCalledTimes(1);
      },
    );

    const allGroups = filterNodePaletteGroups('');
    const labels = allGroups.flatMap(group => group.items.map(item => item.label));
    expect(labels).toContain('Ação no Telão');
    expect(labels).toContain('Requisição HTTP');
    expect(labels).toContain('Aguardar');
    expect(labels).not.toContain('Ação FSM');

    const filtered = filterNodePaletteGroups('lumikit');
    expect(filtered.flatMap(group => group.items.map(item => item.kind))).toEqual(['ACTION_LUMIKIT', 'ACTION_HTTP']);
  });

  it('exibe histórico localizado, abre trace ao clicar na execução e trata lista vazia', async () => {
    const onRefresh = mock(() => undefined);
    const onClear = mock(() => undefined);

    await renderInHappyDom(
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
        onRefresh={onRefresh}
        onClear={onClear}
      />,
      ({ container, click }) => {
        expect(container.textContent).toContain('Concluído');
        expect(container.textContent).toContain('Troca de Slide');
        expect(container.textContent).not.toContain('ON_SLIDE_CHANGE');

        const entry = container.querySelector('[data-testid="history-entry-exec-1"]');
        if (entry) {
          click(entry);
          expect(container.querySelector('[data-testid="history-trace-steps"]')).not.toBeNull();
        }
      },
    );

    await renderInHappyDom(
      <AutomationHistoryPanel history={[]} onRefresh={onRefresh} onClear={onClear} />,
      ({ container }) => {
        expect(container.textContent).toContain('Nenhuma execução registrada nesta sessão.');
      },
    );
  });

  it('renderiza ActionNode de telão sem sigla técnica FSM', async () => {
    await renderInHappyDom(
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
      ({ container }) => {
        expect(container.textContent).toContain('Telão');
        expect(container.textContent).not.toContain('FSM Projeção');
        expect(container.textContent).not.toContain('TOGGLE_OUTPUT_CONTROL');
      },
    );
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
