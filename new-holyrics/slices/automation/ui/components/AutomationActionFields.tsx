/**
 * @module slices/automation/ui/components/AutomationActionFields
 * @description Campos de configuração de nós de ação (OBS, HTTP e Delay) para o Inspector lateral.
 */

import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select } from '@ui/components/ui/select';
import type { AutomationNode, ObsRequestType } from '../../contracts/automation-contracts';

/**
 * Propriedades dos campos de ação do Inspector de nós DAG.
 */
interface AutomationActionFieldsProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
}

const DEFAULT_HTTP_CONFIG = {
  url: 'http://localhost:8080',
  method: 'POST' as const,
  timeoutMs: 500,
};

function ObsActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  const obsConfig = node.actionObsConfig;
  return (
    <>
      <Field label="Operação OBS v5">
        <Select
          variant="recessed"
          size="sm"
          value={obsConfig?.requestType || 'SetCurrentProgramScene'}
          onChange={event =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              actionObsConfig: { ...prev.actionObsConfig, requestType: event.target.value as ObsRequestType },
            }))
          }
        >
          <option value="SetCurrentProgramScene">Trocar Cena (Programa)</option>
          <option value="SetCurrentPreviewScene">Trocar Cena (Preview)</option>
          <option value="SetSceneItemEnabled">Exibir/Ocultar Fonte</option>
          <option value="SetInputMute">Mutar/Desmutar Áudio</option>
          <option value="StartStream">Iniciar Transmissão</option>
          <option value="StopStream">Parar Transmissão</option>
          <option value="StartRecord">Iniciar Gravação</option>
          <option value="StopRecord">Parar Gravação</option>
        </Select>
      </Field>
      <Field label="Nome da Cena / Fonte">
        <Input
          variant="recessed"
          size="sm"
          value={obsConfig?.sceneName || ''}
          onChange={event =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              actionObsConfig: {
                requestType: 'SetCurrentProgramScene',
                ...prev.actionObsConfig,
                sceneName: event.target.value,
              },
            }))
          }
          placeholder="Ex: Cena Louvor"
        />
      </Field>
    </>
  );
}

function HttpActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  const httpConfig = node.actionHttpConfig;
  return (
    <>
      <Field label="Método HTTP">
        <Select
          variant="recessed"
          size="sm"
          value={httpConfig?.method || 'POST'}
          onChange={event =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              actionHttpConfig: {
                ...DEFAULT_HTTP_CONFIG,
                ...prev.actionHttpConfig,
                method: event.target.value as 'GET' | 'POST' | 'PUT' | 'DELETE',
              },
            }))
          }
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
          value={httpConfig?.url || ''}
          onChange={event =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              actionHttpConfig: {
                ...DEFAULT_HTTP_CONFIG,
                ...prev.actionHttpConfig,
                url: event.target.value,
              },
            }))
          }
        />
      </Field>
    </>
  );
}

function DelayActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  return (
    <Field label="Duração (ms)">
      <Input
        variant="recessed"
        size="sm"
        type="number"
        min={50}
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
}

/**
 * Renderiza os campos específicos para nós `ACTION_OBS`, `ACTION_HTTP` e `ACTION_DELAY`.
 */
export function AutomationActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  switch (node.kind) {
    case 'ACTION_OBS':
      return <ObsActionFields node={node} onUpdateNode={onUpdateNode} />;
    case 'ACTION_HTTP':
      return <HttpActionFields node={node} onUpdateNode={onUpdateNode} />;
    case 'ACTION_DELAY':
      return <DelayActionFields node={node} onUpdateNode={onUpdateNode} />;
    default:
      return null;
  }
}
