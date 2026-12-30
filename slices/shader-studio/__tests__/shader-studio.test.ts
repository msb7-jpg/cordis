/**
 * @module slices/shader-studio/__tests__/shader-studio.test
 * @description Testes happy/sad/edge para contratos, conversão de cores e rota REST de exportação `.webm`.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../../../apps/daemon/src/api/context';
import { SaveWebmPayloadSchema } from '../contracts/shader-studio-contracts';
import { handleShaderStudioRoutes } from '../daemon/routes/shader-studio-router';
import { hexToNormalizedRgb, normalizedRgbToHex, SHADER_PRESETS } from '../ui/engine/shader-presets';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cordis-shader-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  }
});

describe('Shader Studio presets & color helpers', () => {
  it('contém os 18 presets com IDs únicos e cores normalizadas em [0..1]', () => {
    const ids = new Set(SHADER_PRESETS.map(preset => preset.id));
    expect(SHADER_PRESETS.length).toBe(18);
    expect(ids.size).toBe(18);
    for (const preset of SHADER_PRESETS) {
      for (const channel of [...preset.colorPrimary, ...preset.colorSecondary, ...preset.colorBase]) {
        expect(channel).toBeGreaterThanOrEqual(0);
        expect(channel).toBeLessThanOrEqual(1);
      }
    }
  });

  it('converte RGB normalizado para HEX e vice-versa (happy + clamping edge)', () => {
    expect(normalizedRgbToHex([0, 0.5, 1])).toBe('#0080ff');
    expect(normalizedRgbToHex([-1, 0, 2])).toBe('#0000ff');
    expect(hexToNormalizedRgb('#ff0080')).toEqual([1, 0, 128 / 255]);
    expect(hexToNormalizedRgb('invalid')).toEqual([0.5, 0.5, 0.5]);
  });
});

describe('SaveWebmPayloadSchema & handleShaderStudioRoutes', () => {
  it('valida payload válido e rejeita payload vazio ou escopo inválido', () => {
    expect(
      SaveWebmPayloadSchema.safeParse({
        filename: 'aurora.webm',
        scope: 'WORSHIP_BG',
        videoBase64: 'YWJj',
      }).success,
    ).toBe(true);
    expect(SaveWebmPayloadSchema.safeParse({ filename: '', videoBase64: 'YWJj' }).success).toBe(false);
    expect(SaveWebmPayloadSchema.safeParse({ filename: 'x', scope: 'INVALID', videoBase64: 'YWJj' }).success).toBe(
      false,
    );
  });

  it('retorna null para rota ou método diferente', async () => {
    const req = new Request('http://localhost/api/shader-studio/save-webm', { method: 'GET' });
    const res = await handleShaderStudioRoutes(req, new URL(req.url), {} as ApiContext);
    expect(res).toBeNull();
  });

  it('retorna 400 para JSON inválido ou incompleto', async () => {
    const req = new Request('http://localhost/api/shader-studio/save-webm', {
      method: 'POST',
      body: JSON.stringify({ filename: 'a' }),
    });
    const res = await handleShaderStudioRoutes(req, new URL(req.url), {} as ApiContext);
    expect(res?.status).toBe(400);
  });

  it('retorna 500 quando mediaRepo não está inicializado', async () => {
    const req = new Request('http://localhost/api/shader-studio/save-webm', {
      method: 'POST',
      body: JSON.stringify({ filename: 'teste', scope: 'WORSHIP_BG', videoBase64: 'YWJj' }),
    });
    const res = await handleShaderStudioRoutes(req, new URL(req.url), {} as ApiContext);
    expect(res?.status).toBe(500);
  });

  it('salva arquivo sanitizando path traversal e reescaneia biblioteca (happy + edge)', async () => {
    const targetDir = createTempDir();
    let scanned = false;
    const fakeMediaRepo = {
      getMediaDirectory: () => targetDir,
      scanMediaDirectory: () => {
        scanned = true;
      },
      listMedia: () => [{ name: 'evil-file.webm', path: join(targetDir, 'evil-file.webm') }],
    };

    const req = new Request('http://localhost/api/shader-studio/save-webm', {
      method: 'POST',
      body: JSON.stringify({
        filename: '../../evil file!!.webm',
        scope: 'BIBLE_BG',
        videoBase64: Buffer.from('webm-bytes').toString('base64'),
      }),
    });
    const res = await handleShaderStudioRoutes(req, new URL(req.url), {
      mediaRepo: fakeMediaRepo,
    } as unknown as ApiContext);

    expect(res?.status).toBe(201);
    expect(scanned).toBe(true);
    const savedPath = join(targetDir, 'evil-file.webm');
    expect(existsSync(savedPath)).toBe(true);
    expect(readFileSync(savedPath, 'utf-8')).toBe('webm-bytes');
  });
});
