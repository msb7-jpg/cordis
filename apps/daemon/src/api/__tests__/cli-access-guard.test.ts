import { describe, expect, it } from 'bun:test';
import type { Server } from 'bun';
import { CliErrorCode, type CliConfig } from '@slices/navigation/contracts/cli-contracts';
import type { CliConfigRepository } from '@slices/navigation/daemon/cli-config-repository';
import type { RemoteAuthManager } from '@slices/remote';
import type { ApiContext } from '../context';
import {
  OPERATOR_SESSION_HEADER,
  REMOTE_TOKEN_HEADER,
  authorizeCliMutation,
  authorizeSharedMutation,
  requireLoopbackAccess,
} from '../cli-access-guard';

function createMockServer(remoteIp: string): Server<unknown> {
  return {
    requestIP: () => ({ address: remoteIp, family: 'IPv4', port: 51234 }),
  } as unknown as Server<unknown>;
}

function createMockCliRepo(enabled: boolean): CliConfigRepository {
  return {
    getConfig: () => ({ enabled }),
    saveConfig: (next: CliConfig) => next,
  } as unknown as CliConfigRepository;
}

function createMockContext(overrides: Partial<ApiContext> = {}): ApiContext {
  return {
    cliConfigRepo: createMockCliRepo(false),
    getClientCounts: () => ({ total: 0, operator: 0, projector: 0, stage: 0, broadcast: 0 }),
    operatorSessionNonce: 'secret-ui-nonce',
    ...overrides,
  } as unknown as ApiContext;
}

