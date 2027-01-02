/**
 * @module slices/automation/ui/components/AutomationNotifyActionFields
 * @description Campos tipados para edição de nós `NOTIFY_OPERATOR` no Inspector lateral.
 */

import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Textarea } from '@ui/components/ui/textarea';
import type { ActionNotifyPayload, AutomationNode, ToastVariant } from '../../../contracts/automation-contracts';
import { NOTIFY_VARIANT_OPTIONS } from '../../../contracts/automation-field-catalog';

/**
 * Propriedades dos campos de notificação ao operador no Inspector DAG.
 */
interface AutomationNotifyActionFieldsProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
}

const DEFAULT_NOTIFY_CONFIG: ActionNotifyPayload = {
  title: 'Alerta de Automação',
  description: '',
  variant: 'info',
};

/**
 * Permite configurar título, descrição opcional e variante visual do toast disparado por `NOTIFY_OPERATOR`.
 */
export function AutomationNotifyActionFields({ node, onUpdateNode }: AutomationNotifyActionFieldsProps) {
  const notifyConfig = node.actionNotifyConfig ?? DEFAULT_NOTIFY_CONFIG;
  const selectedMeta = NOTIFY_VARIANT_OPTIONS.find(option => option.value === notifyConfig.variant);

  const patchNotify = (patch: Partial<ActionNotifyPayload>) => {
    onUpdateNode(node.id, prev => ({
      ...prev,
      actionNotifyConfig: { ...DEFAULT_NOTIFY_CONFIG, ...prev.actionNotifyConfig, ...patch },
    }));
  };

  return (
    <>
      <Field label="Tipo de Notificação" hint={selectedMeta?.description}>
        <Select
          value={notifyConfig.variant}
          onValueChange={nextVariant => patchNotify({ variant: nextVariant as ToastVariant })}
        >
          <SelectTrigger variant="recessed" size="sm" aria-label="Tipo de Notificação">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {NOTIFY_VARIANT_OPTIONS.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Título da Notificação">
        <Input
          variant="recessed"
          size="sm"
          value={notifyConfig.title}
          onChange={event => patchNotify({ title: event.target.value })}
          placeholder="Ex: Atenção no Refrão"
        />
      </Field>

      <Field label="Mensagem (opcional)">
        <Textarea
          rows={3}
          value={notifyConfig.description ?? ''}
          onChange={event => patchNotify({ description: event.target.value })}
          placeholder="Detalhes adicionais exibidos no toast do operador."
        />
      </Field>
    </>
  );
}
