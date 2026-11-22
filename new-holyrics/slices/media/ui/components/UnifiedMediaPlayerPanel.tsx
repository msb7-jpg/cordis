/**
 * @module @slices/media/ui/components/UnifiedMediaPlayerPanel
 * @description Player unificado de Áudio de Fundo e Vídeo em Tela Cheia com waveform estilo Spotify/WhatsApp.
 */

import { useState, useSyncExternalStore } from 'react'
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  Sliders,
  Music,
  Film,
  Repeat,
  Shuffle,
  RotateCcw,
} from 'lucide-react'
import type { ScreenState } from '@lumen/core'
import { mediaPlaybackStore } from '../store/media-playback-store'
import { WaveformProgressBar } from './WaveformProgressBar'

export interface UnifiedMediaPlayerPanelProps {
  state: ScreenState
  className?: string
}

/**
 * Formata segundos numéricos no padrão tabular `mm:ss`.
 *
 * @param seconds - Total de segundos a formatar.
 * @returns Texto formatado em `mm:ss`.
 */
function formatPlaybackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

/**
 * Player unificado de áudio ambiente e vídeo projetado em tela cheia para a coluna direita.
 *
 * @param props - Propriedades do player.
 * @param props.state - Estado atual da projeção para detectar vídeo em tela cheia (`mode === 'MEDIA'`).
 * @param props.className - Classes CSS adicionais.
 * @returns Elemento JSX do player unificado.
 */
