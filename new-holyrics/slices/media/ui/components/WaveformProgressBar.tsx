/**
 * @module @slices/media/ui/components/WaveformProgressBar
 * @description Visualizador interativo de waveform estilo Spotify/WhatsApp com coloração progressiva,
 * animação reativa à amplitude e suporte a seek por clique ou arraste.
 */

import { useEffect, useMemo, useRef, useState } from 'react'

export interface WaveformProgressBarProps {
  sourceUrl?: string | null
  currentTime: number
  duration: number
  isPlaying: boolean
  accentColor?: 'sky' | 'emerald'
  barCount?: number
  getFrequencyData?: (outputArray: Uint8Array<ArrayBuffer>) => void
  onSeek: (seconds: number) => void
  disabled?: boolean
  disableDecode?: boolean
}

const waveformPeakCache = new Map<string, number[]>()

/**
 * Gera envelope determinístico de fallback enquanto a decodificação real não termina ou para streams de vídeo.
 *
 * @param seedKey - Chave textual da mídia para consistência visual.
 * @param count - Quantidade de barras desejada.
 * @returns Vetor de amplitudes normalizadas entre 0.18 e 0.95.
 */
function buildFallbackPeaks(seedKey: string, count: number): number[] {
  let hash = 2166136261
  for (let idx = 0; idx < seedKey.length; idx += 1) {
    hash ^= seedKey.charCodeAt(idx)
    hash = Math.imul(hash, 16777619)
  }

  const peaks: number[] = []
  for (let barIdx = 0; barIdx < count; barIdx += 1) {
    hash ^= barIdx + 17
    hash = Math.imul(hash, 16777619)
    const normalized = ((hash >>> 0) % 100) / 100
    const wave = 0.25 + 0.55 * Math.abs(Math.sin(barIdx * 0.42 + normalized * 2.2))
    peaks.push(Math.max(0.18, Math.min(0.95, wave)))
  }
  return peaks
}

/**
 * Decodifica um arquivo de áudio em picos normalizados de amplitude para renderização em barras.
 *
 * @param url - URL do stream de áudio.
 * @param barCount - Número de barras do visualizador.
 * @param signal - Sinal de aborto para cancelar caso a faixa mude rapidamente.
 * @returns Promessa com o array de picos normalizados (0.15..1.0).
 */
async function decodeAudioPeaks(
  url: string,
  barCount: number,
  signal: AbortSignal,
): Promise<number[]> {
  const cached = waveformPeakCache.get(`${url}:${barCount}`)
  if (cached) return cached

  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error('Falha ao carregar áudio para waveform')
  }

  const arrayBuffer = await response.arrayBuffer()
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) {
    return buildFallbackPeaks(url, barCount)
  }

  const tempContext = new AudioCtx()
  try {
    const audioBuffer = await tempContext.decodeAudioData(arrayBuffer)
    const channelData = audioBuffer.getChannelData(0)
    const blockSize = Math.max(1, Math.floor(channelData.length / barCount))
    const rawPeaks: number[] = []

    for (let barIdx = 0; barIdx < barCount; barIdx += 1) {
      const start = barIdx * blockSize
      const end = Math.min(channelData.length, start + blockSize)
      let maxAmp = 0
      const step = Math.max(1, Math.floor((end - start) / 64))
      for (let sampleIdx = start; sampleIdx < end; sampleIdx += step) {
        const sample = Math.abs(channelData[sampleIdx] || 0)
        if (sample > maxAmp) maxAmp = sample
      }
      rawPeaks.push(maxAmp)
    }

    const globalMax = Math.max(0.01, ...rawPeaks)
    const normalized = rawPeaks.map((peak) =>
      Math.max(0.16, Math.min(1, peak / globalMax)),
    )
    waveformPeakCache.set(`${url}:${barCount}`, normalized)
    return normalized
  } finally {
    void tempContext.close().catch(() => {})
  }
}

