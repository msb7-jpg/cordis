/**
 * @module slices/automation/ui/components/AutomationActionFields
 * @description Campos de configuração de nós de ação (OBS, HTTP e Delay) para o Inspector lateral.
 */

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
      <div>
        <label className="mb-1 block text-zinc-400">Operação OBS v5</label>
        <select
          value={obsConfig?.requestType || 'SetCurrentProgramScene'}
          onChange={event =>
            onUpdateNode(node.id, prev => ({
              ...prev,
              actionObsConfig: { ...prev.actionObsConfig, requestType: event.target.value as ObsRequestType },
            }))
          }
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
        >
          <option value="SetCurrentProgramScene">Trocar Cena (Programa)</option>
          <option value="SetCurrentPreviewScene">Trocar Cena (Preview)</option>
          <option value="SetSceneItemEnabled">Exibir/Ocultar Fonte</option>
          <option value="SetInputMute">Mutar/Desmutar Áudio</option>
          <option value="StartStream">Iniciar Transmissão</option>
          <option value="StopStream">Parar Transmissão</option>
          <option value="StartRecord">Iniciar Gravação</option>
          <option value="StopRecord">Parar Gravação</option>
        </select>
      </div>
      <div>
        <label className="mb-1 block text-zinc-400">Nome da Cena / Fonte</label>
        <input
          type="text"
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
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
        />
      </div>
    </>
  );
}

function HttpActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  const httpConfig = node.actionHttpConfig;
  return (
    <>
      <div>
        <label className="mb-1 block text-zinc-400">Método HTTP</label>
        <select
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
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
        >
          <option value="POST">POST</option>
          <option value="GET">GET</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
        </select>
      </div>
      <div>
        <label className="mb-1 block text-zinc-400">URL de Destino</label>
        <input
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
          className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
        />
      </div>
    </>
  );
}

function DelayActionFields({ node, onUpdateNode }: AutomationActionFieldsProps) {
  return (
    <div>
      <label className="mb-1 block text-zinc-400">Duração (ms)</label>
      <input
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
        className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-100"
      />
    </div>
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
