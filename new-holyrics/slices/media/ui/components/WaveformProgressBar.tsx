/**
 * @module slices/media/ui/components/WaveformProgressBar
 * @description Visualizador interativo de waveform estilo Spotify/WhatsApp com coloração progressiva,
 * animação reativa à amplitude e suporte a seek por clique ou arraste.
 */

import { Surface } from '@ui/components/ui/surface';
import { useWaveformData } from '../hooks/useWaveformData';

/** Propriedades da barra de progresso em waveform. */
interface WaveformProgressBarProps {
  sourceUrl?: string | null;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  accentColor?: 'accent' | 'emerald';
  barCount?: number;
  getFrequencyData?: (outputArray: Uint8Array<ArrayBuffer>) => void;
  onDurationDecoded?: (sourceUrl: string, durationSeconds: number) => void;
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
  accentColor = 'accent',
  barCount = 48,
  getFrequencyData,
  onDurationDecoded,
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
  } = useWaveformData({ sourceUrl, barCount, isPlaying, disableDecode, getFrequencyData, onDurationDecoded });

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const baseProgress = safeDuration > 0 ? Math.max(0, Math.min(1, currentTime / safeDuration)) : 0;

  const seekAtClientX = (clientX: number) => {
    if (disabled || safeDuration <= 0) return;
    onSeek(computeRatioFromPointer(clientX) * safeDuration);
  };

  const activeBarTone = accentColor === 'emerald' ? 'live-solid' : 'accent-solid';
  const hoverBarTone = accentColor === 'emerald' ? 'live-muted' : 'accent-muted';
  const isInactive = disabled || safeDuration <= 0;

  return (
    <Surface
      ref={containerRef}
      tone="canvas-subtle"
      border="all"
      radius="md"
      padding="xs"
      gap="2xs"
      dimmed={isInactive ? 'soft' : false}
      role="slider"
      aria-label="Progresso da reprodução"
      aria-valuemin={0}
      aria-valuemax={Math.round(safeDuration)}
      aria-valuenow={Math.round(currentTime)}
      data-testid="unified-waveform"
      onPointerDown={event => {
        if (isInactive) return;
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
      className={
        isInactive
          ? 'relative flex h-9 w-full items-center select-none cursor-default'
          : 'relative flex h-9 w-full items-center select-none cursor-pointer'
      }
    >
      {peaks.map((peak, index) => {
        const barRatio = (index + 0.5) / peaks.length;
        const isPlayed = barRatio <= baseProgress;
        const isHoveredAhead = hoverProgress !== null && !isPlayed && barRatio <= hoverProgress;
        const energySample = liveEnergy[index];
        const energyBoost = isPlaying && energySample !== undefined ? energySample * 0.35 : 0;
        const finalHeightPercent = Math.round(Math.max(18, Math.min(100, (peak + energyBoost) * 90)));

        return (
          <Surface
            key={index}
            tone={isPlayed ? activeBarTone : isHoveredAhead ? hoverBarTone : 'hover-muted'}
            radius="full"
            motion="colors"
            className="flex-1"
            style={{ height: `${finalHeightPercent}%` }}
          />
        );
      })}
    </Surface>
  );
}
