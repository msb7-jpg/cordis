/**
 * @module slices/navigation/ui/components/OutputControlsToolbar
 * @description Barra de controles imediatos de saída ao vivo (F1, F2, F3, F4).
 */

import type { OutputControlMask } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { EyeOff, Image as ImageIcon, LyricsOff, Snowflake } from '@ui/components/ui/icons';
import { Kbd } from '@ui/components/ui/kbd';

/**
 * Propriedades da barra de controles imediatos de saída ao vivo.
 */
interface OutputControlsToolbarProps {
  outputControl: OutputControlMask;
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => void;
}

const OUTPUT_CONTROLS = [
  {
    id: 'blackout',
    label: 'Blackout',
    kbd: 'F1',
    icon: EyeOff,
    className: 'w-32',
  },
  {
    id: 'clearText',
    label: 'Ocultar Letra',
    kbd: 'F2',
    icon: LyricsOff,
    className: 'w-40',
  },
  {
    id: 'showWallpaper',
    label: 'Papel de Parede',
    kbd: 'F3',
    icon: ImageIcon,
    className: 'w-40',
  },
  {
    id: 'freeze',
    label: 'Congelar',
    kbd: 'F4',
    icon: Snowflake,
    className: 'w-32',
  },
] as const;

/**
 * Componente com os quatro controles imediatos de saída ao vivo do operador.
 */
export function OutputControlsToolbar({ outputControl, onToggleOutputControl }: OutputControlsToolbarProps) {
  return (
    <div data-tour="output-controls" className="inline-flex flex-wrap items-center gap-1.5">
      {OUTPUT_CONTROLS.map(control => {
        const Icon = control.icon;
        const isActive = outputControl[control.id];

        return (
          <Button
            key={control.id}
            size="sm"
            variant={isActive ? 'subtle' : 'ghost'}
            pressed={isActive}
            onClick={() => onToggleOutputControl(control.id)}
            aria-pressed={isActive}
            className={`${control.className} justify-center whitespace-nowrap`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>{control.label}</span>
            <Kbd variant="recessed" size="xs" aria-hidden="true">
              {control.kbd}
            </Kbd>
          </Button>
        );
      })}
    </div>
  );
}
