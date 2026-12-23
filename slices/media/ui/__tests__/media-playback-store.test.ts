import { describe, expect, it } from 'bun:test';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { MediaPlaybackStore } from '../store/media-playback-store';
import { deriveUnifiedPlayerViewModel } from '../store/media-playback-helpers';
import { extractMediaIdFromSrc } from '../services/media-urls';
import type { MediaItem, MediaPlayerState } from '../../contracts/media-contracts';

describe('MediaPlaybackStore (BUG-023, FEAT-009)', () => {
  const sampleAudio: MediaItem = {
    id: 'audio-preludio-1',
    name: 'Piano Suave',
    path: '/assets/media/audios/piano_suave.mp3',
    type: 'AUDIO',
    scope: 'MEDIA',
    sizeBytes: 1024,
    mimeType: 'audio/mpeg',
    durationSeconds: 185,
    tags: ['audio', 'mp3'],
  };

  const sampleAudioTwo: MediaItem = {
    id: 'audio-preludio-2',
    name: 'Violino Adoração',
    path: '/assets/media/audios/violino.mp3',
    type: 'AUDIO',
    scope: 'MEDIA',
    sizeBytes: 2048,
    mimeType: 'audio/mpeg',
    durationSeconds: 240,
    tags: ['audio', 'mp3'],
  };

  it('carrega faixa e fila de áudio ao clicar em item de áudio (BUG-023)', () => {
    const store = new MediaPlaybackStore();
    store.loadAndPlayAudio(sampleAudio, [sampleAudio, sampleAudioTwo]);

    const snapshot = store.getSnapshot();
    expect(snapshot.currentTrack?.id).toBe('audio-preludio-1');
    expect(snapshot.currentTrack?.title).toBe('Piano Suave');
    expect(snapshot.currentTrack?.url).toBe('http://localhost:4040/api/media/stream/audio-preludio-1');
    expect(snapshot.audioQueue.length).toBe(2);
  });

  it('ignora itens não-áudio em loadAndPlayAudio e preserva exclusividade de stream', () => {
    const store = new MediaPlaybackStore();
    store.loadAndPlayAudio({
      ...sampleAudio,
      id: 'video-1',
      type: 'VIDEO',
      mimeType: 'video/mp4',
    });

    expect(store.getSnapshot().currentTrack).toBeNull();
  });

  it('atualiza equalizador respeitando limites [-12, +12] dB e restaura para plano', () => {
    const store = new MediaPlaybackStore();
    store.updateEqualizer({ low: 20, mid: -18, high: 4.5 });
    expect(store.getSnapshot().equalizer).toEqual({ low: 12, mid: -12, high: 4.5 });

    store.resetEqualizer();
    expect(store.getSnapshot().equalizer).toEqual({ low: 0, mid: 0, high: 0 });
  });

  it('aplica duração decodificada da waveform apenas quando metadado ainda é zero e limita seek', () => {
    const store = new MediaPlaybackStore();
    store.loadAndPlayAudio({ ...sampleAudio, durationSeconds: 0 });
    expect(store.getSnapshot().audioDuration).toBe(0);

    const trackUrl = store.getSnapshot().currentTrack?.url ?? '';
    store.applyDecodedAudioDuration(trackUrl, 212.5);
    expect(store.getSnapshot().audioDuration).toBe(212.5);

    store.seekAudioTo(999);
    expect(store.getSnapshot().audioCurrentTime).toBe(212.5);

    store.seekAudioTo(-10);
    expect(store.getSnapshot().audioCurrentTime).toBe(0);

    store.applyDecodedAudioDuration(trackUrl, 50);
    expect(store.getSnapshot().audioDuration).toBe(212.5);
  });

  it('extrai mediaId real de URLs relativas ou absolutas do roteiro', () => {
    expect(extractMediaIdFromSrc('/api/media/stream/media-piano%20suave')).toBe('media-piano suave');
    expect(extractMediaIdFromSrc('http://127.0.0.1:4040/api/media/stream/audio-123?t=1')).toBe('audio-123');
    expect(extractMediaIdFromSrc('/invalid/path')).toBeNull();
  });

  it('stopAudio pausa e reinicia currentTime para 0 mantendo a faixa carregada', () => {
    const store = new MediaPlaybackStore();
    store.loadAndPlayAudio(sampleAudio, [sampleAudio, sampleAudioTwo]);
    store.seekAudioTo(45);
    expect(store.getSnapshot().audioCurrentTime).toBe(45);

    store.stopAudio();
    const snapshot = store.getSnapshot();
    expect(snapshot.isAudioPlaying).toBe(false);
    expect(snapshot.audioCurrentTime).toBe(0);
    expect(snapshot.currentTrack?.id).toBe('audio-preludio-1');
  });

  it('applyHydratedState carrega última faixa e preferências sem iniciar autoplay', () => {
    const store = new MediaPlaybackStore();
    const saved: MediaPlayerState = {
      lastAudioTrack: {
        id: 'audio-salvo',
        title: 'Trilha Salva',
        artist: 'Instrumental',
        durationSeconds: 300,
        url: 'http://localhost:4040/api/media/stream/audio-salvo',
        tags: [],
      },
      audioQueue: [],
      lastIntroVideo: {
        source: '/api/media/stream/video-1',
        title: 'Intro',
        loop: false,
      },
      repeatMode: 'one',
      shuffle: true,
      volume: 0.4,
      updatedAt: '2026-12-22T18:00:00.000Z',
    };

    store.applyHydratedState(saved);
    const snapshot = store.getSnapshot();
    expect(snapshot.currentTrack?.id).toBe('audio-salvo');
    expect(snapshot.audioDuration).toBe(300);
    expect(snapshot.isAudioPlaying).toBe(false);
    expect(snapshot.repeatMode).toBe('one');
    expect(snapshot.shuffle).toBe(true);
    expect(snapshot.audioVolume).toBe(0.4);
    expect(snapshot.lastIntroVideo?.source).toBe('/api/media/stream/video-1');
  });

  it('deriveUnifiedPlayerViewModel reflete duração/tempo reais do vídeo e respeita troca manual', () => {
    const store = new MediaPlaybackStore();
    store.loadAndPlayAudio(sampleAudio);
    const videoState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'MEDIA' as const,
      foreground: { ...INITIAL_SCREEN_STATE.foreground, title: 'Abertura' },
      background: {
        type: 'video' as const,
        source: '/api/media/stream/video-abertura',
        loop: false,
        muted: false,
      },
    };
    const snapshot = {
      ...store.getSnapshot(),
      videoStatus: {
        source: '/api/media/stream/video-abertura',
        isPlaying: true,
        currentTime: 12.5,
        duration: 95,
        volume: 0.8,
        muted: false,
        loop: false,
      },
    };

    const autoView = deriveUnifiedPlayerViewModel(videoState, snapshot, 'AUTO');
    expect(autoView.isVideoMode).toBe(true);
    expect(autoView.currentTime).toBe(12.5);
    expect(autoView.duration).toBe(95);

    const audioView = deriveUnifiedPlayerViewModel(videoState, snapshot, 'AUDIO');
    expect(audioView.isVideoMode).toBe(false);
    expect(audioView.title).toBe('Piano Suave');
  });
});
