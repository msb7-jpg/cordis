/**
 * @module @slices/media
 * @description Fatia de Gestão de Mídias, Loops Contínuos e Player de Áudio com Web Audio API (RF-27, RF-28, RF-29).
 *
 * ## Responsabilidades:
 * - Catálogo e indexação isolada de mídias (`images/`, `videos/`, `audios/`) para backgrounds de projeção e trilhas sonoras.
 * - Padronização de loops de vídeo em H.264 para decodificação por hardware (GPU) sem gargalo de CPU:
 *   `ffmpeg -i input.mov -c:v libx264 -pix_fmt yuv420p -vf scale=-2:720 -r 30 -movflags +faststart -an output.mp4`
 * - Reprodução de trilhas de áudio ambiente pré/pós-culto com barra interativa em forma de onda e equalizador gráfico 3-band.
 * - Roteamento REST `/api/media/*` com suporte a HTTP Range streaming, pastas isoladas, seleção múltipla e exploração no SO.
 *
 * ## Comunicação e Fronteiras:
 * - **Dispara:** Comandos de troca de fundo de projeção (`SET_BACKGROUND`), streaming de mídia (`PRESENT_ITEM`) e player de áudio/vídeo.
 * - **Consome:** Eventos de controles de saída e transições de tela da FSM.
 * - **Exporta:** Contratos, repositório, roteador REST, serviço cliente, store e componentes de visualização virtualizados.
 */

export type {
  MediaType,
  MediaItem,
  AudioTrack,
  AudioPlaylist,
  RepeatMode,
  EqualizerSettings,
  AudioEngineState,
} from './contracts/media-contracts'

export {
  MediaTypeSchema,
  MediaItemSchema,
  AudioTrackSchema,
  AudioPlaylistSchema,
  RepeatModeSchema,
  EqualizerSettingsSchema,
  AudioEngineStateSchema,
  MEDIA_CATEGORY_DIRS,
  RECOMMENDED_VIDEO_FORMAT_HINT,
  DEFAULT_EQUALIZER_SETTINGS,
  DEFAULT_AUDIO_PLAYLISTS,
  DEFAULT_MEDIA_ITEMS,
} from './contracts/media-contracts'

export { MediaRepository } from './daemon/media-repository'
export type { MediaFilterOptions } from './daemon/media-repository'
export { handleMediaRoutes } from './daemon/routes/media-router'

export { mediaService } from './ui/services/media-service'

export { useAudioEngine } from './ui/hooks/useAudioEngine'
export type { AudioEngineHookResult } from './ui/hooks/useAudioEngine'

export { useMarqueeSelection } from './ui/hooks/useMarqueeSelection'
export type { MarqueeRect, UseMarqueeSelectionOptions } from './ui/hooks/useMarqueeSelection'

export { WaveformProgressBar } from './ui/components/WaveformProgressBar'
export type { WaveformProgressBarProps } from './ui/components/WaveformProgressBar'

export { UnifiedMediaPlayerPanel } from './ui/components/UnifiedMediaPlayerPanel'
export type { UnifiedMediaPlayerPanelProps } from './ui/components/UnifiedMediaPlayerPanel'

export { MediaContextMenu } from './ui/components/MediaContextMenu'
export type { MediaContextMenuMode, MediaContextMenuProps } from './ui/components/MediaContextMenu'

export { MediaGridPanel } from './ui/components/MediaGridPanel'
export type { MediaGridPanelProps } from './ui/components/MediaGridPanel'
