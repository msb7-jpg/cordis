import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_MEDIA_PLAYER_STATE, type MediaPlayerState } from '../../contracts/media-contracts';
import { MediaPlayerStateRepository } from '../media-player-state-repository';

describe('MediaPlayerStateRepository', () => {
  const tempDirs: string[] = [];

  function createTempStatePath(): string {
    const dir = mkdtempSync(join(tmpdir(), 'cordis-player-state-'));
    tempDirs.push(dir);
    return join(dir, 'data', 'media-player-state.json');
  }

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('retorna estado padrão quando arquivo ainda não existe', () => {
    const repo = new MediaPlayerStateRepository(createTempStatePath());
    expect(repo.load()).toEqual(DEFAULT_MEDIA_PLAYER_STATE);
  });

  it('persiste e recarrega estado validado com Zod v4 atomicamente', () => {
    const statePath = createTempStatePath();
    const repo = new MediaPlayerStateRepository(statePath);
    const payload: MediaPlayerState = {
      lastAudioTrack: {
        id: 'audio-1',
        title: 'Prelúdio',
        artist: 'Instrumental',
        durationSeconds: 180,
        url: 'http://localhost:4040/api/media/stream/audio-1',
        tags: ['pad'],
      },
      audioQueue: [
        {
          id: 'audio-1',
          title: 'Prelúdio',
          artist: 'Instrumental',
          durationSeconds: 180,
          url: 'http://localhost:4040/api/media/stream/audio-1',
          tags: ['pad'],
        },
      ],
      lastIntroVideo: {
        source: '/api/media/stream/video-intro',
        title: 'Contagem Regressiva',
        loop: false,
      },
      repeatMode: 'one',
      shuffle: true,
      volume: 0.65,
      updatedAt: '2026-12-22T18:00:00.000Z',
    };

    const saved = repo.save(payload);
    expect(saved).toEqual(payload);
    expect(existsSync(statePath)).toBe(true);
    expect(repo.load()).toEqual(payload);
  });

  it('retorna padrão seguro quando JSON em disco está corrompido ou inválido', () => {
    const statePath = createTempStatePath();
    const repo = new MediaPlayerStateRepository(statePath);
    repo.save(DEFAULT_MEDIA_PLAYER_STATE);
    writeFileSync(statePath, '{ invalid json', 'utf-8');

    expect(repo.load()).toEqual(DEFAULT_MEDIA_PLAYER_STATE);
  });
});
