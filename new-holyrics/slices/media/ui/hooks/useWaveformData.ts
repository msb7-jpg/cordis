/**
 * @module slices/media/ui/hooks/useWaveformData
 * @description Hook de decodificação de picos de áudio, modulação FFT e interação de seek da barra de waveform.
 */

import { useEffect, useRef } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';

const waveformPeakCache = new Map<string, number[]>();

function buildFallbackPeaks(seedKey: string, count: number): number[] {
  let hash = 2166136261;
  for (let idx = 0; idx < seedKey.length; idx += 1) {
    hash ^= seedKey.charCodeAt(idx);
    hash = Math.imul(hash, 16777619);
  }

  const peaks: number[] = [];
  for (let barIdx = 0; barIdx < count; barIdx += 1) {
    hash ^= barIdx + 17;
    hash = Math.imul(hash, 16777619);
    const normalized = ((hash >>> 0) % 100) / 100;
    const wave = 0.25 + 0.55 * Math.abs(Math.sin(barIdx * 0.42 + normalized * 2.2));
    peaks.push(Math.max(0.18, Math.min(0.95, wave)));
  }
  return peaks;
}

async function decodeAudioPeaks(url: string, barCount: number, signal: AbortSignal): Promise<number[]> {
  const cached = waveformPeakCache.get(`${url}:${barCount}`);
  if (cached) return cached;

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Falha ao carregar áudio para waveform');

  const arrayBuffer = await response.arrayBuffer();
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return buildFallbackPeaks(url, barCount);

  const tempContext = new AudioCtx();
  try {
    const audioBuffer = await tempContext.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channelData.length / barCount));
    const rawPeaks: number[] = [];

    for (let barIdx = 0; barIdx < barCount; barIdx += 1) {
      const start = barIdx * blockSize;
      const end = Math.min(channelData.length, start + blockSize);
      let maxAmp = 0;
      const step = Math.max(1, Math.floor((end - start) / 64));
      for (let sampleIdx = start; sampleIdx < end; sampleIdx += step) {
        const sample = Math.abs(channelData[sampleIdx] || 0);
        if (sample > maxAmp) maxAmp = sample;
      }
      rawPeaks.push(maxAmp);
    }

    const globalMax = Math.max(0.01, ...rawPeaks);
    const normalized = rawPeaks.map(peak => Math.max(0.16, Math.min(1, peak / globalMax)));
    waveformPeakCache.set(`${url}:${barCount}`, normalized);
    return normalized;
  } finally {
    void tempContext.close().catch(() => {});
  }
}

/** Opções do hook de dados e interação da barra de waveform. */
interface UseWaveformDataOptions {
  sourceUrl?: string | null;
  barCount: number;
  isPlaying: boolean;
  disableDecode: boolean;
  getFrequencyData?: (outputArray: Uint8Array<ArrayBuffer>) => void;
}

/**
 * Gerencia decodificação de waveform, energia FFT em tempo real e estado de arraste/hover.
 *
 * @param options - Parâmetros de fonte, reprodução e amostragem.
 * @returns Picos normalizados, energia ao vivo, ref do container e controle de ponteiro.
 */
export function useWaveformData(options: UseWaveformDataOptions) {
  const { sourceUrl, barCount, isPlaying, disableDecode, getFrequencyData } = options;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDragging = useSignal(false);
  const hoverProgress = useSignal<number | null>(null);
  const liveEnergy = useSignal<number[]>([]);
  const decodedPeaks = useSignal<number[] | null>(null);

  const fallbackPeaks = useComputed(() => buildFallbackPeaks(sourceUrl || 'idle-waveform', barCount));

  useEffect(() => {
    if (!sourceUrl || disableDecode) {
      decodedPeaks.value = null;
      return;
    }

    const controller = new AbortController();
    decodeAudioPeaks(sourceUrl, barCount, controller.signal)
      .then(peaks => {
        if (!controller.signal.aborted) decodedPeaks.value = peaks;
      })
      .catch(() => {
        if (!controller.signal.aborted) decodedPeaks.value = null;
      });

    return () => controller.abort();
  }, [sourceUrl, barCount, disableDecode, decodedPeaks]);

  useEffect(() => {
    if (!isPlaying || !getFrequencyData) {
      liveEnergy.value = [];
      return;
    }

    let rafId = 0;
    const freqBuffer = new Uint8Array(32);
    let frameCount = 0;

    const tick = () => {
      frameCount += 1;
      if (frameCount % 2 === 0) {
        getFrequencyData(freqBuffer);
        const nextEnergy: number[] = [];
        for (let idx = 0; idx < barCount; idx += 1) {
          nextEnergy.push((freqBuffer[idx % freqBuffer.length] || 0) / 255);
        }
        liveEnergy.value = nextEnergy;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [barCount, getFrequencyData, isPlaying, liveEnergy]);

  const computeRatioFromPointer = (clientX: number): number => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  return {
    containerRef,
    peaks: decodedPeaks.value ?? fallbackPeaks.value,
    liveEnergy: liveEnergy.value,
    isDragging: isDragging.value,
    setIsDragging: (dragging: boolean) => {
      isDragging.value = dragging;
    },
    hoverProgress: hoverProgress.value,
    setHoverProgress: (progress: number | null) => {
      hoverProgress.value = progress;
    },
    computeRatioFromPointer,
  };
}
