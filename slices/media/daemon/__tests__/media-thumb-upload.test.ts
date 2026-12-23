import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import type { MediaItem } from '../../contracts/media-contracts';
import { handleMediaThumbRequest, handleMediaThumbUpload } from '../routes/media-stream-handlers';

describe('handleMediaThumbUpload', () => {
  const tempDirs: string[] = [];

  function setupContext() {
    const root = mkdtempSync(join(tmpdir(), 'cordis-thumb-'));
    tempDirs.push(root);
    const cacheDir = join(root, 'thumbs');
    const videoPath = join(root, 'sample.mp4');
    writeFileSync(videoPath, 'fake-video-data');

    const sampleItem: MediaItem = {
      id: 'media-sample-video',
      name: 'sample.mp4',
      type: 'VIDEO',
      scope: 'MEDIA',
      folder: '',
      path: videoPath,
      mimeType: 'video/mp4',
      sizeBytes: 15,
      tags: [],
    };

    const context = {
      thumbCacheDir: cacheDir,
      mediaRepo: {
        getMediaById: (id: string) => (id === sampleItem.id ? sampleItem : undefined),
      },
    } as ApiContext;

    return { context, sampleItem };
  }

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      if (existsSync(dir)) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('stores uploaded JPEG thumbnail and serves it on subsequent GET', async () => {
    const { context, sampleItem } = setupContext();
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

    const uploadReq = new Request(`http://127.0.0.1:4040/api/media/thumb/${sampleItem.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: fakeJpeg,
    });
    const uploadRes = await handleMediaThumbUpload(uploadReq, sampleItem.id, context);
    expect(uploadRes.status).toBe(200);

    const getRes = await handleMediaThumbRequest(sampleItem.id, context);
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('Content-Type')).toBe('image/jpeg');
    const servedBytes = new Uint8Array(await getRes.arrayBuffer());
    expect(Array.from(servedBytes)).toEqual(Array.from(fakeJpeg));
  });

  it('returns 404 for unknown media id', async () => {
    const { context } = setupContext();
    const req = new Request('http://127.0.0.1:4040/api/media/thumb/missing', {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: new Uint8Array([1, 2, 3]),
    });
    const res = await handleMediaThumbUpload(req, 'missing', context);
    expect(res.status).toBe(404);
  });

  it('returns 413 when payload exceeds 512 KB', async () => {
    const { context, sampleItem } = setupContext();
    const oversized = new Uint8Array(512 * 1024 + 1);
    const req = new Request(`http://127.0.0.1:4040/api/media/thumb/${sampleItem.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: oversized,
    });
    const res = await handleMediaThumbUpload(req, sampleItem.id, context);
    expect(res.status).toBe(413);
  });

  it('returns 415 for unsupported MIME type', async () => {
    const { context, sampleItem } = setupContext();
    const req = new Request(`http://127.0.0.1:4040/api/media/thumb/${sampleItem.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'not-an-image',
    });
    const res = await handleMediaThumbUpload(req, sampleItem.id, context);
    expect(res.status).toBe(415);
  });
});
