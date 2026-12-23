import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../context';
import { handleStaticAssets } from '../static-server';

describe('handleStaticAssets', () => {
  const tempDirs: string[] = [];

  function setupFixtures() {
    const root = mkdtempSync(join(tmpdir(), 'cordis-static-'));
    tempDirs.push(root);
    const uiDir = join(root, 'ui');
    const broadcastDir = join(root, 'broadcast');
    mkdirSync(join(uiDir, 'assets'), { recursive: true });
    mkdirSync(join(broadcastDir, 'assets'), { recursive: true });

    writeFileSync(join(uiDir, 'index.html'), '<h1>Cordis UI</h1>');
    writeFileSync(join(uiDir, 'assets', 'app.js'), 'console.log("ui")');
    writeFileSync(join(broadcastDir, 'index.html'), '<h1>Broadcast</h1>');
    writeFileSync(join(broadcastDir, 'assets', 'overlay.js'), 'console.log("bc")');
    writeFileSync(join(root, 'secret.txt'), 'top-secret');

    const context = {
      uiDistDir: uiDir,
      broadcastDistDir: broadcastDir,
    } as ApiContext;

    return { context };
  }

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      if (existsSync(dir)) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('serves UI index.html for SPA routes with no-cache', async () => {
    const { context } = setupFixtures();
    for (const route of ['/', '/projector', '/stage', '/remote/preacher']) {
      const url = new URL(`http://127.0.0.1:4040${route}`);
      const res = handleStaticAssets(new Request(url), url, context);
      expect(res).not.toBeNull();
      expect(res?.status).toBe(200);
      expect(res?.headers.get('Cache-Control')).toBe('no-cache, must-revalidate');
      expect(await res?.text()).toBe('<h1>Cordis UI</h1>');
    }
  });

  it('serves hashed assets with immutable caching', async () => {
    const { context } = setupFixtures();
    const url = new URL('http://127.0.0.1:4040/assets/app.js');
    const res = handleStaticAssets(new Request(url), url, context);
    expect(res?.status).toBe(200);
    expect(res?.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(await res?.text()).toBe('console.log("ui")');
  });

  it('redirects /broadcast to /broadcast/ and serves broadcast assets', async () => {
    const { context } = setupFixtures();
    const redirectUrl = new URL('http://127.0.0.1:4040/broadcast');
    const redirectRes = handleStaticAssets(new Request(redirectUrl), redirectUrl, context);
    expect(redirectRes?.status).toBe(302);
    expect(redirectRes?.headers.get('Location')).toBe('/broadcast/');

    const indexUrl = new URL('http://127.0.0.1:4040/broadcast/');
    const indexRes = handleStaticAssets(new Request(indexUrl), indexUrl, context);
    expect(indexRes?.status).toBe(200);
    expect(await indexRes?.text()).toBe('<h1>Broadcast</h1>');
  });

  it('ignores /api/, /ws, and non-GET/HEAD requests', () => {
    const { context } = setupFixtures();
    const apiUrl = new URL('http://127.0.0.1:4040/api/songs');
    const wsUrl = new URL('http://127.0.0.1:4040/ws');
    const rootUrl = new URL('http://127.0.0.1:4040/');

    expect(handleStaticAssets(new Request(apiUrl), apiUrl, context)).toBeNull();
    expect(handleStaticAssets(new Request(wsUrl), wsUrl, context)).toBeNull();
    expect(handleStaticAssets(new Request(rootUrl, { method: 'POST' }), rootUrl, context)).toBeNull();
  });

  it('blocks path traversal attempts', () => {
    const { context } = setupFixtures();
    const rawTraversalUrl = { pathname: '/%2e%2e/secret.txt' } as URL;
    const rawRes = handleStaticAssets(new Request('http://127.0.0.1:4040/'), rawTraversalUrl, context);
    expect(rawRes?.status).toBe(403);

    const normalizedUrl = new URL('http://127.0.0.1:4040/%2e%2e/secret.txt');
    const normalizedRes = handleStaticAssets(new Request(normalizedUrl), normalizedUrl, context);
    expect(normalizedRes?.status).toBe(404);
  });
});
