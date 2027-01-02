/**
 * @module slices/navigation/ui/components/OutputControlsToolbar
 * @description Barra com ícone e atalho (`Kbd`) para controles imediatos de saída ao vivo (`F1–F4`).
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
  { id: 'blackout', label: 'Blackout', kbd: 'F1', icon: EyeOff },
  { id: 'clearText', label: 'Ocultar Letra', kbd: 'F2', icon: LyricsOff },
  { id: 'showWallpaper', label: 'Papel de Parede', kbd: 'F3', icon: ImageIcon },
  { id: 'freeze', label: 'Congelar', kbd: 'F4', icon: Snowflake },
] as const;

/**
 * Barra responsiva (4 colunas em linha ou grade 2×2 em painéis estreitos) com os controles `F1–F4`.
 */
export function OutputControlsToolbar({ outputControl, onToggleOutputControl }: OutputControlsToolbarProps) {
  return (
    <div data-tour="output-controls" data-testid="output-controls-toolbar" className="@container shrink-0 pt-1">
      <div className="grid grid-cols-2 gap-1.5 @[18rem]:grid-cols-4">
        {OUTPUT_CONTROLS.map(control => {
          const Icon = control.icon;
          const isActive = outputControl[control.id];
          const isBlackout = control.id === 'blackout';
          const variant = isActive ? (isBlackout ? 'destructive' : 'subtle') : 'secondary';
          const tooltipText = `${control.label} (${control.kbd})`;

          return (
            <Button
              key={control.id}
              size="default"
              variant={variant}
              pressed={isActive && !isBlackout}
              onClick={() => onToggleOutputControl(control.id)}
              aria-pressed={isActive}
              aria-label={control.label}
              title={tooltipText}
              className="w-full"
            >
              <Icon className="h-4 w-4 shrink-0" />
              <Kbd variant="recessed" size="sm" aria-hidden="true">
                {control.kbd}
              </Kbd>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