export function UnifiedMediaPlayerPanel({
  state,
  className = '',
}: UnifiedMediaPlayerPanelProps) {
  const snapshot = useSyncExternalStore(
    mediaPlaybackStore.subscribe,
    mediaPlaybackStore.getSnapshot,
  )

  const [isEqExpanded, setIsEqExpanded] = useState(false)
  const [previousAudioVolume, setPreviousAudioVolume] = useState(0.8)
  const [manualView, setManualView] = useState<'AUTO' | 'AUDIO' | 'VIDEO'>('AUTO')

  const isVideoProjected = state.mode === 'MEDIA' && state.background.type === 'video'
  const effectiveChannel: 'VIDEO' | 'AUDIO' =
    manualView === 'AUDIO' && snapshot.currentTrack
      ? 'AUDIO'
      : isVideoProjected
        ? 'VIDEO'
        : 'AUDIO'

  const isVideoMode = effectiveChannel === 'VIDEO' && isVideoProjected
  const videoStatus = snapshot.videoStatus
  const videoSource = state.background.source
  const videoIsPlaying = videoStatus?.isPlaying ?? true
  const videoCurrentTime = videoStatus?.currentTime ?? 0
  const videoDuration = videoStatus?.duration ?? 0
  const videoVolume = videoStatus?.volume ?? 1
  const videoMuted = videoStatus?.muted ?? Boolean(state.background.muted)
  const videoLoop = videoStatus?.loop ?? Boolean(state.background.loop)

  const cycleRepeat = () => {
    if (snapshot.repeatMode === 'all') mediaPlaybackStore.setRepeatMode('one')
    else if (snapshot.repeatMode === 'one') mediaPlaybackStore.setRepeatMode('off')
    else mediaPlaybackStore.setRepeatMode('all')
  }

  const toggleAudioMute = () => {
    if (snapshot.audioVolume > 0) {
      setPreviousAudioVolume(snapshot.audioVolume)
      mediaPlaybackStore.setAudioVolume(0)
    } else {
      mediaPlaybackStore.setAudioVolume(previousAudioVolume || 0.8)
    }
  }

  const activeTitle = isVideoMode
    ? state.foreground.title || 'Vídeo em Tela Cheia'
    : snapshot.currentTrack?.title || 'Nenhuma faixa carregada'
  const activeSubtitle = isVideoMode
    ? videoMuted
      ? 'Vídeo no telão (áudio mudo)'
      : 'Reproduzindo no telão'
    : snapshot.currentTrack?.artist || 'Clique em uma faixa na aba Áudio'

  return (
    <div
      data-testid="unified-media-player"
      className={`flex flex-col rounded-lg bg-zinc-900/40 border border-zinc-800/80 text-zinc-200 select-none overflow-hidden ${className}`}
    >
      {/* Cabeçalho Limpo do Player Unificado (sem botão + Áudio) */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/60 px-2.5 py-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {isVideoMode ? (
            <Film className="h-3.5 w-3.5 text-emerald-400 shrink-0" strokeWidth={1.75} />
          ) : (
            <Music className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.75} />
          )}
          <span className="text-[11px] font-semibold text-zinc-200 truncate">
            {isVideoMode ? 'Player de Vídeo' : 'Player de Áudio'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isVideoProjected && snapshot.currentTrack && (
            <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-900 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setManualView('VIDEO')}
                className={`rounded px-1.5 py-0.5 transition ${
                  isVideoMode ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Vídeo
              </button>
              <button
                type="button"
                onClick={() => setManualView('AUDIO')}
                className={`rounded px-1.5 py-0.5 transition ${
                  !isVideoMode ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Áudio
              </button>
            </div>
          )}

          {!isVideoMode && (
            <button
              type="button"
              onClick={() => setIsEqExpanded((previous) => !previous)}
              className={`rounded-md p-1 text-xs transition ${
                isEqExpanded
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
              }`}
              title="Equalizador de 3 Bandas (Graves, Médios e Agudos)"
            >
              <Sliders className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Área Principal: Título, Waveform Interativo e Controles */}
      <div className="p-2.5 flex flex-col gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-zinc-100">{activeTitle}</div>
          <div className="truncate text-[10px] text-zinc-400">{activeSubtitle}</div>
        </div>

        {/* Waveform estilo Spotify/WhatsApp */}
        <div className="space-y-1">
          <WaveformProgressBar
            sourceUrl={isVideoMode ? videoSource : snapshot.currentTrack?.url}
            currentTime={isVideoMode ? videoCurrentTime : snapshot.audioCurrentTime}
            duration={isVideoMode ? videoDuration : snapshot.audioDuration}
            isPlaying={isVideoMode ? videoIsPlaying : snapshot.isAudioPlaying}
            accentColor={isVideoMode ? 'emerald' : 'sky'}
            getFrequencyData={isVideoMode ? undefined : mediaPlaybackStore.getFrequencyData}
            disabled={isVideoMode ? false : !snapshot.currentTrack}
            onSeek={(seconds) => {
              if (isVideoMode) {
                mediaPlaybackStore.sendVideoCommand('seek', { source: videoSource, time: seconds })
              } else {
                mediaPlaybackStore.seekAudioTo(seconds)
              }
            }}
          />
          <div className="flex justify-between text-[9px] tabular-nums font-mono text-zinc-400">
            <span>{formatPlaybackTime(isVideoMode ? videoCurrentTime : snapshot.audioCurrentTime)}</span>
            <span>{formatPlaybackTime(isVideoMode ? videoDuration : snapshot.audioDuration)}</span>
          </div>
        </div>

        {/* Controles Unificados */}
        <div className="flex items-center justify-between pt-0.5">
          {isVideoMode ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  mediaPlaybackStore.sendVideoCommand('setLoop', {
                    source: videoSource,
                    loop: !videoLoop,
                  })
                }
                className={`rounded p-1 text-[11px] transition ${
                  videoLoop ? 'text-emerald-400 bg-emerald-500/10' : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title={videoLoop ? 'Repetição contínua ativa' : 'Ativar repetição do vídeo'}
              >
                <Repeat className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={cycleRepeat}
                className={`rounded p-1 text-[11px] transition ${
                  snapshot.repeatMode !== 'off'
                    ? 'text-sky-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title={`Modo de repetição: ${snapshot.repeatMode}`}
              >
                <Repeat className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={mediaPlaybackStore.toggleShuffle}
                className={`rounded p-1 text-[11px] transition ${
                  snapshot.shuffle ? 'text-sky-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title={`Ordem aleatória: ${snapshot.shuffle ? 'Ativa' : 'Desativada'}`}
              >
                <Shuffle className="h-3 w-3" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {!isVideoMode && (
              <button
                type="button"
                onClick={mediaPlaybackStore.prevAudioTrack}
                disabled={snapshot.audioQueue.length === 0}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-35 transition"
                title="Faixa anterior"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              data-testid="unified-player-play-toggle"
              onClick={() => {
                if (isVideoMode) {
                  mediaPlaybackStore.sendVideoCommand(videoIsPlaying ? 'pause' : 'play', {
                    source: videoSource,
                  })
                } else {
                  void mediaPlaybackStore.toggleAudioPlay()
                }
              }}
              disabled={!isVideoMode && !snapshot.currentTrack}
              className={`flex h-7 w-7 items-center justify-center rounded-full shadow disabled:opacity-40 transition ${
                isVideoMode
                  ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                  : 'bg-sky-500 text-zinc-950 hover:bg-sky-400'
              }`}
              title={
                isVideoMode
                  ? videoIsPlaying
                    ? 'Pausar vídeo no telão'
                    : 'Reproduzir vídeo no telão'
                  : snapshot.isAudioPlaying
                    ? 'Pausar áudio'
                    : 'Reproduzir áudio'
              }
            >
              {(isVideoMode ? videoIsPlaying : snapshot.isAudioPlaying) ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              )}
            </button>

            {!isVideoMode && (
              <button
                type="button"
                onClick={mediaPlaybackStore.nextAudioTrack}
                disabled={snapshot.audioQueue.length === 0}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-35 transition"
                title="Próxima faixa"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Volume */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (isVideoMode) {
                  mediaPlaybackStore.sendVideoCommand('setMuted', {
                    source: videoSource,
                    muted: !videoMuted,
                  })
                } else {
                  toggleAudioMute()
                }
              }}
              className="text-zinc-400 hover:text-zinc-200 transition"
              title="Silenciar / Restaurar som"
            >
              {(isVideoMode ? videoMuted || videoVolume === 0 : snapshot.audioVolume === 0) ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isVideoMode ? (videoMuted ? 0 : videoVolume) : snapshot.audioVolume}
              onChange={(event) => {
                const nextLevel = parseFloat(event.target.value)
                if (isVideoMode) {
                  mediaPlaybackStore.sendVideoCommand('setVolume', {
                    source: videoSource,
                    volume: nextLevel,
                  })
                } else {
                  mediaPlaybackStore.setAudioVolume(nextLevel)
                }
              }}
              className="h-1 w-14 cursor-pointer appearance-none rounded-lg bg-zinc-950 accent-sky-400"
            />
          </div>
        </div>
      </div>

      {/* Equalizador de 3 Bandas (Modo Áudio) */}
      {!isVideoMode && isEqExpanded && (
        <div className="border-t border-zinc-800 bg-zinc-950/60 px-2.5 py-2">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            <span>Equalizador (3 Bandas)</span>
            <button
              type="button"
              onClick={mediaPlaybackStore.resetEqualizer}
              className="flex items-center gap-1 text-zinc-400 hover:text-zinc-200"
              title="Restaurar equalizador (0 dB)"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
            {(['low', 'mid', 'high'] as const).map((band) => {
              const labels = { low: 'Graves', mid: 'Médios', high: 'Agudos' }
              const bandValue = snapshot.equalizer[band]
              return (
                <div
                  key={band}
                  className="flex flex-col items-center rounded bg-zinc-800 p-1.5 border border-zinc-800"
                >
                  <span className="text-zinc-400">{labels[band]}</span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={bandValue}
                    onChange={(event) =>
                      mediaPlaybackStore.updateEqualizer({
                        [band]: parseFloat(event.target.value),
                      })
                    }
                    className="my-1 h-1 w-full cursor-pointer appearance-none rounded bg-zinc-950 accent-sky-400"
                  />
                  <span className="tabular-nums font-mono text-[9px] text-zinc-400">
                    {bandValue > 0 ? `+${bandValue}` : bandValue} dB
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Fila de Áudio Carregada (se houver mais de 1 faixa) */}
      {!isVideoMode && snapshot.audioQueue.length > 1 && (
        <div className="border-t border-zinc-800 max-h-24 overflow-y-auto divide-y divide-white/5">
          {snapshot.audioQueue.map((track) => {
            const isSelected = snapshot.currentTrack?.id === track.id
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => mediaPlaybackStore.selectAudioTrack(track, true)}
                className={`flex w-full items-center justify-between px-2.5 py-1.5 text-left text-[11px] transition ${
                  isSelected
                    ? 'bg-zinc-800 text-zinc-100 font-medium'
                    : 'text-zinc-400 hover:bg-zinc-800/60'
                }`}
              >
                <span className="truncate pr-2">{track.title}</span>
                {track.durationSeconds > 0 && (
                  <span className="tabular-nums font-mono text-[10px] text-zinc-500">
                    {formatPlaybackTime(track.durationSeconds)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
