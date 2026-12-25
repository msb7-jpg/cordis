import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { ObsClient } from '../obs-client';

describe('ObsClient (slices/automation/daemon)', () => {
  let mockServer: ReturnType<typeof Bun.serve>;
  let testPort = 0;

  async function waitForConnected(client: ObsClient, timeoutMs = 2000): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (!client.getStatus().connected && Date.now() < deadline) {
      await Bun.sleep(20);
    }
    if (!client.getStatus().connected) {
      throw new Error(`ObsClient não conectou dentro de ${timeoutMs}ms`);
    }
  }

  beforeAll(() => {
    // Cria servidor WebSocket simulando o OBS Studio v5
    mockServer = Bun.serve({
      port: 0,
      fetch(req, server) {
        if (server.upgrade(req, { data: undefined })) {
          return undefined;
        }
        return new Response('Mock OBS WebSocket', { status: 400 });
      },
      websocket: {
        open(ws) {
          // OpCode 0: Hello
          ws.send(
            JSON.stringify({
              op: 0,
              d: {
                obsWebSocketVersion: '5.1.0-mock',
                rpcVersion: 1,
              },
            }),
          );
        },
        message(ws, raw) {
          const msg = JSON.parse(String(raw));

          // OpCode 1: Identify -> responde Identified (Op 2)
          if (msg.op === 1) {
            ws.send(
              JSON.stringify({
                op: 2,
                d: { negotiatedRpcVersion: 1 },
              }),
            );
            return;
          }

          // OpCode 6: Request -> responde RequestResponse (Op 7)
          if (msg.op === 6) {
            const { requestId, requestType } = msg.d;

            if (requestType === 'SetCurrentProgramScene') {
              ws.send(
                JSON.stringify({
                  op: 7,
                  d: {
                    requestId,
                    requestType,
                    requestStatus: { result: true, code: 100 },
                    responseData: { sceneChanged: true },
                  },
                }),
              );
            } else if (requestType === 'SetCurrentPreviewScene') {
              ws.send(
                JSON.stringify({
                  op: 7,
                  d: {
                    requestId,
                    requestType,
                    requestStatus: { result: false, code: 600, comment: 'Cena não encontrada' },
                  },
                }),
              );
            }
          }
        },
      },
    });
    testPort = mockServer.port ?? 0;
  });

  afterAll(() => {
    mockServer?.stop(true);
  });

  it('conecta ao mock OBS Studio v5 e completa o handshake', async () => {
    const client = new ObsClient({
      host: 'localhost',
      port: testPort,
      autoReconnect: false,
    });

    try {
      client.connect();
      await waitForConnected(client);

      const status = client.getStatus();
      expect(status.connected).toBe(true);
      expect(status.port).toBe(testPort);
    } finally {
      client.dispose();
    }
  });

  it('envia comando SetCurrentProgramScene e recebe resposta com sucesso', async () => {
    const client = new ObsClient({
      host: 'localhost',
      port: testPort,
      autoReconnect: false,
    });

    try {
      client.connect();
      await waitForConnected(client);

      const response = await client.sendRequest<{ sceneChanged: boolean }>('SetCurrentProgramScene', {
        sceneName: 'Púlpito',
      });

      expect(response.sceneChanged).toBe(true);
    } finally {
      client.dispose();
    }
  });

  it('rejeita promise caso o OBS retorne erro de execução', async () => {
    const client = new ObsClient({
      host: 'localhost',
      port: testPort,
      autoReconnect: false,
    });

    try {
      client.connect();
      await waitForConnected(client);

      await expect(client.sendRequest('SetCurrentPreviewScene', {})).rejects.toThrow('Cena não encontrada');
    } finally {
      client.dispose();
    }
  });
});
