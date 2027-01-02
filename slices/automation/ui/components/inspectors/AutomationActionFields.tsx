/**
 * @module slices/automation/ui/components/AutomationActionFields
 * @description Campos contextuais de configuração de nós de ação (OBS, HTTP, FSM e Delay) para o Inspector lateral.
 */

import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Textarea } from '@ui/components/ui/textarea';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import { AutomationFsmActionFields } from './AutomationFsmActionFields';
import { AutomationLumikitActionFields } from './AutomationLumikitActionFields';
import { AutomationNotifyActionFields } from './AutomationNotifyActionFields';
import { AutomationObsActionFields } from './AutomationObsActionFields';

/**
 * Propriedades dos campos de ação do Inspector de nós DAG.
 */
interface AutomationActionFieldsProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
}

const DEFAULT_HTTP_CONFIG: NonNullable<AutomationNode['actionHttpConfig']> = {
  url: 'http://localhost:8080',
  method: 'POST',
  timeoutMs: 500,
};

function HttpActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  const httpConfig = node.actionHttpConfig ?? DEFAULT_HTTP_CONFIG;
  const patchHttp = (patch: Partial<NonNullable<AutomationNode['actionHttpConfig']>>) => {
    onUpdateNode(node.id, prev => ({
      ...prev,
      actionHttpConfig: { ...DEFAULT_HTTP_CONFIG, ...prev.actionHttpConfig, ...patch },
    }));
  };

  return (
    <>
      <Field label="Método HTTP">
        <Select
          value={httpConfig.method}
          onValueChange={nextMethod => patchHttp({ method: nextMethod as 'GET' | 'POST' | 'PUT' | 'DELETE' })}
        >
          <SelectTrigger variant="recessed" size="sm" aria-label="Método HTTP">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="POST">POST</SelectItem>
            <SelectItem value="GET">GET</SelectItem>
            <SelectItem value="PUT">PUT</SelectItem>
            <SelectItem value="DELETE">DELETE</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field label="URL de Destino">
        <Input
          variant="recessed"
          size="sm"
          type="url"
          value={httpConfig.url}
          onChange={event => patchHttp({ url: event.target.value })}
        />
      </Field>
      <Field label="Timeout (ms)" hint="Entre 50ms e 10000ms (padrão 500ms).">
        <Input
          variant="recessed"
          size="sm"
          type="number"
          min={50}
          max={10000}
          value={httpConfig.timeoutMs ?? 500}
          onChange={event => patchHttp({ timeoutMs: Number(event.target.value) || 500 })}
        />
      </Field>
      {httpConfig.method !== 'GET' && (
        <Field label="Corpo JSON (opcional)">
          <Textarea
            rows={3}
            value={httpConfig.body ?? ''}
            onChange={event => patchHttp({ body: event.target.value })}
            placeholder='{"scene": "louvor"}'
          />
        </Field>
      )}
    </>
  );
}

/**
 * Renderiza os campos específicos para nós `ACTION_OBS`, `ACTION_HTTP`, `ACTION_FSM`, `ACTION_DELAY` e `NOTIFY_OPERATOR`.
 */
export function AutomationActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  switch (node.kind) {
    case 'ACTION_OBS':
      return <AutomationObsActionFields node={node} onUpdateNode={onUpdateNode} />;
    case 'ACTION_LUMIKIT':
      return <AutomationLumikitActionFields node={node} onUpdateNode={onUpdateNode} />;
    case 'ACTION_HTTP':
      return <HttpActionFields node={node} onUpdateNode={onUpdateNode} />;
    case 'ACTION_FSM':
      return <AutomationFsmActionFields node={node} onUpdateNode={onUpdateNode} />;
    case 'NOTIFY_OPERATOR':
      return <AutomationNotifyActionFields node={node} onUpdateNode={onUpdateNode} />;
    case 'ACTION_DELAY':
      return (
        <Field label="Duração (ms)" hint="Aguarda antes de disparar os nós conectados.">
          <Input
            variant="recessed"
            size="sm"
            type="number"
            min={1}
            max={60000}
            value={node.actionDelayConfig?.durationMs ?? 500}
            onChange={event =>
              onUpdateNode(node.id, prev => ({
                ...prev,
                actionDelayConfig: { durationMs: Number(event.target.value) || 500 },
              }))
            }
          />
        </Field>
      );
    default:
      return null;
  }
}
