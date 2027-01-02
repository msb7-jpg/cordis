/**
 * @module slices/automation/ui/components/AutomationObsActionFields
 * @description Campos tipados para edição de nós `ACTION_OBS` no Inspector lateral.
 */

import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Switch } from '@ui/components/ui/switch';
import type { AutomationNode, ObsRequestType } from '../../../contracts/automation-contracts';
import { OBS_REQUEST_CATALOG } from '../../../contracts/automation-field-catalog';

/**
 * Propriedades dos campos de ação OBS no Inspector de nós DAG.
 */
interface AutomationObsActionFieldsProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
}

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

/**
 * Renderiza controles para operações OBS WebSocket v5.
 */
export function AutomationObsActionFields({ node, onUpdateNode }: AutomationObsActionFieldsProps) {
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
          value={obsConfig.requestType}
          onValueChange={nextType => patchObs({ requestType: nextType as ObsRequestType })}
        >
          <SelectTrigger variant="recessed" size="sm" aria-label="Operação OBS v5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OBS_REQUEST_TYPES.map(requestType => (
              <SelectItem key={requestType} value={requestType}>
                {OBS_REQUEST_CATALOG[requestType].label}
              </SelectItem>
            ))}
          </SelectContent>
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
