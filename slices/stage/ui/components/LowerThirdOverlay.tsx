/**
 * @module slices/stage/ui/components/LowerThirdOverlay
 * @description Componente de overlay para Alertas Instantâneos e Lower Thirds (RF-24).
 * Renderizado tanto no telão principal (`/projector`) quanto na saída transparente do OBS (`/broadcast`).
 */

import { Bell, AlertTriangle } from '@ui/components/ui/icons';
import { Surface, type SurfaceProps } from '@ui/components/ui/surface';
import type { LowerThirdAlert } from '../../contracts/stage-contracts';

/**
 * Propriedades do componente de overlay Lower Third.
 */
interface LowerThirdOverlayProps {
  alert: LowerThirdAlert | null;
}

interface AlertStyleTokens {
  tone: SurfaceProps['tone'];
  border: SurfaceProps['border'];
  iconTone: SurfaceProps['tone'];
  labelClass: string;
}

const ALERT_STYLE_TOKENS: Record<LowerThirdAlert['style'], AlertStyleTokens> = {
  urgent: {
    tone: 'canvas-subtle',
    border: 'destructive',
    iconTone: 'destructive',
    labelClass: 'text-destructive-foreground',
  },
  minimal: {
    tone: 'base-subtle',
    border: 'subtle',
    iconTone: 'accent',
    labelClass: 'text-accent',
  },
  classic: {
    tone: 'base-subtle',
    border: 'accent',
    iconTone: 'accent',
    labelClass: 'text-accent',
  },
};

/**
 * Renderiza o banner sobreposto (Lower Third) para avisos emergenciais (berçário, estacionamento, recados).
 */
export function LowerThirdOverlay({ alert }: LowerThirdOverlayProps) {
  if (!alert) {
    return null;
  }

  const tokens = ALERT_STYLE_TOKENS[alert.style];
  const isUrgent = alert.style === 'urgent';
  const showLabel = alert.style !== 'minimal' && Boolean(alert.label);
  const positionClass = alert.position === 'top' ? 'top-6' : 'bottom-8';

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 ${positionClass} z-50 flex justify-center px-8 select-none`}
    >
      <Surface
        tone={tokens.tone}
        border={tokens.border}
        radius="xl"
        padding="x-lg"
        gap="lg"
        shadow="2xl"
        motion="transition"
        className="flex max-w-4xl items-center"
      >
        <Surface tone={tokens.iconTone} radius="lg" className="flex h-9 w-9 shrink-0 items-center justify-center">
          {isUrgent ? <AlertTriangle className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
        </Surface>

        <div className="flex flex-col">
          {showLabel && (
            <span className={`font-mono text-caption font-bold tracking-widest uppercase ${tokens.labelClass}`}>
              {alert.label}
            </span>
          )}
          <p className="text-lg font-semibold leading-snug tracking-tight text-foreground-strong">{alert.message}</p>
        </div>
      </Surface>
    </div>
  );
}
