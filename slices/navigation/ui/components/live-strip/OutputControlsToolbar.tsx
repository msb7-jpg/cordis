/**
 * @module slices/navigation/ui/components/OutputControlsToolbar
 * @description Barra compacta com ícone e atalho (`Kbd`) para controles imediatos de saída ao vivo (F1–F4) e Sair (ESC).
 */

import type { OutputControlMask } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { EyeOff, Image as ImageIcon, LyricsOff, Snowflake, X } from '@ui/components/ui/icons';
import { Kbd } from '@ui/components/ui/kbd';
import { Separator } from '@ui/components/ui/separator';

/**
 * Propriedades da barra compacta de controles imediatos de saída ao vivo.
 */
interface OutputControlsToolbarProps {
  outputControl: OutputControlMask;
  isLive?: boolean;
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => void;
  onClearScreen?: () => void;
}

const OUTPUT_CONTROLS = [
  { id: 'blackout', label: 'Blackout', kbd: 'F1', icon: EyeOff },
  { id: 'clearText', label: 'Ocultar Letra', kbd: 'F2', icon: LyricsOff },
  { id: 'showWallpaper', label: 'Papel de Parede', kbd: 'F3', icon: ImageIcon },
  { id: 'freeze', label: 'Congelar', kbd: 'F4', icon: Snowflake },
] as const;

/**
 * Componente compacto (ícone + tecla de atalho) com os quatro controles de saída e atalho opcional de saída (`ESC`).
 */
export function OutputControlsToolbar({
  outputControl,
  isLive = false,
  onToggleOutputControl,
  onClearScreen,
}: OutputControlsToolbarProps) {
  return (
    <div
      data-tour="output-controls"
      data-testid="output-controls-toolbar"
      className="flex flex-wrap shrink-0 items-center justify-center gap-1 pt-0.5"
    >
      {OUTPUT_CONTROLS.map(control => {
        const Icon = control.icon;
        const isActive = outputControl[control.id];
        const tooltipText = `${control.label} (${control.kbd})`;

        return (
          <Button
            key={control.id}
            size="sm"
            variant={isActive ? 'subtle' : 'secondary'}
            pressed={isActive}
            onClick={() => onToggleOutputControl(control.id)}
            aria-pressed={isActive}
            aria-label={control.label}
            title={tooltipText}
            className="shrink-0"
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <Kbd variant="recessed" size="xs" aria-hidden="true">
              {control.kbd}
            </Kbd>
          </Button>
        );
      })}

      {isLive && onClearScreen && (
        <span className="flex shrink-0 items-center gap-1">
          <Separator orientation="vertical" tone="subtle" className="h-4" />
          <Button
            size="sm"
            variant="secondary"
            onClick={onClearScreen}
            aria-label="Sair da projeção"
            title="Sair da projeção (ESC)"
            className="shrink-0"
          >
            <X className="h-3.5 w-3.5 shrink-0" />
            <Kbd variant="recessed" size="xs" aria-hidden="true">
              ESC
            </Kbd>
          </Button>
        </span>
      )}
    </div>
  );
}
