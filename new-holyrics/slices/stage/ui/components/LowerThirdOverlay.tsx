/**
 * @module slices/stage/ui/components/LowerThirdOverlay
 * @description Componente de overlay para Alertas Instantâneos e Lower Thirds (RF-24).
 * Renderizado tanto no telão principal (`/projector`) quanto na saída transparente do OBS (`/broadcast`).
 */

import { Bell, AlertTriangle } from 'lucide-react';
import type { LowerThirdAlert } from '../../contracts/stage-contracts';

/**
 * Propriedades do componente de overlay Lower Third.
 */
interface LowerThirdOverlayProps {
  alert: LowerThirdAlert | null;
}

interface AlertStyleTokens {
  cardClass: string;
  iconBoxClass: string;
  labelClass: string;
}

const ALERT_STYLE_TOKENS: Record<LowerThirdAlert['style'], AlertStyleTokens> = {
  urgent: {
    cardClass: 'border-red-500/50 bg-slate-950/90 text-white',
    iconBoxClass: 'bg-red-500/20 text-red-400',
    labelClass: 'text-red-400',
  },
  minimal: {
    cardClass: 'border-white/15 bg-slate-900/80 text-slate-100',
    iconBoxClass: 'bg-sky-500/20 text-sky-400',
    labelClass: 'text-sky-400',
  },
  classic: {
    cardClass: 'border-sky-500/40 bg-slate-900/90 text-slate-50',
    iconBoxClass: 'bg-sky-500/20 text-sky-400',
    labelClass: 'text-sky-400',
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
      <div
        className={`flex max-w-4xl items-center gap-4 rounded-xl border px-6 py-3.5 shadow-2xl backdrop-blur-md transition-all duration-300 ${tokens.cardClass}`}
      >
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tokens.iconBoxClass}`}>
          {isUrgent ? <AlertTriangle className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
        </div>

        <div className="flex flex-col">
          {showLabel && (
            <span className={`font-mono text-[11px] font-bold tracking-widest uppercase ${tokens.labelClass}`}>
              {alert.label}
            </span>
          )}
          <p className="text-lg font-semibold leading-snug tracking-tight text-white">{alert.message}</p>
        </div>
      </div>
    </div>
  );
}
