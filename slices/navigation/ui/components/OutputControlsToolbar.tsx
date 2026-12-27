/**
 * @module slices/navigation/ui/components/OutputControlsToolbar
 * @description Barra de controles imediatos de saída ao vivo (F1, F2, F4).
 */

import { EyeOff, FileText, Image as ImageIcon, Snowflake } from '@ui/components/ui/icons';
import type { OutputControlMask } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { Kbd } from '@ui/components/ui/kbd';

/**
 * Propriedades da barra de controles imediatos de saída ao vivo.
 */
interface OutputControlsToolbarProps {
  outputControl: OutputControlMask;
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => void;
}

/**
 * Componente com os três controles imediatos de saída ao vivo do operador.
 */
export function OutputControlsToolbar({ outputControl, onToggleOutputControl }: OutputControlsToolbarProps) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <Button
        size="sm"
        variant={outputControl.blackout ? 'subtle' : 'secondary'}
        pressed={outputControl.blackout}
        onClick={() => onToggleOutputControl('blackout')}
        title="Escurecer completamente o telão (F1)"
        aria-pressed={outputControl.blackout}
        className="w-32 justify-center whitespace-nowrap"
      >
        <EyeOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>Blackout</span>
        <Kbd variant="recessed" size="xs" aria-hidden="true">
          F1
        </Kbd>
      </Button>

      <Button
        size="sm"
        variant={outputControl.clearText ? 'subtle' : 'secondary'}
        pressed={outputControl.clearText}
        onClick={() => onToggleOutputControl('clearText')}
        title="Ocultar texto do telão mantendo o fundo (F2)"
        aria-pressed={outputControl.clearText}
        className="w-40 justify-center whitespace-nowrap"
      >
        <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>Ocultar Letra</span>
        <Kbd variant="recessed" size="xs" aria-hidden="true">
          F2
        </Kbd>
      </Button>

      <Button
        size="sm"
        variant={outputControl.showWallpaper ? 'subtle' : 'secondary'}
        pressed={outputControl.showWallpaper}
        onClick={() => onToggleOutputControl('showWallpaper')}
        title="Exibir papel de parede dedicado no telão sem perder o slide atual (F3)"
        aria-pressed={outputControl.showWallpaper}
        className="w-40 justify-center whitespace-nowrap"
      >
        <ImageIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>Papel de Parede</span>
        <Kbd variant="recessed" size="xs" aria-hidden="true">
          F3
        </Kbd>
      </Button>

      <Button
        size="sm"
        variant={outputControl.freeze ? 'subtle' : 'secondary'}
        pressed={outputControl.freeze}
        onClick={() => onToggleOutputControl('freeze')}
        title="Congelar imagem atual do telão na saída (F4)"
        aria-pressed={outputControl.freeze}
        className="w-32 justify-center whitespace-nowrap"
      >
        <Snowflake className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>Congelar</span>
        <Kbd variant="recessed" size="xs" aria-hidden="true">
          F4
        </Kbd>
      </Button>
    </div>
  );
}
