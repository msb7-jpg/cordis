/**
 * @module slices/navigation/ui/components/TopBarMonitorButton
 * @description Indicador compacto de monitores conectados e status de saída na barra superior.
 */

import { Monitor } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';

/** Propriedades do indicador de monitores conectados na TopBar. */
interface TopBarMonitorButtonProps {
  monitorCount: number;
  isOutputLive: boolean;
  isBlackout: boolean;
  onOpenMonitorConfig: () => void;
}

/**
 * Renderiza o botão ghost de monitores conectados com indicador luminoso de saída ao vivo.
 */
export function TopBarMonitorButton({
  monitorCount,
  isOutputLive,
  isBlackout,
  onOpenMonitorConfig,
}: TopBarMonitorButtonProps) {
  const monitorCountLabel = monitorCount === 1 ? '1 Monitor' : `${monitorCount} Monitores`;
  const dotClass = isBlackout
    ? 'h-1.5 w-1.5 shrink-0 rounded-full bg-destructive'
    : isOutputLive
      ? 'h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-live'
      : 'h-1.5 w-1.5 shrink-0 rounded-full bg-faint-foreground';

  return (
    <Button
      variant="ghost"
      size="sm"
      data-testid="monitor-config-button"
      onClick={onOpenMonitorConfig}
      aria-label={monitorCountLabel}
      title={`Configurar monitores (${monitorCountLabel}), resolução e calibração física do projetor`}
      className="shrink-0"
    >
      <span className={dotClass} />
      <Monitor className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      <span className="font-mono text-2xs tabular-nums text-muted-foreground">{monitorCount}</span>
    </Button>
  );
}
