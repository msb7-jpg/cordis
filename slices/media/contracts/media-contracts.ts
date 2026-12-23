/**
 * @module slices/media/contracts/media-contracts
 * @description Esquemas Zod v4 e definições tipadas para gestão de mídias, áudio ambiente e equalizador sonoro (RF-27, RF-28, RF-29).
 *
 * ## Responsabilidades:
 * - Validar catálogo de mídias locais (vídeos em loop, imagens de fundo e faixas de áudio).
 * - Tipar playlists litúrgicas de áudio para prelúdio, oração e pós-culto.
 * - Parametrizar nós de equalização de 3 bandas (BiquadFilterNode) e estado do reprodutor sonoro.
 *
 * ## Comunicação e Fronteiras:
 * - Consumido pelo MediaRepository, roteador HTTP `/api/media/*`, hook `useAudioEngine` e CLI `cordis`.
 */

import { z } from 'zod';

/**
 * Tipos de mídia suportados pelo ecossistema Cordis.
 */
export const MediaTypeSchema = z.enum(['IMAGE', 'VIDEO', 'AUDIO']);
/** União tipada de categorias de mídia suportadas. */
export type MediaType = z.infer<typeof MediaTypeSchema>;

/**
 * Escopo lógico/físico de armazenamento para separar mídias do culto de fundos de tema.
 */
export const MediaScopeSchema = z.enum(['MEDIA', 'WORSHIP_BG', 'BIBLE_BG']);
/** União tipada de escopos de armazenamento de mídia. */
export type MediaScope = z.infer<typeof MediaScopeSchema>;

/** Escopos dedicados exclusivamente a fundos de projeção (imagens e loops de vídeo). */
export type BackgroundMediaScope = Exclude<MediaScope, 'MEDIA'>;

/**
 * Mapeamento canônico de diretórios isolados por tipo de mídia em `assets/media/`.
 */
export const MEDIA_CATEGORY_DIRS: Record<MediaType, string> = {
  IMAGE: 'images',
  VIDEO: 'videos',
  AUDIO: 'audios',
};

/**
 * Diretórios isolados em `assets/media/` reservados para fundos de louvor e leitura bíblica.
 */
export const BACKGROUND_SCOPE_DIRS: Record<BackgroundMediaScope, string> = {
  WORSHIP_BG: 'backgrounds/worship',
  BIBLE_BG: 'backgrounds/bible',
};

/**
 * Recomendação técnica de codificação para loops de vídeo com decodificação por hardware (GPU).
 */
export const RECOMMENDED_VIDEO_FORMAT_HINT =
  'Padrão recomendado: MP4 H.264 (YUV 4:2:0) 720p @ 24–30fps para decodificação GPU.';

/**
 * Item atômico de mídia indexado no acervo local.
 */
export const MediaItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  path: z.string().min(1),
  folder: z.string().optional(),
  type: MediaTypeSchema,
  scope: MediaScopeSchema.default('MEDIA'),
  sizeBytes: z.number().nonnegative(),
  mimeType: z.string().min(1),
  durationSeconds: z.number().nonnegative().optional(),
  resolution: z.string().optional(), // ex: "1920x1080"
  thumbnailUrl: z.string().optional(),
  tags: z.array(z.string()).default([]),
});
/** Tipo inferido de um item de mídia do catálogo. */
export type MediaItem = z.infer<typeof MediaItemSchema>;

/**
 * Faixa de áudio individual para playlists litúrgicas.
 */
export const AudioTrackSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().default('Instrumental'),
  durationSeconds: z.number().nonnegative(),
  url: z.string().min(1),
  thumbnailUrl: z.string().optional(),
  tags: z.array(z.string()).default([]),
});
/** Tipo inferido de uma faixa de áudio individual. */
export type AudioTrack = z.infer<typeof AudioTrackSchema>;

/**
 * Modo de repetição para execução de playlists de áudio.
 */