describe('cli-access-guard', () => {
  it('bloqueia acesso administrativo fora de loopback', async () => {
    const request = new Request('http://192.168.1.50:4040/api/cli/config');
    const response = requireLoopbackAccess(request, createMockServer('192.168.1.20'));
    expect(response?.status).toBe(403);
    const json = await response?.json();
    expect(json.code).toBe(CliErrorCode.LOOPBACK_ONLY);
  });

  it('bloqueia mutação da CLI quando origem não é loopback', async () => {
    const request = new Request('http://192.168.1.50:4040/api/fsm/dispatch', { method: 'POST' });
    const response = authorizeCliMutation(
      request,
      createMockServer('192.168.1.20'),
      createMockContext({
        cliConfigRepo: createMockCliRepo(true),
        getClientCounts: () => ({ total: 1, operator: 1, projector: 1, stage: 0, broadcast: 0 }),
      }),
    );
    expect(response?.status).toBe(403);
    const json = await response?.json();
    expect(json.code).toBe(CliErrorCode.LOOPBACK_ONLY);
  });

  it('bloqueia mutação da CLI quando CLI está desativada (opt-in)', async () => {
    const request = new Request('http://127.0.0.1:4040/api/fsm/dispatch', { method: 'POST' });
    const response = authorizeCliMutation(request, createMockServer('127.0.0.1'), createMockContext());
    expect(response?.status).toBe(403);
    const json = await response?.json();
    expect(json.code).toBe(CliErrorCode.CLI_DISABLED);
  });

  it('bloqueia mutação da CLI quando janela do operador está fechada', async () => {
    const request = new Request('http://127.0.0.1:4040/api/fsm/dispatch', { method: 'POST' });
    const response = authorizeCliMutation(
      request,
      createMockServer('127.0.0.1'),
      createMockContext({
        cliConfigRepo: createMockCliRepo(true),
        getClientCounts: () => ({ total: 1, operator: 0, projector: 1, stage: 0, broadcast: 0 }),
      }),
    );
    expect(response?.status).toBe(403);
    const json = await response?.json();
    expect(json.code).toBe(CliErrorCode.OPERATOR_UI_CLOSED);
  });

  it('permite mutação da CLI em loopback quando habilitada e operador conectado', () => {
    const request = new Request('http://127.0.0.1:4040/api/fsm/dispatch', { method: 'POST' });
    const response = authorizeCliMutation(
      request,
      createMockServer('127.0.0.1'),
      createMockContext({
        cliConfigRepo: createMockCliRepo(true),
        getClientCounts: () => ({ total: 1, operator: 1, projector: 0, stage: 0, broadcast: 0 }),
      }),
    );
    expect(response).toBeNull();
  });

  it('permite mutação compartilhada pela UI com nonce WS mesmo com CLI desativada', () => {
    const request = new Request('http://127.0.0.1:4040/api/stage/alert', {
      method: 'POST',
      headers: { [OPERATOR_SESSION_HEADER]: 'secret-ui-nonce' },
    });
    const response = authorizeSharedMutation(request, createMockServer('127.0.0.1'), createMockContext());
    expect(response).toBeNull();
  });

  it('permite mutação compartilhada via token remoto de operador mesmo fora de loopback', () => {
    const request = new Request('http://192.168.1.50:4040/api/stage/alert', {
      method: 'POST',
      headers: { [REMOTE_TOKEN_HEADER]: 'opr-valid' },
    });
    const response = authorizeSharedMutation(
      request,
      createMockServer('192.168.1.25'),
      createMockContext({
        remoteAuth: {
          verifyToken: (token: string) =>
            token === 'opr-valid'
              ? { valid: true, role: 'operator', enabled: true }
              : { valid: false, role: null, enabled: true },
        } as unknown as RemoteAuthManager,
      }),
    );
    expect(response).toBeNull();
  });

  it('aceita endereços IPv6 de loopback (::1 e ::ffff:127.0.0.1)', () => {
    for (const loopbackIp of ['::1', '::ffff:127.0.0.1']) {
      const request = new Request('http://localhost:4040/api/cli/config');
      expect(requireLoopbackAccess(request, createMockServer(loopbackIp))).toBeNull();
    }
  });

  it('rejeita nonce com tamanho diferente/vazio e token remoto de role preacher', async () => {
    const shortNonceReq = new Request('http://127.0.0.1:4040/api/stage/alert', {
      method: 'POST',
      headers: { [OPERATOR_SESSION_HEADER]: 'short' },
    });
    const shortNonceRes = authorizeSharedMutation(shortNonceReq, createMockServer('127.0.0.1'), createMockContext());
    expect(shortNonceRes?.status).toBe(403);
    const shortNonceJson = await shortNonceRes?.json();
    expect(shortNonceJson?.code).toBe(CliErrorCode.UI_SESSION_INVALID);

    const noSessionReq = new Request('http://127.0.0.1:4040/api/stage/alert', {
      method: 'POST',
    });
    const noSessionRes = authorizeSharedMutation(noSessionReq, createMockServer('127.0.0.1'), createMockContext());
    expect(noSessionRes?.status).toBe(403);
    const noSessionJson = await noSessionRes?.json();
    expect(noSessionJson?.code).toBe(CliErrorCode.CLI_DISABLED);

    const preacherReq = new Request('http://192.168.1.50:4040/api/stage/alert', {
      method: 'POST',
      headers: { [REMOTE_TOKEN_HEADER]: 'prc-valid' },
    });
    const preacherRes = authorizeSharedMutation(
      preacherReq,
      createMockServer('192.168.1.25'),
      createMockContext({
        remoteAuth: {
          verifyToken: () => ({ valid: true, role: 'preacher', enabled: true }),
        } as unknown as RemoteAuthManager,
      }),
    );
    expect(preacherRes?.status).toBe(403);
    const preacherJson = await preacherRes?.json();
    expect(preacherJson?.code).toBe(CliErrorCode.LOOPBACK_ONLY);
  });

  it('falha fechado quando request.url é inválida e requestIP está ausente', async () => {
    const brokenReq = { url: 'not-a-valid-url', headers: new Headers() } as unknown as Request;
    const response = requireLoopbackAccess(brokenReq);
    expect(response?.status).toBe(403);
    const json = await response?.json();
    expect(json?.code).toBe(CliErrorCode.LOOPBACK_ONLY);
  });
});
