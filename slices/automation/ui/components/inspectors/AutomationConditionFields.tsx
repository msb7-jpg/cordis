/**
 * @module slices/automation/ui/components/AutomationConditionFields
 * @description Campos tipados para edição de nós `CONDITION` no Inspector lateral.
 */

import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import type { AutomationNode, ConditionOperator } from '../../../contracts/automation-contracts';
import { CONDITION_FIELD_CATALOG, OPERATOR_CATALOG } from '../../../contracts/automation-field-catalog';

/**
 * Propriedades dos campos de condição no Inspector de nós DAG.
 */
interface AutomationConditionFieldsProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
}

const DEFAULT_CONDITION_CONFIG = { field: 'mode', operator: 'equals' as ConditionOperator, value: 'SONG' };

/**
 * Renderiza controles de campo avaliado, operador e valor esperado para nós condicionais.
 */
export function AutomationConditionFields({ node, onUpdateNode }: AutomationConditionFieldsProps) {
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
          value={fieldMeta.id}
          onValueChange={nextFieldId => {
            const nextField =
              CONDITION_FIELD_CATALOG.find(item => item.id === nextFieldId) ?? CONDITION_FIELD_CATALOG[0]!;
            patchCondition({ field: nextField.id, operator: nextField.defaultOperator, value: nextField.defaultValue });
          }}
        >
          <SelectTrigger variant="recessed" size="sm" aria-label="Campo Avaliado">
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
      <Field label="Operador" hint={OPERATOR_CATALOG[selectedOperator].description}>
        <Select
          value={selectedOperator}
          onValueChange={nextOp => patchCondition({ operator: nextOp as ConditionOperator })}
        >
          <SelectTrigger variant="recessed" size="sm" aria-label="Operador">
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
      </Field>
      <Field label="Valor Esperado">
        {fieldMeta.inputKind === 'select' && fieldMeta.options ? (
          <Select value={condition.value} onValueChange={nextValue => patchCondition({ value: nextValue })}>
            <SelectTrigger variant="recessed" size="sm" aria-label="Valor Esperado">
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
