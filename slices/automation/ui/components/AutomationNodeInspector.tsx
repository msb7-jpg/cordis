/**
 * @module slices/automation/ui/components/AutomationNodeInspector
 * @description Painel lateral Inspector com autocomplete tipado, operadores filtrados e descrições em português.
 */

import { Trash2, Copy, Sliders, X } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode, ConditionOperator, TriggerType } from '../../contracts/automation-contracts';
import { CONDITION_FIELD_CATALOG, OPERATOR_CATALOG, TRIGGER_CATALOG } from '../../contracts/automation-field-catalog';
import { AutomationActionFields } from './AutomationActionFields';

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

const TRIGGER_TYPES = Object.keys(TRIGGER_CATALOG) as TriggerType[];
const DEFAULT_CONDITION_CONFIG = { field: 'mode', operator: 'equals' as ConditionOperator, value: 'SONG' };

function TriggerNodeFields({ node, onUpdateNode }: NodeFieldGroupProps) {
  const triggerType = node.triggerConfig?.type ?? 'ON_SLIDE_CHANGE';
  return (
    <>
      <Field label="Tipo de Gatilho" hint={TRIGGER_CATALOG[triggerType].description}>
        <Select
          variant="recessed"
          size="sm"
          value={triggerType}
          onChange={event =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              triggerConfig: { ...prev.triggerConfig, type: event.target.value as TriggerType },
            }))
          }
        >
          {TRIGGER_TYPES.map(type => (
            <option key={type} value={type}>
              {TRIGGER_CATALOG[type].label}
            </option>
          ))}
        </Select>
      </Field>
      {triggerType === 'ON_HTTP_WEBHOOK' && (
        <Field
          label="ID do Webhook"
          hint={`POST /api/automation/webhook/${node.triggerConfig?.webhookTriggerId || '<id>'}`}
        >
          <Input
            variant="recessed"
            size="sm"
            value={node.triggerConfig?.webhookTriggerId || ''}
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
  const fieldMeta = CONDITION_FIELD_CATALOG.find(item => item.id === condition.field) ?? CONDITION_FIELD_CATALOG[0]!;
  const patchCondition = (patch: Partial<NonNullable<AutomationNode['conditionConfig']>>) =>
    onUpdateNode(node.id, prev => ({
      ...prev,
      conditionConfig: { ...DEFAULT_CONDITION_CONFIG, ...prev.conditionConfig, ...patch },
    }));

  const selectedOperator = fieldMeta.allowedOperators.includes(condition.operator)
    ? condition.operator
    : fieldMeta.defaultOperator;

  return (
    <>
      <Field label="Campo Avaliado" hint={fieldMeta.description}>
        <Select
          variant="recessed"
          size="sm"
          value={fieldMeta.id}
          onChange={event => {
            const nextField =
              CONDITION_FIELD_CATALOG.find(item => item.id === event.target.value) ?? CONDITION_FIELD_CATALOG[0]!;
            patchCondition({ field: nextField.id, operator: nextField.defaultOperator, value: nextField.defaultValue });
          }}
        >
          {CONDITION_FIELD_CATALOG.map(item => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Operador" hint={OPERATOR_CATALOG[selectedOperator].description}>
        <Select
          variant="recessed"
          size="sm"
          value={selectedOperator}
          onChange={event => patchCondition({ operator: event.target.value as ConditionOperator })}
        >
          {fieldMeta.allowedOperators.map(operator => (
            <option key={operator} value={operator}>
              {OPERATOR_CATALOG[operator].label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Valor Esperado">
        {fieldMeta.inputKind === 'select' && fieldMeta.options ? (
          <Select
            variant="recessed"
            size="sm"
            value={condition.value}
            onChange={event => patchCondition({ value: event.target.value })}
          >
            {fieldMeta.options.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        ) : (
          <Input
            variant="recessed"
            size="sm"
            type={fieldMeta.inputKind === 'number' ? 'number' : 'text'}
            value={condition.value}
            onChange={event => patchCondition({ value: event.target.value })}
          />
        )}
      </Field>
      {fieldMeta.suggestions && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-2xs text-subtle-foreground">Sugestões:</span>
          {fieldMeta.suggestions.map(suggestion => (
            <Button key={suggestion} variant="outline" size="xs" onClick={() => patchCondition({ value: suggestion })}>
              {suggestion}
            </Button>
          ))}
        </div>
      )}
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
      className="flex w-76 shrink-0 flex-col"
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
