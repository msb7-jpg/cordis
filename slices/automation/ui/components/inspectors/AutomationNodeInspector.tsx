/**
 * @module slices/automation/ui/components/AutomationNodeInspector
 * @description Painel lateral Inspector com autocomplete tipado, operadores filtrados e descrições em português.
 */

import { Trash2, Copy, Sliders, X } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode, TriggerType } from '../../../contracts/automation-contracts';
import { TRIGGER_CATALOG } from '../../../contracts/automation-field-catalog';
import { AutomationActionFields } from './AutomationActionFields';
import { AutomationConditionFields } from './AutomationConditionFields';
import { AutomationSwitchFields } from './AutomationSwitchFields';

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

function TriggerNodeFields({ node, onUpdateNode }: NodeFieldGroupProps) {
  const triggerType = node.triggerConfig?.type ?? 'ON_SLIDE_CHANGE';
  return (
    <>
      <Field label="Tipo de Gatilho" hint={TRIGGER_CATALOG[triggerType].description}>
        <Select
          value={triggerType}
          onValueChange={nextType =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              triggerConfig: { ...prev.triggerConfig, type: nextType as TriggerType },
            }))
          }
        >
          <SelectTrigger variant="recessed" size="sm" aria-label="Tipo de Gatilho">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TRIGGER_TYPES.map(type => (
              <SelectItem key={type} value={type}>
                {TRIGGER_CATALOG[type].label}
              </SelectItem>
            ))}
          </SelectContent>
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
      {node.kind === 'CONDITION' && <AutomationConditionFields node={node} onUpdateNode={onUpdateNode} />}
      {node.kind === 'SWITCH' && <AutomationSwitchFields node={node} onUpdateNode={onUpdateNode} />}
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
