/**
 * @module slices/automation/ui/components/AutomationNodeInspector
 * @description Painel lateral Inspector para edição de propriedades do nó selecionado no canvas DAG.
 */

import { Trash2, Copy, Sliders, X } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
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
      <Field label="Tipo de Gatilho">
        <Select
          variant="recessed"
          size="sm"
          value={triggerConfig?.type || 'ON_SLIDE_CHANGE'}
          onChange={event =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              triggerConfig: { ...prev.triggerConfig, type: event.target.value as TriggerType },
            }))
          }
        >
          <option value="ON_SLIDE_CHANGE">Troca de Slide</option>
          <option value="ON_ITEM_SELECT">Seleção de Item</option>
          <option value="ON_OUTPUT_CONTROL">Controle de Saída</option>
          <option value="ON_HTTP_WEBHOOK">Webhook Externo</option>
        </Select>
      </Field>
      {triggerConfig?.type === 'ON_HTTP_WEBHOOK' && (
        <Field label="ID do Webhook">
          <Input
            variant="recessed"
            size="sm"
            value={triggerConfig.webhookTriggerId || ''}
            onChange={event =>
              onUpdateNode(node.id, prev => ({
                ...prev,
                triggerConfig: { type: 'ON_HTTP_WEBHOOK', webhookTriggerId: event.target.value },
              }))
            }
            placeholder="ex: cena-louvor"
          />
        </Field>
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
      <Field label="Campo Avaliado">
        <Select
          variant="recessed"
          size="sm"
          value={condition.field}
          onChange={event => patchCondition({ field: event.target.value })}
        >
          <option value="mode">Modo da Tela (mode)</option>
          <option value="content">Conteúdo do Slide</option>
          <option value="slideIndex">Índice do Slide</option>
          <option value="tag">Tag / Título</option>
        </Select>
      </Field>
      <Field label="Operador">
        <Select
          variant="recessed"
          size="sm"
          value={condition.operator}
          onChange={event => patchCondition({ operator: event.target.value as ConditionOperator })}
        >
          <option value="equals">Igual a</option>
          <option value="not_equals">Diferente de</option>
          <option value="contains">Contém</option>
          <option value="starts_with">Começa com</option>
          <option value="regex">Regex</option>
        </Select>
      </Field>
      <Field label="Valor Esperado">
        <Input
          variant="recessed"
          size="sm"
          value={condition.value}
          onChange={event => patchCondition({ value: event.target.value })}
        />
      </Field>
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
    <Surface
      as="aside"
      tone="canvas"
      border="left"
      padding="md"
      gap="md"
      textSize="xs"
      overflow="y-auto"
      className="flex w-72 shrink-0 flex-col"
    >
      <Surface border="bottom" padding="b-sm" className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-semibold text-muted-foreground">
          <Sliders className="h-3.5 w-3.5" />
          <span>Propriedades do Nó</span>
        </div>
        <Button variant="ghost" size="icon-xs" onClick={onClose} aria-label="Fechar propriedades">
          <X className="h-3.5 w-3.5" />
        </Button>
      </Surface>

      <Field label="Nome / Rótulo">
        <Input
          variant="recessed"
          size="sm"
          value={node.label}
          onChange={event => onUpdateNode(node.id, prev => ({ ...prev, label: event.target.value }))}
        />
      </Field>

      {node.kind === 'TRIGGER' && <TriggerNodeFields node={node} onUpdateNode={onUpdateNode} />}
      {node.kind === 'CONDITION' && <ConditionNodeFields node={node} onUpdateNode={onUpdateNode} />}

      <AutomationActionFields node={node} onUpdateNode={onUpdateNode} />

      <Surface border="top" padding="t-md" gap="sm" className="mt-auto flex">
        <Button variant="secondary" size="sm" className="flex-1" onClick={() => onDuplicateNode(node.id)}>
          <Copy className="h-3 w-3" /> Duplicar
        </Button>
        <Button variant="destructive" size="sm" className="flex-1" onClick={() => onDeleteNode(node.id)}>
          <Trash2 className="h-3 w-3" /> Excluir
        </Button>
      </Surface>
    </Surface>
  );
}
