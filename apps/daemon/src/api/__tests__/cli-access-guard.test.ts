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
});
