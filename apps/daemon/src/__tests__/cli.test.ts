import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

describe('Cordis Headless CLI (apps/daemon/src/cli.ts)', () => {
  const cliPath = resolve(import.meta.dir, '../cli.ts');
  let mockDaemonServer: ReturnType<typeof Bun.serve>;
  let mockPort = 0;
  let mockCliEnabled = true;
  let mockOperatorCount = 1;
  const dispatchedTypes: string[] = [];

  beforeAll(() => {
    mockDaemonServer = Bun.serve({
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);

        if (url.pathname === '/api/cli/config') {
          return Response.json({
            ok: true,
            data: {
              config: { enabled: mockCliEnabled, autoStart: false },
              clientCounts: {
                total: mockOperatorCount,
                operator: mockOperatorCount,
                projector: 0,
                stage: 0,
                broadcast: 0,
              },
            },
          });
        }

        if (url.pathname === '/api/status') {
          return Response.json({
            ok: true,
            state: { mode: 'SONG', outputControl: { blackout: false, clearText: false, freeze: false } },
            clients: 1,
            songsCount: 42,
          });
        }

        if (url.pathname === '/api/fsm/dispatch' && req.method === 'POST') {
          const body = (await req.json()) as { command: { type: string } };
          dispatchedTypes.push(body.command.type);
          return Response.json({
            ok: true,
            data: { mode: 'SONG', foreground: { slideIndex: 1 } },
            clientCounts: { total: 1, operator: 1, projector: 0, stage: 0, broadcast: 0 },
          });
        }

        if (url.pathname === '/api/keymap') {
          return Response.json({
            ok: true,
            data: {
              version: 1,
              bindings: [{ id: 'nav-next', action: 'NAV_NEXT', combo: 'Space', description: 'Next slide' }],
            },
          });
        }

        if (url.pathname === '/api/media') {
          return Response.json({
            ok: true,
            data: [{ id: 'bg-loop-test', name: 'Loop de Teste', type: 'VIDEO' }],
          });
        }

        if (url.pathname === '/api/media/audio/playlists') {
          return Response.json({
            ok: true,
            data: [{ id: 'playlist-preludio', name: 'Prelúdio', tracks: [{ title: 'Piano Suave' }] }],
          });
        }

        if (url.pathname === '/api/automation' && req.method === 'GET') {
          return Response.json({
            ok: true,
            data: {
              graph: {
                enabled: true,
                flows: [{ id: 'flow-obs', name: 'Cena OBS Louvor', enabled: true }],
                nodes: [
                  {
                    id: 'node-trigger',
                    flowId: 'flow-obs',
                    kind: 'TRIGGER',
                    label: 'Troca de Slide',
                    triggerConfig: { type: 'ON_SLIDE_CHANGE' },
                  },
                ],
                edges: [],
              },
              obsStatus: { connected: true, host: 'localhost', port: 4455 },
            },
          });
        }

        if (url.pathname === '/api/automation/history' && req.method === 'GET') {
          return Response.json({
            ok: true,
            data: [
              {
                id: 'run-1',
                timestamp: 1700000000000,
                triggerType: 'ON_SLIDE_CHANGE',
                flowId: 'flow-obs',
                nodesExecuted: 1,
                status: 'success',
                details: 'OK',
                steps: [
                  {
                    nodeId: 'node-trigger',
                    kind: 'TRIGGER',
                    label: 'Troca de Slide',
                    status: 'success',
                    durationMs: 2,
                    summary: 'Disparado',
                  },
                ],
              },
            ],
          });
        }

        if (url.pathname === '/api/automation/test-trigger' && req.method === 'POST') {
          const body = (await req.json()) as { triggerType: string; flowId?: string };
          return Response.json({
            ok: true,
            message: `Executado ${body.flowId ?? 'todos'} (${body.triggerType})`,
            steps: [],
          });
        }

        if (url.pathname === '/api/remote/info' && req.method === 'GET') {
          return Response.json({
            ok: true,
            data: {
              lanIp: '192.168.1.10',
              port: 4040,
              preacherUrl: 'http://192.168.1.10:3000/remote/preacher?token=prc_test',
              operatorUrl: 'http://192.168.1.10:3000/remote/operator?token=opr_test',
              stageUrl: 'http://192.168.1.10:3000/stage',
            },
          });
        }

        return new Response('Not Found', { status: 404 });
      },
    });
    mockPort = mockDaemonServer.port ?? 0;
  });

  afterAll(() => {
    mockDaemonServer.stop();
  });

  function runCli(args: string[]): Promise<{ stdout: string; stderr: string; code: number }> {
    return new Promise(resolveResult => {
      const child = spawn('bun', [cliPath, ...args, '--url', `http://localhost:${mockPort}`]);
      let stdout = '';
      let stderr = '';

      child.stdout.on('data', data => {
        stdout += data.toString();
      });
      child.stderr.on('data', data => {
        stderr += data.toString();
      });
      child.on('close', code => {
        resolveResult({ stdout, stderr, code: code ?? 0 });
      });
    });
  }

  it('exibe ajuda detalhada com cordis --help quando CLI está ativa e operador conectado', async () => {
    mockCliEnabled = true;
    mockOperatorCount = 1;
    const { stdout, code } = await runCli(['--help']);
    expect(code).toBe(0);
    expect(stdout).toContain('Cordis CLI');
    expect(stdout).toContain('COMANDOS DIRETOS');
    expect(stdout).toContain('SUBCOMANDOS POR FATIA');
  });

  it('bloqueia cordis --help quando CLI está desativada ou janela do operador fechada', async () => {
    mockCliEnabled = false;
    mockOperatorCount = 1;
    const disabledRes = await runCli(['--help', '--json']);
    expect(disabledRes.code).toBe(1);
    expect(JSON.parse(disabledRes.stderr).code).toBe('CLI_DISABLED');

    mockCliEnabled = true;
    mockOperatorCount = 0;
    const closedRes = await runCli(['--help', '--json']);
    expect(closedRes.code).toBe(1);
    expect(JSON.parse(closedRes.stderr).code).toBe('OPERATOR_UI_CLOSED');

    mockCliEnabled = true;
    mockOperatorCount = 1;
  });

  it('despacha comando "next" via POST /api/fsm/dispatch', async () => {
    const { stdout, code } = await runCli(['next']);
    expect(code).toBe(0);
    expect(stdout).toContain('NAV_NEXT');
    expect(dispatchedTypes).toContain('NAV_NEXT');
  });

  it('despacha comando "blackout" com flag --json', async () => {
    const { stdout, code } = await runCli(['blackout', '--json']);
    expect(code).toBe(0);
    const json = JSON.parse(stdout);
    expect(json.ok).toBe(true);
    expect(dispatchedTypes).toContain('TOGGLE_OUTPUT_CONTROL');
    expect(json.warnings).toContain('NO_PROJECTOR_CONNECTED');
  });

  it('reporta erro claro DAEMON_UNREACHABLE quando o Cordis está fechado', async () => {
    const child = spawn('bun', [cliPath, 'status', '--json', '--url', 'http://127.0.0.1:4999']);
    let stderr = '';
    child.stderr.on('data', data => {
      stderr += data.toString();
    });
    const code = await new Promise<number>(resolveCode => {
      child.on('close', exitCode => resolveCode(exitCode ?? 1));
    });
    expect(code).toBe(1);
    const json = JSON.parse(stderr);
    expect(json.ok).toBe(false);
    expect(json.code).toBe('DAEMON_UNREACHABLE');
  });

  it('consulta telemetria com cordis status --json', async () => {
    const { stdout, code } = await runCli(['status', '--json']);
    expect(code).toBe(0);
    const json = JSON.parse(stdout);
    expect(json.ok).toBe(true);
    expect(json.state.mode).toBe('SONG');
    expect(json.songsCount).toBe(42);
  });

  it('lista atalhos com cordis keymap list --json', async () => {
    const { stdout, code } = await runCli(['keymap', 'list', '--json']);
    expect(code).toBe(0);
    const json = JSON.parse(stdout);
    expect(json.ok).toBe(true);
    expect(json.data.bindings.length).toBe(1);
    expect(json.data.bindings[0].action).toBe('NAV_NEXT');
  });

  it('lista mídias com cordis media list --json', async () => {
    const { stdout, code } = await runCli(['media', 'list', '--json']);
    expect(code).toBe(0);
    const json = JSON.parse(stdout);
    expect(json.ok).toBe(true);
    expect(json.data.length).toBe(1);
    expect(json.data[0].id).toBe('bg-loop-test');
  });

  it('lista playlists de áudio com cordis audio playlists --json', async () => {
    const { stdout, code } = await runCli(['audio', 'playlists', '--json']);
    expect(code).toBe(0);
    const json = JSON.parse(stdout);
    expect(json.ok).toBe(true);
    expect(json.data.length).toBe(1);
    expect(json.data[0].id).toBe('playlist-preludio');
  });

  it('lista fluxos de automação com cordis automation list --json', async () => {
    const { stdout, code } = await runCli(['automation', 'list', '--json']);
    expect(code).toBe(0);
    const json = JSON.parse(stdout);
    expect(json.ok).toBe(true);
    expect(json.data.length).toBe(1);
    expect(json.data[0].id).toBe('flow-obs');
    expect(json.data[0].nodesCount).toBe(1);
  });

  it('lista histórico de automação com cordis automation logs --json', async () => {
    const { stdout, code } = await runCli(['automation', 'logs', '--json']);
    expect(code).toBe(0);
    const json = JSON.parse(stdout);
    expect(json.ok).toBe(true);
    expect(json.data.length).toBe(1);
    expect(json.data[0].id).toBe('run-1');
  });

  it('executa fluxo de automação com cordis automation run --json', async () => {
    const { stdout, code } = await runCli(['automation', 'run', 'flow-obs', '--json']);
    expect(code).toBe(0);
    const json = JSON.parse(stdout);
    expect(json.ok).toBe(true);
    expect(json.message).toContain('flow-obs');
  });

  it('exibe URLs de acesso remoto com cordis remote info (texto e --json)', async () => {
    const textResult = await runCli(['remote', 'info']);
    expect(textResult.code).toBe(0);
    expect(textResult.stdout).toContain('http://192.168.1.10:3000/remote/preacher?token=prc_test');
    expect(textResult.stdout).toContain('http://192.168.1.10:3000/remote/operator?token=opr_test');
    expect(textResult.stdout).toContain('http://192.168.1.10:3000/stage');
    expect(textResult.stdout).not.toContain('undefined');

    const jsonResult = await runCli(['remote', 'info', '--json']);
    expect(jsonResult.code).toBe(0);
    const json = JSON.parse(jsonResult.stdout) as {
      ok: boolean;
      data: { preacherUrl: string; operatorUrl: string; stageUrl: string };
    };
    expect(json.ok).toBe(true);
    expect(json.data.preacherUrl).toBe('http://192.168.1.10:3000/remote/preacher?token=prc_test');
    expect(json.data.operatorUrl).toBe('http://192.168.1.10:3000/remote/operator?token=opr_test');
    expect(json.data.stageUrl).toBe('http://192.168.1.10:3000/stage');
  });

  it('falha com INVALID_RESPONSE quando servidor responde HTTP 200 em texto plano', async () => {
    const plainServer = Bun.serve({
      port: 0,
      fetch: () => new Response('Cordis Daemon Active', { status: 200 }),
    });
    try {
      const child = Bun.spawn(['bun', cliPath, 'status', '--json', '--url', `http://127.0.0.1:${plainServer.port}`], {
        stdout: 'pipe',
        stderr: 'pipe',
      });
      const [stderr, code] = await Promise.all([new Response(child.stderr).text(), child.exited]);
      expect(code).toBe(1);
      const json = JSON.parse(stderr) as { ok: boolean; code: string };
      expect(json.ok).toBe(false);
      expect(json.code).toBe('INVALID_RESPONSE');
    } finally {
      plainServer.stop(true);
    }
  });
});
