import { describe, it, expect, afterAll, beforeAll } from 'bun:test';
import { join } from 'node:path';
import { existsSync, unlinkSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { MediaRepository } from '../media-repository';
import { DEFAULT_AUDIO_PLAYLISTS } from '../../contracts/media-contracts';

describe('MediaRepository (slices/media/daemon)', () => {
  const testPlaylistsPath = join(process.cwd(), 'slices/media/daemon/__tests__/test-media-playlists.json');
  const testMediaDir = join(process.cwd(), 'slices/media/daemon/__tests__/test-media-dir');

  beforeAll(() => {
    if (!existsSync(testMediaDir)) {
      mkdirSync(testMediaDir, { recursive: true });
    }
    // Cria arquivos legados na raiz para validar migração automática para images/, videos/, audios/
    writeFileSync(join(testMediaDir, 'background_loop.mp4'), 'mock-video-binary');
    writeFileSync(join(testMediaDir, 'cross_vector.png'), 'mock-image-binary');
    writeFileSync(join(testMediaDir, 'ambient_organ.mp3'), 'mock-audio-binary');
  });

  afterAll(() => {
    if (existsSync(testPlaylistsPath)) {
      unlinkSync(testPlaylistsPath);
    }
    if (existsSync(testMediaDir)) {
      rmSync(testMediaDir, { recursive: true, force: true });
    }
  });

  it('migra arquivos legados da raiz para subpastas isoladas e carrega mídias reais', () => {
    const repo = new MediaRepository(testPlaylistsPath, testMediaDir);
    const playlists = repo.listPlaylists();

    expect(playlists.length).toBe(DEFAULT_AUDIO_PLAYLISTS.length);
    expect(existsSync(testPlaylistsPath)).toBe(true);

    expect(existsSync(join(testMediaDir, 'background_loop.mp4'))).toBe(false);
    expect(existsSync(join(testMediaDir, 'videos', 'background_loop.mp4'))).toBe(true);
    expect(existsSync(join(testMediaDir, 'images', 'cross_vector.png'))).toBe(true);
    expect(existsSync(join(testMediaDir, 'audios', 'ambient_organ.mp3'))).toBe(true);

    const allMedia = repo.listMedia();
    expect(allMedia.length).toBe(3);
  });

  it('filtra mídias por tipo VIDEO e IMAGE', () => {
    const repo = new MediaRepository(testPlaylistsPath, testMediaDir);
    const videoItems = repo.listMedia({ type: 'VIDEO' });
    const imageItems = repo.listMedia({ type: 'IMAGE' });

    expect(videoItems.length).toBe(1);
    expect(videoItems.every(item => item.type === 'VIDEO')).toBe(true);

    expect(imageItems.length).toBe(1);
    expect(imageItems.every(item => item.type === 'IMAGE')).toBe(true);
  });

  it('filtra mídias por busca textual', () => {
    const repo = new MediaRepository(testPlaylistsPath, testMediaDir);
    const searchResults = repo.listMedia({ query: 'cross' });

    expect(searchResults.length).toBe(1);
    expect(searchResults[0]?.id).toBe('media-cross_vector');
  });

  it('isola pastas por categoria (images/, videos/, audios/) e suporta movimentação e exclusão em lote', () => {
    const repo = new MediaRepository(testPlaylistsPath, testMediaDir);
    repo.createFolder('Avisos Novembro', 'IMAGE');

    expect(repo.listFolders('IMAGE')).toContain('Avisos Novembro');
    expect(repo.listFolders('VIDEO')).not.toContain('Avisos Novembro');
    expect(repo.listFolders('AUDIO')).not.toContain('Avisos Novembro');

    const uploadedOne = repo.saveUploadedMedia('temp-one.png', new Uint8Array([1, 2, 3]), '', 'IMAGE');
    const uploadedTwo = repo.saveUploadedMedia('temp-two.png', new Uint8Array([4, 5, 6]), '', 'IMAGE');

    repo.moveMediaItems([uploadedOne.id, uploadedTwo.id], 'Avisos Novembro');
    const movedOne = repo.getMediaById(uploadedOne.id);
    const movedTwo = repo.getMediaById(uploadedTwo.id);
    expect(movedOne?.folder).toBe('Avisos Novembro');
    expect(movedTwo?.folder).toBe('Avisos Novembro');
    expect(existsSync(join(testMediaDir, 'images', 'Avisos Novembro', 'temp-one.png'))).toBe(true);

    const deletedCount = repo.deleteMediaItems([uploadedOne.id, uploadedTwo.id]);
    expect(deletedCount).toBe(2);
    expect(repo.getMediaById(uploadedOne.id)).toBeUndefined();
    expect(repo.getMediaById(uploadedTwo.id)).toBeUndefined();

    expect(repo.deleteFolder('Avisos Novembro', 'IMAGE')).toBe(true);
    expect(repo.listFolders('IMAGE')).not.toContain('Avisos Novembro');
  });

  it('adiciona faixa a uma playlist existente com persistência atômica', () => {
    const repo = new MediaRepository(testPlaylistsPath, testMediaDir);
    const targetPlaylistId = 'playlist-ambiente-1';
    repo.upsertPlaylist({
      id: targetPlaylistId,
      name: 'Ambiente Culto',
      repeatMode: 'all',
      shuffle: false,
      tracks: [],
    });

    const newTrack = {
      id: 'custom-track-cello',
      title: 'Solo de Violoncelo em Ré Maior',
      artist: 'Worship Ensemble',
      durationSeconds: 215,
      url: '/assets/audio/cello_re_maior.mp3',
      tags: ['cordas', 'clássico'],
    };

    const updated = repo.addTrackToPlaylist(targetPlaylistId, newTrack);
    expect(updated.tracks.some(track => track.id === 'custom-track-cello')).toBe(true);

    // Recarrega do disco para atestar a persistência
    const reloadedRepo = new MediaRepository(testPlaylistsPath, testMediaDir);
    const reloadedPlaylist = reloadedRepo.getPlaylistById(targetPlaylistId);
    expect(reloadedPlaylist?.tracks.some(track => track.id === 'custom-track-cello')).toBe(true);
  });

  it('gera ID determinístico consistente entre upload e rescan e impede colisão em renameMediaItem', () => {
    const repo = new MediaRepository(testPlaylistsPath, testMediaDir);
    const firstUpload = repo.saveUploadedMedia('banner-culto.png', Buffer.from('img-a'), 'culto', 'IMAGE');
    const secondUpload = repo.saveUploadedMedia('outro-banner.png', Buffer.from('img-b'), 'culto', 'IMAGE');

    const reloadedRepo = new MediaRepository(testPlaylistsPath, testMediaDir);
    expect(reloadedRepo.getMediaById(firstUpload.id)).toBeDefined();
    expect(reloadedRepo.getMediaById(secondUpload.id)).toBeDefined();

    // Renomear para nome já existente deve falhar sem sobrescrever
    expect(() => reloadedRepo.renameMediaItem(firstUpload.id, 'outro-banner')).toThrow();

    // Renomear para nome livre atualiza ID de forma determinística
    const renamed = reloadedRepo.renameMediaItem(firstUpload.id, 'banner-novo');
    expect(renamed).not.toBeNull();
    expect(renamed?.id).toBe('media-culto-banner-novo');
  });

  it('isola escopos MEDIA, WORSHIP_BG e BIBLE_BG com IDs sem colisão e copia mídia para fundos', () => {
    const repo = new MediaRepository(testPlaylistsPath, testMediaDir);
    const serviceImg = repo.saveUploadedMedia('shared.png', Buffer.from('svc'), '', 'IMAGE', 'MEDIA');
    const worshipBg = repo.saveUploadedMedia('shared.png', Buffer.from('wbg'), '', 'IMAGE', 'WORSHIP_BG');
    const bibleBg = repo.saveUploadedMedia('shared.png', Buffer.from('bbg'), '', 'IMAGE', 'BIBLE_BG');

    expect(serviceImg.scope).toBe('MEDIA');
    expect(worshipBg.scope).toBe('WORSHIP_BG');
    expect(bibleBg.scope).toBe('BIBLE_BG');
    expect(new Set([serviceImg.id, worshipBg.id, bibleBg.id]).size).toBe(3);

    expect(repo.listMedia({ scope: 'MEDIA' }).some(item => item.id === worshipBg.id)).toBe(false);
    expect(repo.listMedia({ scope: 'WORSHIP_BG' }).map(item => item.id)).toEqual([worshipBg.id]);
    expect(repo.listMedia({ scope: 'BIBLE_BG' }).map(item => item.id)).toEqual([bibleBg.id]);

    expect(() => repo.saveUploadedMedia('track.mp3', Buffer.from('aud'), '', 'AUDIO', 'WORSHIP_BG')).toThrow();

    const copied = repo.copyMediaToScope(serviceImg.id, 'BIBLE_BG');
    expect(copied).not.toBeNull();
    expect(copied?.scope).toBe('BIBLE_BG');
    expect(repo.listMedia({ scope: 'BIBLE_BG' }).some(item => item.id === copied?.id)).toBe(true);
  });
});
