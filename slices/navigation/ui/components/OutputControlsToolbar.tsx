/**
 * @module slices/navigation/ui/components/OutputControlsToolbar
 * @description Barra de controles imediatos de saída ao vivo (F1, F2, F4).
 */

import { EyeOff, FileText, Snowflake } from '@ui/components/ui/icons';
import type { OutputControlMask } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { Kbd } from '@ui/components/ui/kbd';
import { Surface } from '@ui/components/ui/surface';

/**
 * Propriedades da barra de controles imediatos de saída ao vivo.
 */
interface OutputControlsToolbarProps {
  outputControl: OutputControlMask;
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'freeze') => void;
}

/**
 * Componente com os três controles imediatos de saída ao vivo do operador.
 */
export function OutputControlsToolbar({ outputControl, onToggleOutputControl }: OutputControlsToolbarProps) {
  return (
    <Surface
      tone="base-subtle"
      border="all"
      radius="md"
      padding="2xs"
      gap="2xs"
      className="inline-flex flex-wrap items-center"
    >
      <Button
        size="default"
        variant={outputControl.blackout ? 'destructive' : 'ghost'}
        onClick={() => onToggleOutputControl('blackout')}
        title="Escurecer completamente o telão (F1)"
      >
        <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Blackout</span>
        <Kbd variant="recessed" size="xs" aria-hidden="true">
          F1
        </Kbd>
      </Button>

      <Button
        size="default"
        variant={outputControl.clearText ? 'warning' : 'ghost'}
        onClick={() => onToggleOutputControl('clearText')}
        title="Ocultar texto do telão mantendo o fundo (F2)"
      >
        <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Ocultar Letra</span>
        <Kbd variant="recessed" size="xs" aria-hidden="true">
          F2
        </Kbd>
      </Button>

      <Button
        size="default"
        variant={outputControl.freeze ? 'accent-subtle' : 'ghost'}
        onClick={() => onToggleOutputControl('freeze')}
        title="Congelar imagem atual do telão na saída (F4)"
      >
        <Snowflake className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Congelar</span>
        <Kbd variant="recessed" size="xs" aria-hidden="true">
          F4
        </Kbd>
      </Button>
    </Surface>
  );
}
