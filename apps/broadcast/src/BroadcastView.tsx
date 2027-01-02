/**
 * Renderizador principal do overlay de Broadcast (Lower Thirds e legendas) para o OBS Studio (RF-23, RF-24).
 */

import type { ForegroundLayer } from '@cordis/core';
import type { BroadcastSettings } from '@slices/navigation/contracts/broadcast-contracts';
import { LowerThirdOverlay } from '@slices/stage/ui/components/shell/LowerThirdOverlay';
import { useBroadcastConnector } from './hooks/useBroadcastConnector';

const FONT_WEIGHT_MAP: Record<BroadcastSettings['fontWeight'], number> = {
  normal: 400,
  semibold: 600,
  bold: 700,
};

function BroadcastCaptionCard({ foreground, settings }: { foreground: ForegroundLayer; settings: BroadcastSettings }) {
  const hasHeader = Boolean(foreground.title || foreground.reference);
  const alignClass =
    settings.textAlignment === 'left' ? 'text-left' : settings.textAlignment === 'right' ? 'text-right' : 'text-center';

  return (
    <div
      className="px-8 py-6 rounded-xl max-w-4xl w-full border border-white/10 shadow-2xl backdrop-blur-md transition-all duration-300"
      style={{
        backgroundColor: `rgba(15, 23, 42, ${settings.backgroundOpacity})`,
        fontFamily: settings.fontFamily,
      }}
    >
      {hasHeader && (
        <div className={`mb-3 text-sky-400 font-semibold tracking-wider text-base uppercase ${alignClass}`}>
          {foreground.title}
          {foreground.reference && (
            <span className="opacity-80 text-slate-300 font-normal normal-case"> — {foreground.reference}</span>
          )}
        </div>
      )}

      <div
        className={`leading-tight drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] flex flex-col gap-1.5 ${alignClass}`}
        style={{
          fontSize: `${settings.fontSize}px`,
          fontWeight: FONT_WEIGHT_MAP[settings.fontWeight],
          color: settings.textColor,
        }}
      >
        {foreground.content.map((line, index) => (
          <div key={`${line}-${index}`}>{line}</div>
        ))}
      </div>
    </div>
  );
}

/**
 * Componente principal da visualização de broadcast com canal alfa transparente (`rgba(0,0,0,0)`).
 */
export function BroadcastView() {
  const { state, stageState, broadcastSettings, isConnected } = useBroadcastConnector();

  if (!isConnected || state.outputControl.blackout) {
    return <div className="fixed inset-0 pointer-events-none bg-transparent" />;
  }

  const { foreground } = state;
  const hasSlideContent = !state.outputControl.clearText && state.mode !== 'EMPTY' && foreground.content.length > 0;

  return (
    <div className="fixed inset-0 pointer-events-none bg-transparent flex flex-col justify-end items-center p-12 select-none">
      {/* Alertas de Emergência Lower Thirds (RF-24) */}
      <LowerThirdOverlay alert={stageState.activeAlert} />

      {/* Legenda / Lower Third Litúrgico (RF-23) */}
      {hasSlideContent && <BroadcastCaptionCard foreground={foreground} settings={broadcastSettings} />}
    </div>
  );
}
