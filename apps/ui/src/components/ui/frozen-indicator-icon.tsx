/**
 * @module slices/navigation/ui/components/FrozenIndicatorIcon
 * @description Indicador discreto de floco de neve para sinalizar o item/slide congelado nas listas e grades.
 */

import { Snowflake } from '@ui/components/ui/icons';

/** Propriedades do indicador de item/slide congelado. */
interface FrozenIndicatorIconProps {
  className?: string;
}

/**
 * Exibe um ícone discreto de floco de neve (`text-frost`) indicando que o item contém o quadro congelado.
 */
export function FrozenIndicatorIcon({ className = '' }: FrozenIndicatorIconProps) {
  return (
    <Snowflake
      data-testid="frozen-indicator"
      aria-label="Quadro congelado no telão"
      className={`h-3.5 w-3.5 shrink-0 text-frost ${className}`}
      strokeWidth={1.75}
    />
  );
}
