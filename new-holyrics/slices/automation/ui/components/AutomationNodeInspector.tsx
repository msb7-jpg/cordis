/**
 * @module slices/automation/ui/components/AutomationNodeInspector
 * @description Painel lateral Inspector para edição de propriedades do nó selecionado no canvas DAG.
 */

import { Trash2, Copy, Sliders, X } from 'lucide-react';
import type { AutomationNode, ConditionOperator, TriggerType } from '../../contracts/automation-contracts';
import { AutomationActionFields } from './AutomationActionFields';

/**
 * Propriedades do painel lateral de inspeção de nós DAG.
 */
interface AutomationNodeInspectorProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
  onDuplicateNode: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onClose: () => void;
}

interface NodeFieldGroupProps {
  node: AutomationNode;
  onUpdateNode: AutomationNodeInspectorProps['onUpdateNode'];
}

const DEFAULT_CONDITION_CONFIG = {
  field: 'mode',
  operator: 'equals' as ConditionOperator,
  value: 'SONG',
};

function TriggerNodeFields({ node, onUpdateNode }: NodeFieldGroupProps) {
  const triggerConfig = node.triggerConfig;
  return (
    <>
      <div>
        <label className="mb-1 block text-zinc-400">Tipo de Gatilho</label>
        <select
          value={triggerConfig?.type || 'ON_SLIDE_CHANGE'}
          onChange={event =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              triggerConfig: { ...prev.triggerConfig, type: event.target.value as TriggerType },
            }))
          }
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
        >
          <option value="ON_SLIDE_CHANGE">Troca de Slide</option>
          <option value="ON_ITEM_SELECT">Seleção de Item</option>
          <option value="ON_OUTPUT_CONTROL">Controle de Saída</option>
          <option value="ON_HTTP_WEBHOOK">Webhook Externo</option>
        </select>
      </div>
      {triggerConfig?.type === 'ON_HTTP_WEBHOOK' && (
        <div>
          <label className="mb-1 block text-zinc-400">ID do Webhook</label>
          <input
            type="text"
            value={triggerConfig.webhookTriggerId || ''}
            onChange={event =>
              onUpdateNode(node.id, prev => ({
                ...prev,
                triggerConfig: { type: 'ON_HTTP_WEBHOOK', webhookTriggerId: event.target.value },
              }))
            }
            placeholder="ex: cena-louvor"
            className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
          />
        </div>
      )}
    </>
  );
}

function ConditionNodeFields({ node, onUpdateNode }: NodeFieldGroupProps) {
  const condition = node.conditionConfig ?? DEFAULT_CONDITION_CONFIG;
  const patchCondition = (patch: Partial<NonNullable<AutomationNode['conditionConfig']>>) => {
    onUpdateNode(node.id, prev => ({
      ...prev,
      conditionConfig: { ...DEFAULT_CONDITION_CONFIG, ...prev.conditionConfig, ...patch },
    }));
  };

  return (
    <>
      <div>
        <label className="mb-1 block text-zinc-400">Campo Avaliado</label>
        <select
          value={condition.field}
          onChange={event => patchCondition({ field: event.target.value })}
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
        >
          <option value="mode">Modo da Tela (mode)</option>
          <option value="content">Conteúdo do Slide</option>
          <option value="slideIndex">Índice do Slide</option>
          <option value="tag">Tag / Título</option>
        </select>
      </div>
      <div>
        <label className="mb-1 block text-zinc-400">Operador</label>
        <select
          value={condition.operator}
          onChange={event => patchCondition({ operator: event.target.value as ConditionOperator })}
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
        >
          <option value="equals">Igual a</option>
          <option value="not_equals">Diferente de</option>
          <option value="contains">Contém</option>
          <option value="starts_with">Começa com</option>
          <option value="regex">Regex</option>
        </select>
      </div>
      <div>
        <label className="mb-1 block text-zinc-400">Valor Esperado</label>
        <input
          type="text"
          value={condition.value}
          onChange={event => patchCondition({ value: event.target.value })}
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
        />
      </div>
    </>
  );
}

/**
 * Painel lateral para editar rótulo, gatilho, condição ou parâmetros de ação do nó selecionado.
 */
export function AutomationNodeInspector({
  node,
  onUpdateNode,
  onDuplicateNode,
  onDeleteNode,
  onClose,
}: AutomationNodeInspectorProps) {
  return (
    <aside className="w-72 shrink-0 border-l border-zinc-800 bg-zinc-950 p-4 overflow-y-auto flex flex-col gap-3 text-xs">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-1.5 font-semibold text-zinc-400">
          <Sliders className="h-3.5 w-3.5" />
          <span>Propriedades do Nó</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div>
        <label className="mb-1 block text-zinc-400">Nome / Rótulo</label>
        <input
          type="text"
          value={node.label}
          onChange={event => onUpdateNode(node.id, prev => ({ ...prev, label: event.target.value }))}
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-600"
        />
      </div>

      {node.kind === 'TRIGGER' && <TriggerNodeFields node={node} onUpdateNode={onUpdateNode} />}
      {node.kind === 'CONDITION' && <ConditionNodeFields node={node} onUpdateNode={onUpdateNode} />}

      <AutomationActionFields node={node} onUpdateNode={onUpdateNode} />

      <div className="mt-auto pt-3 border-t border-zinc-800 flex gap-2">
        <button
          type="button"
          onClick={() => onDuplicateNode(node.id)}
          className="flex flex-1 items-center justify-center gap-1 rounded bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-zinc-200 hover:bg-zinc-800"
        >
          <Copy className="h-3 w-3" /> Duplicar
        </button>
        <button
          type="button"
          onClick={() => onDeleteNode(node.id)}
          className="flex flex-1 items-center justify-center gap-1 rounded bg-rose-500/15 px-2 py-1.5 text-rose-300 hover:bg-rose-500/25"
        >
          <Trash2 className="h-3 w-3" /> Excluir
        </button>
      </div>
    </aside>
  );
}
