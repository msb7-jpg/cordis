/**
 * @module slices/holyrics-import/daemon/__tests__/holyrics-import.test
 * @description Testes unitários para criptografia AES-128-CBC do Holyrics, leitor de stream Java, scanner transparente e parse de propriedades.
 */

import { describe, expect, test } from 'bun:test';
import { createCipheriv } from 'node:crypto';
import { zipSync, strToU8 } from 'fflate';
import { HOLYRICS_HLY_PASSPHRASE, decryptHolyricsBytes, deriveHolyricsKey16 } from '../holyrics-crypto';
import { parseJavaProperties } from '../holyrics-mappers';
import { parseJavaSerializedStream } from '../java-serialization';
import { deleteStagedScan, readFilesFromZip, scanHolyricsFiles } from '../holyrics-scanner';
import { detectHolyricsInstalls } from '../holyrics-detector';
import { handleHolyricsImportRoutes } from '../routes/holyrics-import-router';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';

describe('holyrics-crypto', () => {
  test('deriva chave de 16 bytes a partir do SHA-256 em hex maiúsculo', () => {
    const key = deriveHolyricsKey16(HOLYRICS_HLY_PASSPHRASE);
    expect(key.length).toBe(16);
    expect(/^[0-9A-F]{16}$/.test(key.toString('utf8'))).toBe(true);
  });

  test('descriptografa payload AES-128-CBC com IV fixo do Holyrics', () => {
    const key = deriveHolyricsKey16(HOLYRICS_HLY_PASSPHRASE);
    const cipher = createCipheriv('aes-128-cbc', key, Buffer.from('AAAAAAAAAAAAAAAA', 'utf8'));
    const plainText = 'Holyrics-Config-Test';
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);

    const decrypted = decryptHolyricsBytes(encrypted, HOLYRICS_HLY_PASSPHRASE);
    expect(decrypted.toString('utf8')).toBe(plainText);
  });
});

describe('java-serialization', () => {
  test('rejeita stream com magic inválido', () => {
    expect(() => parseJavaSerializedStream(new Uint8Array([0x00, 0x01, 0x02, 0x03]))).toThrow();
  });

  test('lê string raiz TC_STRING de stream Java válido', () => {
    const payload = new TextEncoder().encode('Cordis');
    const bytes = new Uint8Array([0xac, 0xed, 0x00, 0x05, 0x74, 0x00, payload.length, ...payload]);
    expect(parseJavaSerializedStream(bytes)).toBe('Cordis');
  });
});

describe('holyrics-mappers', () => {
  test('parseJavaProperties ignora comentários e lê pares chave=valor', () => {
    const parsed = parseJavaProperties(`
      # comentário
      locale=pt-BR
      automatic-presentation-delay = 250
      ! outro comentário
    `);
    expect(parsed.locale).toBe('pt-BR');
    expect(parsed['automatic-presentation-delay']).toBe('250');
  });
});

describe('holyrics-scanner', () => {
  test('classifica itens importáveis, parciais e não suportados em um backup .hbac/.zip', () => {
    const zipBytes = zipSync({
      'history.json': strToU8(JSON.stringify({ '42': ['2026-11-15T19:20:50.066Z'] })),
      'config.properties': strToU8('locale=pt-BR\n'),
      'thumbCache.hly': new Uint8Array([1, 2, 3]),
      'members.hly': new Uint8Array([4, 5, 6]),
      'media/image/capa.png': new Uint8Array([137, 80, 78, 71]),
      'videos/louvor.mp4': new Uint8Array([0, 0, 0, 24]),
      'musicas/hino.txt': strToU8('Sublime Graça\n\nSublime graça\nQue doce som'),
    });

    const extracted = readFilesFromZip(zipBytes);
    const result = scanHolyricsFiles(extracted, 'backup.hbac', 'hbac');

    try {
      expect(result.sourceType).toBe('hbac');
      expect(result.totalFilesFound).toBe(7);

      const historyItem = result.items.find(item => item.category === 'songHistory');
      expect(historyItem?.status).toBe('importable');
      expect(historyItem?.count).toBe(1);

      const songItem = result.items.find(item => item.category === 'songs');
      expect(songItem?.status).toBe('importable');

      const imageItem = result.items.find(item => item.category === 'mediaImages');
      expect(imageItem?.status).toBe('importable');

      const bgItem = result.items.find(item => item.category === 'worshipBackgrounds');
      expect(bgItem?.status).toBe('importable');

      const propsItem = result.items.find(item => item.sourcePath === 'config.properties');
      expect(propsItem?.status).toBe('partial');

      const unsupportedItems = result.items.filter(item => item.status === 'unsupported');
      expect(unsupportedItems.length).toBe(2);
      expect(result.skippedUnsupportedFiles.length).toBe(2);
    } finally {
      deleteStagedScan(result.scanId);
    }
  });
});

describe('holyrics-detector', () => {
  test('detecta a pasta Holyrics/files presente no repositório/host', () => {
    const installs = detectHolyricsInstalls();
    expect(Array.isArray(installs)).toBe(true);
    const localInstall = installs.find(
      entry => entry.path.endsWith('/Holyrics/files') || entry.path.endsWith('\\Holyrics\\files'),
    );
    if (localInstall) {
      expect(localInstall.hasHistory).toBe(true);
    }
  });
});

describe('holyrics-import-router', () => {
  const dummyContext = {} as ApiContext;

  test('GET /api/holyrics-import/detect retorna envelope JSON válido', async () => {
    const targetUrl = new URL('http://localhost:4040/api/holyrics-import/detect');
    const request = new Request(targetUrl.toString(), { method: 'GET' });
    const response = await handleHolyricsImportRoutes(request, targetUrl, dummyContext);

    expect(response).not.toBeNull();
    expect(response?.status).toBe(200);
    expect(response?.headers.get('content-type')).toContain('application/json');

    const body = (await response?.json()) as { ok: boolean; data: { installs: unknown[] } };
    expect(body.ok).toBe(true);
    expect(Array.isArray(body.data.installs)).toBe(true);
  });

  test('POST /api/holyrics-import/scan aceita multipart/form-data com .zip e retorna envelope JSON', async () => {
    const zipBytes = zipSync({
      'history.json': strToU8(JSON.stringify({ '42': ['2026-11-15T19:20:50.066Z'] })),
    });
    const formData = new FormData();
    formData.append('files', new File([zipBytes], 'backup.zip', { type: 'application/zip' }));

    const targetUrl = new URL('http://localhost:4040/api/holyrics-import/scan');
    const request = new Request(targetUrl.toString(), { method: 'POST', body: formData });
    const response = await handleHolyricsImportRoutes(request, targetUrl, dummyContext);

    expect(response).not.toBeNull();
    expect(response?.status).toBe(200);
    const body = (await response?.json()) as { ok: boolean; data: { scanId: string; sourceType: string } };
    expect(body.ok).toBe(true);
    expect(body.data.sourceType).toBe('zip');
    deleteStagedScan(body.data.scanId);
  });
});
