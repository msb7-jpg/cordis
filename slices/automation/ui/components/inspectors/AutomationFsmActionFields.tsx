/**
 * @module slices/automation/ui/components/AutomationFsmActionFields
 * @description Campos tipados para edição de nós `ACTION_FSM` no Inspector lateral.
 */

import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import {
  FSM_COMMAND_CATALOG,
  OUTPUT_CONTROL_OPTIONS,
  type FsmAutomationCommand,
} from '../../../contracts/automation-field-catalog';

/**
 * Propriedades dos campos de ação interna FSM no Inspector DAG.
 */
interface AutomationFsmActionFieldsProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
}

const FSM_COMMANDS = Object.keys(FSM_COMMAND_CATALOG) as FsmAutomationCommand[];
const ANY_CONTROL_OPTION = 'any' as const;
const CONTROL_TARGETS = OUTPUT_CONTROL_OPTIONS.filter(option => option.value !== ANY_CONTROL_OPTION);

/**
 * Permite configurar comandos da FSM (`NAV_NEXT`, `TOGGLE_OUTPUT_CONTROL`, `SET_BACKGROUND`, etc.).
 */
export function AutomationFsmActionFields({ node, onUpdateNode }: AutomationFsmActionFieldsProps) {
  const fsmConfig = node.actionFsmConfig ?? { commandType: 'NAV_NEXT' as const };
  const meta = FSM_COMMAND_CATALOG[fsmConfig.commandType];

  return (
    <>
      <Field label="Comando do Telão" hint={meta.description}>
        <Select
          value={fsmConfig.commandType}
          onValueChange={nextValue => {
            const nextCommand = nextValue as FsmAutomationCommand;
            onUpdateNode(node.id, prev => ({
              ...prev,
              actionFsmConfig: {
                commandType: nextCommand,
                outputControlTarget: nextCommand === 'TOGGLE_OUTPUT_CONTROL' ? 'clearText' : undefined,
                backgroundSource: nextCommand === 'SET_BACKGROUND' ? '#0F172A' : undefined,
              },
            }));
          }}
        >
          <SelectTrigger variant="recessed" size="sm" aria-label="Comando do Telão">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FSM_COMMANDS.map(cmd => (
              <SelectItem key={cmd} value={cmd}>
                {FSM_COMMAND_CATALOG[cmd].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {meta.fieldGroup === 'outputControl' && (
        <Field label="Alvo do Controle de Saída">
          <Select
            value={fsmConfig.outputControlTarget ?? 'clearText'}
            onValueChange={nextTarget =>
              onUpdateNode(node.id, prev => ({
                ...prev,
                actionFsmConfig: {
                  ...fsmConfig,
                  outputControlTarget: nextTarget as 'blackout' | 'clearText' | 'clearBg' | 'freeze',
                },
              }))
            }
          >
            <SelectTrigger variant="recessed" size="sm" aria-label="Alvo do Controle de Saída">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONTROL_TARGETS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}

      {meta.fieldGroup === 'background' && (
        <Field label="Cor ou URL do Fundo" hint="Ex: #0F172A ou /api/media/stream/<id>">
          <Input
            variant="recessed"
            size="sm"
            value={fsmConfig.backgroundSource ?? ''}
            onChange={event =>
              onUpdateNode(node.id, prev => ({
                ...prev,
                actionFsmConfig: { ...fsmConfig, backgroundSource: event.target.value },
              }))
            }
            placeholder="#0F172A"
          />
        </Field>
      )}
    </>
  );
}
