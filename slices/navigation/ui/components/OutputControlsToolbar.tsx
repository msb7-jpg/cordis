/**
 * @module slices/navigation/ui/components/OutputControlsToolbar
 * @description Barra compacta apenas com ícones para controles imediatos de saída ao vivo (F1, F2, F3, F4) e Sair (ESC).
 */

import type { OutputControlMask } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { EyeOff, Image as ImageIcon, LyricsOff, Snowflake, X } from '@ui/components/ui/icons';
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
 * Componente compacto (somente ícones) com os quatro controles de saída e atalho opcional de saída (`ESC`).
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
      className="flex shrink-0 items-center justify-center gap-1"
    >
      {OUTPUT_CONTROLS.map(control => {
        const Icon = control.icon;
        const isActive = outputControl[control.id];
        const tooltipText = `${control.label} (${control.kbd})`;

        return (
          <Button
            key={control.id}
            size="icon-sm"
            variant={isActive ? 'subtle' : 'ghost'}
            pressed={isActive}
            onClick={() => onToggleOutputControl(control.id)}
            aria-pressed={isActive}
            aria-label={control.label}
            title={tooltipText}
            className="shrink-0"
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
          </Button>
        );
      })}

      {isLive && onClearScreen && (
        <>
          <Separator orientation="vertical" tone="subtle" className="mx-0.5 h-4" />
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClearScreen}
            aria-label="Sair da projeção"
            title="Sair da projeção (ESC)"
            className="shrink-0"
          >
            <X className="h-3.5 w-3.5 shrink-0" />
          </Button>
        </>
      )}
    </div>
  );
}