/**
 * Barra de progresso em waveform interativa estilo Spotify/WhatsApp com seek por clique/arraste.
 *
 * @param props - Propriedades do visualizador e callbacks de seek.
 * @returns Elemento JSX interativo com barras verticais progressivas.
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
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [hoverProgress, setHoverProgress] = useState<number | null>(null)
  const [liveEnergy, setLiveEnergy] = useState<number[]>([])
  const [decodedPeaks, setDecodedPeaks] = useState<number[] | null>(null)

  const fallbackPeaks = useMemo(
    () => buildFallbackPeaks(sourceUrl || 'idle-waveform', barCount),
    [sourceUrl, barCount],
  )

  useEffect(() => {
    if (!sourceUrl || disableDecode) {
      setDecodedPeaks(null)
      return
    }

    const controller = new AbortController()
    decodeAudioPeaks(sourceUrl, barCount, controller.signal)
      .then((peaks) => {
        if (!controller.signal.aborted) {
          setDecodedPeaks(peaks)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDecodedPeaks(null)
        }
      })

    return () => controller.abort()
  }, [sourceUrl, barCount, disableDecode])

  // Modulação sutil em tempo real das barras enquanto o áudio toca
  useEffect(() => {
    if (!isPlaying || !getFrequencyData) {
      setLiveEnergy([])
      return
    }

    let rafId = 0
    const freqBuffer = new Uint8Array(32)
    let frameCount = 0

    const tick = () => {
      frameCount += 1
      if (frameCount % 2 === 0) {
        getFrequencyData(freqBuffer)
        const nextEnergy: number[] = []
        for (let idx = 0; idx < barCount; idx += 1) {
          const bin = freqBuffer[idx % freqBuffer.length] || 0
          nextEnergy.push(bin / 255)
        }
        setLiveEnergy(nextEnergy)
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [barCount, getFrequencyData, isPlaying])

  const peaks = decodedPeaks ?? fallbackPeaks
  const safeDuration = duration > 0 ? duration : 0
  const baseProgress = safeDuration > 0 ? Math.max(0, Math.min(1, currentTime / safeDuration)) : 0

  const computeRatioFromPointer = (clientX: number): number => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return 0
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }

  const seekAtClientX = (clientX: number) => {
    if (disabled || safeDuration <= 0) return
    const ratio = computeRatioFromPointer(clientX)
    onSeek(ratio * safeDuration)
  }

  const activeBarClass =
    accentColor === 'emerald' ? 'bg-emerald-400' : 'bg-sky-400'
  const hoverBarClass =
    accentColor === 'emerald' ? 'bg-emerald-300/60' : 'bg-sky-300/60'

  return (
    <div
      ref={containerRef}
      role="slider"
      aria-label="Progresso da reprodução"
      aria-valuemin={0}
      aria-valuemax={Math.round(safeDuration)}
      aria-valuenow={Math.round(currentTime)}
      data-testid="unified-waveform"
      onPointerDown={(event) => {
        if (disabled || safeDuration <= 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        setIsDragging(true)
        seekAtClientX(event.clientX)
      }}
      onPointerMove={(event) => {
        const ratio = computeRatioFromPointer(event.clientX)
        setHoverProgress(ratio)
        if (isDragging) {
          seekAtClientX(event.clientX)
        }
      }}
      onPointerUp={(event) => {
        if (isDragging) {
          setIsDragging(false)
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
      }}
      onPointerLeave={() => setHoverProgress(null)}
      className={`relative flex h-9 w-full items-center gap-[2px] rounded-md bg-zinc-950/70 px-1.5 py-1 border border-zinc-800/80 select-none ${
        disabled || safeDuration <= 0 ? 'opacity-50 cursor-default' : 'cursor-pointer'
      }`}
    >
      {peaks.map((peak, index) => {
        const barRatio = (index + 0.5) / peaks.length
        const isPlayed = barRatio <= baseProgress
        const isHoveredAhead =
          hoverProgress !== null && !isPlayed && barRatio <= hoverProgress
        const energyBoost =
          isPlaying && liveEnergy[index] !== undefined ? liveEnergy[index] * 0.35 : 0
        const finalHeightPercent = Math.round(
          Math.max(18, Math.min(100, (peak + energyBoost) * 90)),
        )

        return (
          <div
            key={index}
            className={`flex-1 rounded-full transition-colors duration-100 ${
              isPlayed
                ? activeBarClass
                : isHoveredAhead
                  ? hoverBarClass
                  : 'bg-zinc-700/80'
            }`}
            style={{ height: `${finalHeightPercent}%` }}
          />
        )
      })}
    </div>
  )
}
