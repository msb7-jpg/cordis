import { describe, expect, test } from 'bun:test';
import { LumikitClient, lumikitContrastText, lumikitRgbToHex } from '../lumikit-client';

function makeMockLumikitServer(
  handler: (path: string) => { body: string | Uint8Array; status?: number; contentType?: string },
) {
  const server = Bun.serve({
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      const reply = handler(url.pathname);
      const responseBody = reply.body instanceof Uint8Array ? Buffer.from(reply.body) : reply.body;
      return new Response(responseBody, {
        status: reply.status ?? 200,
        headers: { 'Content-Type': reply.contentType ?? 'application/json; charset=windows-1252' },
      });
    },
  });
  return server;
}

describe('LumikitClient', () => {
  test('converte RGB para hex e calcula contraste compatível com Lumikit SHOW RC', () => {
    expect(lumikitRgbToHex({ r: 10, g: 160, b: 255 })).toBe('#0aa0ff');
    expect(lumikitContrastText({ r: 255, g: 255, b: 255 })).toBe('#000');
    expect(lumikitContrastText({ r: 15, g: 20, b: 30 })).toBe('#fff');
  });

  test('testConnection lê status do show, blackout e cena ativa', async () => {
    const server = makeMockLumikitServer(path => {
      if (path === '/services/show_get_status') {
        return {
          body: JSON.stringify({
            data: [
              {
                showname: 'Culto Domingo',
                locked: 'false',
                blackout: 'true',
                activeScene: { activePage: '0', activeScene: '2' },
              },
            ],
          }),
        };
      }
      if (path === '/services/edmx_get_scenes_status/0') {
        return {
          body: JSON.stringify({ data: [{ name: 'Abertura' }, { name: '' }, { name: 'Louvor' }] }),
        };
      }
      return { body: JSON.stringify({ data: ['ERROR'] }), status: 404 };
    });

    try {
      const result = await LumikitClient.testConnection({ host: '127.0.0.1', port: server.port ?? 0 }, 1500);
      expect(result.ok).toBe(true);
      expect(result.showName).toBe('Culto Domingo');
      expect(result.locked).toBe(false);
      expect(result.blackout).toBe(true);
      expect(result.sceneCount).toBe(3);
      expect(result.namedSceneCount).toBe(2);
      expect(result.activeScene).toEqual({ activePage: 0, activeScene: 2 });
    } finally {
      server.stop(true);
    }
  });

  test('getScenes decodifica windows-1252, RGB numérico/string, ícones RLE e blackout', async () => {
    const server = makeMockLumikitServer(path => {
      if (path === '/services/edmx_get_scenes_status/0') {
        // "Louvor" + "Oraç" in windows-1252 (0xe7 = ç, 0xe3 = ã)
        const json = '{"data":[{"name":"Louvor","color":{"r":0,"g":"128","b":255}},{"name":"Oração"}]}';
        const bytes = new Uint8Array(json.length);
        for (let index = 0; index < json.length; index += 1) {
          bytes[index] = json.charCodeAt(index) & 0xff;
        }
        return { body: bytes };
      }
      if (path === '/services/edmx_get_active_scene') {
        return { body: JSON.stringify({ data: [{ activePage: '0', activeScene: '0' }] }) };
      }
      if (path === '/services/main_is_blackout_on') {
        return { body: JSON.stringify({ data: [{ blackout: 'false' }] }) };
      }
      if (path === '/services/edmx_get_icons/0/0/2') {
        return { body: JSON.stringify({ data: [{ icons: [{ id: 0, on: 'X2A2' }] }] }) };
      }
      return { body: JSON.stringify({ data: [{ icons: [] }] }) };
    });

    try {
      const client = new LumikitClient({ host: '127.0.0.1', port: server.port ?? 0 });
      const payload = await client.getScenes(0, 1500);
      expect(payload.blackout).toBe(false);
      expect(payload.scenes).toHaveLength(2);
      expect(payload.scenes[0]).toMatchObject({
        page: 0,
        scene: 0,
        name: 'Louvor',
        hexColor: '#0080ff',
        iconRle: 'X2A2',
        active: true,
      });
      expect(payload.scenes[1]?.name).toBe('Oração');
      expect(payload.scenes[1]?.hexColor).toBeUndefined();
    } finally {
      server.stop(true);
    }
  });

  test('changeScene e setBlackout chamam os endpoints corretos e validam erro/bloqueio', async () => {
    const requestedPaths: string[] = [];
    const server = makeMockLumikitServer(path => {
      requestedPaths.push(path);
      if (path === '/services/edmx_change_scene/0/3') {
        return { body: JSON.stringify({ data: ['OK'] }) };
      }
      if (path === '/services/main_set_blackout_on') {
        return { body: JSON.stringify({ data: ['OK'] }) };
      }
      if (path === '/services/main_set_blackout_off') {
        return { body: JSON.stringify({ data: [{ locked: 'true' }] }) };
      }
      return { body: JSON.stringify({ data: ['ERROR'] }) };
    });

    try {
      const client = new LumikitClient({ host: '127.0.0.1', port: server.port ?? 0 });
      await client.changeScene(0, 3, 1500);
      const blackoutOn = await client.setBlackout(true, 1500);
      expect(blackoutOn.blackout).toBe(true);
      await expect(client.setBlackout(false, 1500)).rejects.toThrow('bloqueado');
      await expect(client.changeScene(1, 0, 1500)).rejects.toThrow('ERROR');
      expect(requestedPaths).toEqual([
        '/services/edmx_change_scene/0/3',
        '/services/main_set_blackout_on',
        '/services/main_set_blackout_off',
        '/services/edmx_change_scene/1/0',
      ]);
    } finally {
      server.stop(true);
    }
  });
});
