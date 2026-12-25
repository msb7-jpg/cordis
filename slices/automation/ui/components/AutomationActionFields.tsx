/**
 * @module slices/automation/ui/components/AutomationActionFields
 * @description Campos contextuais de configuração de nós de ação (OBS, HTTP, FSM e Delay) para o Inspector lateral.
 */

import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select } from '@ui/components/ui/select';
import { Switch } from '@ui/components/ui/switch';
import { Textarea } from '@ui/components/ui/textarea';
import type { AutomationNode, ObsRequestType } from '../../contracts/automation-contracts';
import { OBS_REQUEST_CATALOG } from '../../contracts/automation-field-catalog';
import { AutomationFsmActionFields } from './AutomationFsmActionFields';
import { AutomationNotifyActionFields } from './AutomationNotifyActionFields';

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

const OBS_REQUEST_TYPES = Object.keys(OBS_REQUEST_CATALOG) as ObsRequestType[];

interface ObsSubFieldsProps {
  obsConfig: NonNullable<AutomationNode['actionObsConfig']>;
  patchObs: (patch: Partial<NonNullable<AutomationNode['actionObsConfig']>>) => void;
}

function ObsSceneItemFields({ obsConfig, patchObs }: ObsSubFieldsProps) {
  return (
    <>
      <Field label="ID da Fonte (sceneItemId)">
        <Input
          variant="recessed"
          size="sm"
          type="number"
          value={obsConfig.sceneItemId ?? 1}
          onChange={event => patchObs({ sceneItemId: Number(event.target.value) || 1 })}
        />
      </Field>
      <Field inline label="Exibir Fonte">
        <Switch
          checked={Boolean(obsConfig.sceneItemEnabled ?? true)}
          onCheckedChange={nextChecked => patchObs({ sceneItemEnabled: nextChecked })}
        />
      </Field>
    </>
  );
}

function ObsAudioInputFields({ obsConfig, patchObs }: ObsSubFieldsProps) {
  return (
    <>
      <Field label="Nome da Entrada de Áudio">
        <Input
          variant="recessed"
          size="sm"
          value={obsConfig.inputName || ''}
          onChange={event => patchObs({ inputName: event.target.value })}
          placeholder="Ex: Mic Pastor"
        />
      </Field>
      {obsConfig.requestType === 'SetInputMute' && (
        <Field inline label="Mutar Áudio">
          <Switch
            checked={Boolean(obsConfig.inputMuted ?? true)}
            onCheckedChange={nextChecked => patchObs({ inputMuted: nextChecked })}
          />
        </Field>
      )}
    </>
  );
}

function ObsActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  const obsConfig = node.actionObsConfig ?? { requestType: 'SetCurrentProgramScene' as ObsRequestType };
  const meta = OBS_REQUEST_CATALOG[obsConfig.requestType];

  const patchObs = (patch: Partial<NonNullable<AutomationNode['actionObsConfig']>>) => {
    onUpdateNode(node.id, prev => ({
      ...prev,
      actionObsConfig: { ...obsConfig, ...patch },
    }));
  };

  return (
    <>
      <Field label="Operação OBS v5" hint={meta.description}>
        <Select
          variant="recessed"
          size="sm"
          value={obsConfig.requestType}
          onChange={event => patchObs({ requestType: event.target.value as ObsRequestType })}
        >
          {OBS_REQUEST_TYPES.map(requestType => (
            <option key={requestType} value={requestType}>
              {OBS_REQUEST_CATALOG[requestType].label}
            </option>
          ))}
        </Select>
      </Field>

      {(meta.fieldGroup === 'scene' || meta.fieldGroup === 'sceneItem') && (
        <Field label="Nome da Cena">
          <Input
            variant="recessed"
            size="sm"
            value={obsConfig.sceneName || ''}
            onChange={event => patchObs({ sceneName: event.target.value })}
            placeholder="Ex: Cena Louvor"
          />
        </Field>
      )}

      {meta.fieldGroup === 'sceneItem' && <ObsSceneItemFields obsConfig={obsConfig} patchObs={patchObs} />}
      {meta.fieldGroup === 'input' && <ObsAudioInputFields obsConfig={obsConfig} patchObs={patchObs} />}
    </>
  );
}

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
          variant="recessed"
          size="sm"
          value={httpConfig.method}
          onChange={event => patchHttp({ method: event.target.value as 'GET' | 'POST' | 'PUT' | 'DELETE' })}
        >
          <option value="POST">POST</option>
          <option value="GET">GET</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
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
      return <ObsActionFields node={node} onUpdateNode={onUpdateNode} />;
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
