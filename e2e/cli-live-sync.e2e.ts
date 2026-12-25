import { expect, test } from '@playwright/test';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI_PATH = fileURLToPath(new URL('../apps/daemon/src/cli.ts', import.meta.url));
const DAEMON_URL = 'http://127.0.0.1:4040';

function runCli(args: string[]): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise(resolveResult => {
    const child = spawn('bun', [CLI_PATH, ...args, '--url', DAEMON_URL], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    child.stdout.on('data', chunk => {
      stdoutChunks.push(Buffer.from(chunk));
    });
    child.stderr.on('data', chunk => {
      stderrChunks.push(Buffer.from(chunk));
    });
    child.on('close', exitCode => {
      resolveResult({
        stdout: Buffer.concat(stdoutChunks).toString('utf-8'),
        stderr: Buffer.concat(stderrChunks).toString('utf-8'),
        code: exitCode ?? 1,
      });
    });
  });
}

test.describe('CLI ↔ Operator UI Live Sync', () => {
  test('toggles Blackout via CLI in real time and blocks CLI when disabled', async ({ page, request }) => {
    const configRes = await request.get(`${DAEMON_URL}/api/cli/config`);
    expect(configRes.ok()).toBe(true);
    const originalBody = (await configRes.json()) as { data: { config: { enabled: boolean; autoStart: boolean } } };
    const originalConfig = originalBody.data.config;
    const statusRes = await request.get(`${DAEMON_URL}/api/status`);
    const initialBlackout = ((await statusRes.json()) as { state: { outputControl: { blackout: boolean } } }).state
      .outputControl.blackout;

    try {
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Blackout', exact: true })).toBeVisible({ timeout: 10000 });
      const statusBarBlackout = page.getByTestId('output-monitor-status-bar').getByText('Blackout ativo');

      // Normalize to blackout off before toggling via CLI
      if (initialBlackout) {
        await request.put(`${DAEMON_URL}/api/cli/config`, { data: { enabled: true } });
        expect((await runCli(['blackout', '--json'])).code).toBe(0);
        await expect(statusBarBlackout).toHaveCount(0, { timeout: 5000 });
      }

      // Ensure CLI starts disabled and fails with pure JSON stderr even under FORCE_COLOR
      await request.put(`${DAEMON_URL}/api/cli/config`, { data: { enabled: false } });
      const blocked = await runCli(['blackout', '--json']);
      expect(blocked.code).toBe(1);
      expect(JSON.parse(blocked.stderr).code).toBe('CLI_DISABLED');

      // Enable CLI and toggle Blackout live from terminal -> UI updates over WebSocket
      await request.put(`${DAEMON_URL}/api/cli/config`, { data: { enabled: true } });
      expect((await runCli(['blackout', '--json'])).code).toBe(0);
      await expect(statusBarBlackout).toBeVisible({ timeout: 5000 });

      // Toggle Blackout off again so UI returns cleanly to normal state
      expect((await runCli(['blackout', '--json'])).code).toBe(0);
      await expect(statusBarBlackout).toHaveCount(0, { timeout: 5000 });
    } finally {
      await request.put(`${DAEMON_URL}/api/cli/config`, { data: originalConfig });
    }
  });
});