const RepeatModeSchema = z.enum(['off', 'all', 'one']);
/** Modo de repetição de reprodução de áudio. */
export type RepeatMode = z.infer<typeof RepeatModeSchema>;

/**
 * Playlist litúrgica para momentos do culto.
 */
export const AudioPlaylistSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  tracks: z.array(AudioTrackSchema).default([]),
  repeatMode: RepeatModeSchema.default('all'),
  shuffle: z.boolean().default(false),
});
/** Tipo inferido de uma playlist litúrgica de áudio. */
export type AudioPlaylist = z.infer<typeof AudioPlaylistSchema>;

/**
 * Parâmetros de equalização gráfica de 3 bandas em decibéis (-12dB a +12dB).
 */
export const EqualizerSettingsSchema = z.object({
  low: z.number().min(-12).max(12).default(0), // Frequência baixa ~120Hz (Graves)
  mid: z.number().min(-12).max(12).default(0), // Frequência média ~1000Hz (Médios)
  high: z.number().min(-12).max(12).default(0), // Frequência alta ~6000Hz (Agudos)
});
/** Ganhos em decibéis do equalizador de 3 bandas. */
export type EqualizerSettings = z.infer<typeof EqualizerSettingsSchema>;

/**
 * Estado reativo do reprodutor de áudio Web Audio API.
 */
export const AudioEngineStateSchema = z.object({
  status: z.enum(['idle', 'playing', 'paused', 'stopped']).default('idle'),
  currentTrackId: z.string().nullable().default(null),
  currentTime: z.number().nonnegative().default(0),
  duration: z.number().nonnegative().default(0),
  volume: z.number().min(0).max(1).default(0.8),
  eq: EqualizerSettingsSchema.default({ low: 0, mid: 0, high: 0 }),
  crossfadeSeconds: z.number().min(0).max(10).default(2),
  repeatMode: RepeatModeSchema.default('all'),
  shuffle: z.boolean().default(false),
});

/**
 * Configurações padrão de equalizador plano.
 */
export const DEFAULT_EQUALIZER_SETTINGS: EqualizerSettings = {
  low: 0,
  mid: 0,
  high: 0,
};

/**
 * Coleção inicial de playlists de áudio (vazia por padrão — sem mocks fictícios).
 */
export const DEFAULT_AUDIO_PLAYLISTS: AudioPlaylist[] = [];

/**
 * Banco inicial de mídias visuais (vazio por padrão — populado por arquivos reais em disco).
 */
export const DEFAULT_MEDIA_ITEMS: MediaItem[] = [];

/**
 * Último vídeo de introdução projetado para retomada rápida no player.
 */
const LastIntroVideoSchema = z.object({
  source: z.string(),
  title: z.string(),
  loop: z.boolean(),
});
/** Último vídeo de introdução salvo em disco. */
export type LastIntroVideo = z.infer<typeof LastIntroVideoSchema>;

/**
 * Estado persistido do player de mídia (`data/media-player-state.json`).
 */
export const MediaPlayerStateSchema = z.object({
  lastAudioTrack: AudioTrackSchema.nullable(),
  audioQueue: z.array(AudioTrackSchema),
  lastIntroVideo: LastIntroVideoSchema.nullable(),
  repeatMode: RepeatModeSchema,
  shuffle: z.boolean(),
  volume: z.number().min(0).max(1),
  updatedAt: z.string(),
});
/** Snapshot persistível do estado do player de mídia. */
export type MediaPlayerState = z.infer<typeof MediaPlayerStateSchema>;

/**
 * Estado padrão do player de mídia quando nenhum arquivo de persistência existe.
 */
export const DEFAULT_MEDIA_PLAYER_STATE: MediaPlayerState = {
  lastAudioTrack: null,
  audioQueue: [],
  lastIntroVideo: null,
  repeatMode: 'all',
  shuffle: false,
  volume: 0.8,
  updatedAt: new Date(0).toISOString(),
};
