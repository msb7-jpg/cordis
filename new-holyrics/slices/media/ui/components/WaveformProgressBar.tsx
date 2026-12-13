/**
 * @module slices/media/ui/components/WaveformProgressBar
 * @description Visualizador interativo de waveform estilo Spotify/WhatsApp com coloração progressiva,
 * animação reativa à amplitude e suporte a seek por clique ou arraste.
 */

import { useWaveformData } from '../hooks/useWaveformData';

/** Propriedades da barra de progresso em waveform. */
interface WaveformProgressBarProps {
  sourceUrl?: string | null;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  accentColor?: 'sky' | 'emerald';
  barCount?: number;
  getFrequencyData?: (outputArray: Uint8Array<ArrayBuffer>) => void;
  onSeek: (seconds: number) => void;
  disabled?: boolean;
  disableDecode?: boolean;
}

/**
 * Barra de progresso em waveform interativa estilo Spotify/WhatsApp com seek por clique/arraste.
 */
export function WaveformProgressBar({
  sourceUrl,
  currentTime,
  duration,
  isPlaying,
  accentColor = 'sky',
  barCount = 48,
  getFrequencyData,
  onSeek,
  disabled = false,
  disableDecode = false,
}: WaveformProgressBarProps) {
  const {
    containerRef,
    peaks,
    liveEnergy,
    isDragging,
    setIsDragging,
    hoverProgress,
    setHoverProgress,
    computeRatioFromPointer,
  } = useWaveformData({ sourceUrl, barCount, isPlaying, disableDecode, getFrequencyData });

  const safeDuration = duration > 0 ? duration : 0;
  const baseProgress = safeDuration > 0 ? Math.max(0, Math.min(1, currentTime / safeDuration)) : 0;

  const seekAtClientX = (clientX: number) => {
    if (disabled || safeDuration <= 0) return;
    onSeek(computeRatioFromPointer(clientX) * safeDuration);
  };

  const activeBarClass = accentColor === 'emerald' ? 'bg-emerald-400' : 'bg-sky-400';
  const hoverBarClass = accentColor === 'emerald' ? 'bg-emerald-300/60' : 'bg-sky-300/60';

  return (
    <div
      ref={containerRef}
      role="slider"
      aria-label="Progresso da reprodução"
      aria-valuemin={0}
      aria-valuemax={Math.round(safeDuration)}
      aria-valuenow={Math.round(currentTime)}
      data-testid="unified-waveform"
      onPointerDown={event => {
        if (disabled || safeDuration <= 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsDragging(true);
        seekAtClientX(event.clientX);
      }}
      onPointerMove={event => {
        setHoverProgress(computeRatioFromPointer(event.clientX));
        if (isDragging) seekAtClientX(event.clientX);
      }}
      onPointerUp={event => {
        if (isDragging) {
          setIsDragging(false);
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerLeave={() => setHoverProgress(null)}
      className={`relative flex h-9 w-full items-center gap-[2px] rounded-md bg-zinc-950/70 px-1.5 py-1 border border-zinc-800/80 select-none ${
        disabled || safeDuration <= 0 ? 'opacity-50 cursor-default' : 'cursor-pointer'
      }`}
    >
      {peaks.map((peak, index) => {
        const barRatio = (index + 0.5) / peaks.length;
        const isPlayed = barRatio <= baseProgress;
        const isHoveredAhead = hoverProgress !== null && !isPlayed && barRatio <= hoverProgress;
        const energySample = liveEnergy[index];
        const energyBoost = isPlaying && energySample !== undefined ? energySample * 0.35 : 0;
        const finalHeightPercent = Math.round(Math.max(18, Math.min(100, (peak + energyBoost) * 90)));

        return (
          <div
            key={index}
            className={`flex-1 rounded-full transition-colors duration-100 ${
              isPlayed ? activeBarClass : isHoveredAhead ? hoverBarClass : 'bg-zinc-700/80'
            }`}
            style={{ height: `${finalHeightPercent}%` }}
          />
        );
      })}
    </div>
  );
}
