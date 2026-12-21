import { describe, expect, it } from 'bun:test';
import { MediaPlaybackStore } from '../store/media-playback-store';
import type { MediaItem } from '../../contracts/media-contracts';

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
    expect(snapshot.currentTrack?.url).toBe('/api/media/stream/audio-preludio-1');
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
});
