/**
 * @module slices/automation/ui/components/AutomationSwitchFields
 * @description Campos tipados para edição de nós `SWITCH` com autocomplete híbrido (select finito + sugestões livres).
 */

import { Plus, Trash2 } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import type {
  AutomationNode,
  ConditionOperator,
  SwitchCase,
  SwitchConfig,
} from '../../../contracts/automation-contracts';
import { CONDITION_FIELD_CATALOG, OPERATOR_CATALOG } from '../../../contracts/automation-field-catalog';

interface AutomationSwitchFieldsProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
}

const DEFAULT_SWITCH_CONFIG: SwitchConfig = {
  field: 'backgroundName',
  cases: [{ id: 'case-1', operator: 'contains', value: 'azul' }],
};

/**
 * Renderiza o editor de campo e regras ordenadas (first-match-wins) para nós `SWITCH`.
 */
export function AutomationSwitchFields({ node, onUpdateNode }: AutomationSwitchFieldsProps) {
  const switchConfig = node.switchConfig ?? DEFAULT_SWITCH_CONFIG;
  const fieldMeta = CONDITION_FIELD_CATALOG.find(item => item.id === switchConfig.field) ?? CONDITION_FIELD_CATALOG[0]!;

  const updateSwitch = (updater: (prev: SwitchConfig) => SwitchConfig) =>
    onUpdateNode(node.id, prev => ({
      ...prev,
      switchConfig: updater(prev.switchConfig ?? DEFAULT_SWITCH_CONFIG),
    }));

  const patchCase = (caseId: string, patch: Partial<SwitchCase>) =>
    updateSwitch(prev => ({
      ...prev,
      cases: prev.cases.map(entry => (entry.id === caseId ? { ...entry, ...patch } : entry)),
    }));

  const addCase = () =>
    updateSwitch(prev => ({
      ...prev,
      cases: [
        ...prev.cases,
        {
          id: `case-${Date.now().toString(36)}`,
          operator: fieldMeta.defaultOperator,
          value: fieldMeta.defaultValue,
        },
      ],
    }));

  const removeCase = (caseId: string) =>
    updateSwitch(prev => ({ ...prev, cases: prev.cases.filter(entry => entry.id !== caseId) }));

  return (
    <div className="flex flex-col gap-3">
      <Field label="Campo Avaliado" hint={fieldMeta.description}>
        <Select
          value={fieldMeta.id}
          onValueChange={nextFieldId => {
            const nextField =
              CONDITION_FIELD_CATALOG.find(item => item.id === nextFieldId) ?? CONDITION_FIELD_CATALOG[0]!;
            updateSwitch(prev => ({
              field: nextField.id,
              cases: prev.cases.map(entry => ({
                ...entry,
                operator: nextField.defaultOperator,
                value: entry.value || nextField.defaultValue,
              })),
            }));
          }}
        >
          <SelectTrigger variant="recessed" size="sm" aria-label="Campo Avaliado do Switch">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONDITION_FIELD_CATALOG.map(item => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <div className="flex items-center justify-between">
        <span className="text-caption font-medium text-muted-foreground">Regras (1ª que casar vence)</span>
        <Button variant="outline" size="xs" onClick={addCase}>
          <Plus className="h-3 w-3" /> Regra
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {switchConfig.cases.map(entry => (
          <Surface
            key={entry.id}
            tone="canvas"
            border="all"
            radius="lg"
            padding="sm"
            gap="xs"
            className="flex flex-col"
          >
            <div className="flex items-center gap-1.5">
              <Select
                value={entry.operator}
                onValueChange={nextOp => patchCase(entry.id, { operator: nextOp as ConditionOperator })}
              >
                <SelectTrigger variant="recessed" size="sm" aria-label="Operador da regra">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {fieldMeta.allowedOperators.map(operator => (
                    <SelectItem key={operator} value={operator}>
                      {OPERATOR_CATALOG[operator].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="ghost" size="icon-xs" aria-label="Remover regra" onClick={() => removeCase(entry.id)}>
                <Trash2 className="h-3 w-3 text-muted-foreground" />
              </Button>
            </div>

            {fieldMeta.inputKind === 'select' && fieldMeta.options ? (
              <Select value={entry.value} onValueChange={nextValue => patchCase(entry.id, { value: nextValue })}>
                <SelectTrigger variant="recessed" size="sm" aria-label="Valor da regra">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {fieldMeta.options.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                variant="recessed"
                size="sm"
                type={fieldMeta.inputKind === 'number' ? 'number' : 'text'}
                value={entry.value}
                placeholder="ex: azul"
                onChange={event => patchCase(entry.id, { value: event.target.value })}
              />
            )}

            {fieldMeta.suggestions && fieldMeta.inputKind !== 'select' && (
              <div className="flex flex-wrap items-center gap-1">
                {fieldMeta.suggestions.map(suggestion => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    size="xs"
                    onClick={() => patchCase(entry.id, { value: suggestion })}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            )}
          </Surface>
        ))}
      </div>
    </div>
  );
}
