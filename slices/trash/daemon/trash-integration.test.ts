/**
 * @module slices/trash/daemon/trash-integration.test
 * @description Testes de integração entre exclusão de mídia/pastas e restauração via Lixeira (`/api/trash/*`).
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../../../apps/daemon/src/api/context';
import { MediaRepository } from '../../media/daemon/media-repository';
import { handleMediaRoutes } from '../../media/daemon/routes/media-router';
import { handleTrashRoutes } from './routes/trash-router';
import { TrashRepository } from './trash-repository';

const tempDirs: string[] = [];

function setupRepositories() {
  const dataDir = mkdtempSync(join(tmpdir(), 'cordis-trash-int-'));
  tempDirs.push(dataDir);
  const mediaDir = join(dataDir, 'assets', 'media');
  const playlistsPath = join(dataDir, 'media-playlists.json');
  const mediaRepo = new MediaRepository(playlistsPath, mediaDir);
  const trashRepo = new TrashRepository(dataDir);
  const context = { mediaRepo, trashRepo } as unknown as ApiContext;
  return { dataDir, mediaDir, mediaRepo, trashRepo, context };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  }
});

describe('Media delete -> Trash -> Restore integration', () => {
  it('records deleted IMAGE, VIDEO, and AUDIO files and restores them into mediaRepo', async () => {
    const { mediaRepo, trashRepo, context } = setupRepositories();
    const samples = [
      { filename: 'banner.png', content: 'img-bytes', type: 'IMAGE' as const },
      { filename: 'loop.mp4', content: 'vid-bytes', type: 'VIDEO' as const },
      { filename: 'pad.mp3', content: 'aud-bytes', type: 'AUDIO' as const },
    ];

    for (const sample of samples) {
      const saved = mediaRepo.saveUploadedMedia(sample.filename, Buffer.from(sample.content), '', sample.type, 'MEDIA');
      const deleteUrl = new URL(`http://localhost/api/media/${encodeURIComponent(saved.id)}`);
      const deleteResponse = await handleMediaRoutes(new Request(deleteUrl, { method: 'DELETE' }), deleteUrl, context);
      expect(deleteResponse?.status).toBe(200);
      expect(existsSync(saved.path)).toBe(false);
    }

    const trashed = trashRepo.list();
    expect(trashed).toHaveLength(3);
    expect(trashed.map(entry => entry.name).sort()).toEqual(['banner', 'loop', 'pad']);

    for (const entry of trashed) {
      const restoreUrl = new URL(`http://localhost/api/trash/${encodeURIComponent(entry.id)}/restore`);
      const restoreResponse = await handleTrashRoutes(new Request(restoreUrl, { method: 'POST' }), restoreUrl, context);
      expect(restoreResponse?.status).toBe(200);
    }

    expect(trashRepo.list()).toHaveLength(0);
    for (const sample of samples) {
      const expectedName = sample.filename.replace(/\.[^.]+$/, '');
      const found = mediaRepo.listMedia({ type: sample.type, scope: 'MEDIA' }).find(item => item.name === expectedName);
      expect(found).toBeDefined();
      expect(found && readFileSync(found.path, 'utf-8')).toBe(sample.content);
    }
  });

  it('records every file on batch delete and folder delete', async () => {
    const { mediaDir, mediaRepo, trashRepo, context } = setupRepositories();
    const first = mediaRepo.saveUploadedMedia('one.png', Buffer.from('1'), '', 'IMAGE', 'MEDIA');
    const second = mediaRepo.saveUploadedMedia('two.png', Buffer.from('2'), '', 'IMAGE', 'MEDIA');

    const batchUrl = new URL('http://localhost/api/media/delete-batch');
    const batchRes = await handleMediaRoutes(
      new Request(batchUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ itemIds: [first.id, second.id] }),
      }),
      batchUrl,
      context,
    );
    expect(batchRes?.status).toBe(200);
    expect(trashRepo.list()).toHaveLength(2);

    const subDir = join(mediaDir, 'images', 'temp-folder');
    mkdirSync(subDir, { recursive: true });
    writeFileSync(join(subDir, 'inside.png'), 'inside', 'utf-8');
    mediaRepo.scanMediaDirectory(true);

    const folderUrl = new URL('http://localhost/api/media/folders?path=temp-folder&type=IMAGE');
    const folderRes = await handleMediaRoutes(new Request(folderUrl, { method: 'DELETE' }), folderUrl, context);
    expect(folderRes?.status).toBe(200);
    expect(trashRepo.list().some(entry => entry.name === 'inside.png')).toBe(true);
  });

  it('returns 500 JSON when trashRepo is missing from ApiContext', async () => {
    const trashUrl = new URL('http://localhost/api/trash');
    const response = await handleTrashRoutes(new Request(trashUrl), trashUrl, {} as ApiContext);
    expect(response?.status).toBe(500);
  });
});
