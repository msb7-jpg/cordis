#!/usr/bin/env bun
/**
 * @module scripts/capture-screenshots
 * @description Script persistido para capturar screenshots atualizados de todas as áreas do Cordis via Playwright Chromium.
 *
 * ## Saídas:
 * - `assets/screenshots/*.png`: 6 capturas oficiais exibidas no `README.md`.
 * - `assets/screenshots/areas/*.png`: abas, modais, overlays e rotas remotas adicionais.
 *
 * ## Uso:
 * - `bun run scripts/capture-screenshots.ts`               (captura tudo)
 * - `bun run scripts/capture-screenshots.ts --readme-only` (apenas as 6 capturas do README)
 */

import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';

const UI_URL = process.env.CORDIS_UI_URL || 'http://127.0.0.1:3000';
const DAEMON_URL = process.env.CORDIS_DAEMON_URL || 'http://127.0.0.1:4040';
const README_DIR = resolve(import.meta.dir, '../assets/screenshots');
const AREAS_DIR = resolve(README_DIR, 'areas');
const README_ONLY = Bun.argv.includes('--readme-only');

const CHROMIUM_CANDIDATES = [
  process.env.CHROMIUM_PATH,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter((candidate): candidate is string => Boolean(candidate));

async function isReachable(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitUntilReachable(url: string, timeoutMs = 20000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isReachable(url)) return;
    await Bun.sleep(250);
  }
  throw new Error(`Servidor não respondeu em ${url} dentro de ${timeoutMs}ms`);
}

async function ensureDevServers(): Promise<(() => void) | null> {
  const [uiUp, daemonUp] = await Promise.all([isReachable(UI_URL), isReachable(`${DAEMON_URL}/api/status`)]);
  if (uiUp && daemonUp) {
    return null;
  }

  console.log('Subindo Daemon + UI temporariamente para capturar screenshots...');
  const proc = Bun.spawn(['bun', 'run', 'dev'], {
    cwd: resolve(import.meta.dir, '..'),
    stdout: 'ignore',
    stderr: 'ignore',
  });

  await Promise.all([waitUntilReachable(UI_URL), waitUntilReachable(`${DAEMON_URL}/api/status`)]);
  return () => {
    proc.kill();
  };
}

async function openToolsMenuAndClick(page: Page, itemPattern: RegExp): Promise<void> {
  await page.getByRole('button', { name: /Ferramentas/i }).click();
  await page.getByRole('menuitem', { name: itemPattern }).click();
  await page.waitForTimeout(250);
}

async function closeAnyModal(page: Page): Promise<void> {
  const modalDialog = page.locator('[data-slot="modal-dialog"]');
  if (await modalDialog.isVisible()) {
    const closeBtn = modalDialog
      .locator('button[title*="Esc"], button[aria-label*="Fechar"], button[aria-label*="Dispensar"]')
      .first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await page.locator('[data-slot="modal-backdrop"]').waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(300);
  }
}

async function settlePage(page: Page, url: string, waitMs = 450): Promise<void> {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(waitMs);
}

async function capture(page: Page, filePath: string, results: { ok: string[]; fail: string[] }): Promise<void> {
  await page.screenshot({ path: filePath, fullPage: false });
  results.ok.push(filePath);
  console.log(`  ✔ ${filePath.replace(`${resolve(import.meta.dir, '..')}/`, '')}`);
}

async function runCapture(
  name: string,
  filePath: string,
  action: () => Promise<void>,
  page: Page,
  results: { ok: string[]; fail: string[] },
): Promise<void> {
  try {
    await action();
    await capture(page, filePath, results);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
    results.fail.push(`${name}: ${message}`);
    console.error(`  ✖ ${name}: ${message}`);
  }
}

async function getRemoteUrls(): Promise<{ preacherUrl: string; operatorUrl: string }> {
  try {
    const response = await fetch(`${DAEMON_URL}/api/remote/info`);
    const body = (await response.json()) as { data?: { preacherToken?: string; operatorToken?: string } };
    const preacherToken = body.data?.preacherToken ?? '';
    const operatorToken = body.data?.operatorToken ?? '';
    return {
      preacherUrl: `${UI_URL}/remote/preacher${preacherToken ? `?token=${preacherToken}` : ''}`,
      operatorUrl: `${UI_URL}/remote/operator${operatorToken ? `?token=${operatorToken}` : ''}`,
    };
  } catch {
    return {
      preacherUrl: `${UI_URL}/remote/preacher`,
      operatorUrl: `${UI_URL}/remote/operator`,
    };
  }
}

async function main(): Promise<void> {
  mkdirSync(README_DIR, { recursive: true });
  if (!README_ONLY) {
    mkdirSync(AREAS_DIR, { recursive: true });
  }

  const stopServers = await ensureDevServers();
  const executablePath = CHROMIUM_CANDIDATES.find(candidate => existsSync(candidate));
  const browser = await chromium.launch({
    executablePath,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const results = { ok: [] as string[], fail: [] as string[] };
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    console.log('\nCapturando 6 screenshots oficiais do README...');
    await settlePage(page, UI_URL, 800);
    const centerPanel = page.locator('section').nth(1);
    const editBtn = centerPanel.getByRole('button', { name: 'Editar' });
    await editBtn.waitFor({ state: 'visible', timeout: 10000 });
    const stanzaCard = centerPanel.locator('[data-slot="card"]').first();
    if (await stanzaCard.isVisible()) {
      await stanzaCard.dblclick();
    }
    await page.waitForTimeout(350);

    await runCapture('operator-console', resolve(README_DIR, 'operator-console.png'), async () => {}, page, results);

    await runCapture(
      'song-editor',
      resolve(README_DIR, 'song-editor.png'),
      async () => {
        const centerWorkspace = page.locator('section').nth(1);
        const editButton = centerWorkspace.getByRole('button', { name: 'Editar' });
        await editButton.waitFor({ state: 'visible', timeout: 5000 });
        await editButton.click();
        await page.getByTestId('song-importer-modal').waitFor({ state: 'visible', timeout: 5000 });
        await page.waitForTimeout(400);
      },
      page,
      results,
    );
    await closeAnyModal(page);

    await runCapture(
      'bible-view',
      resolve(README_DIR, 'bible-view.png'),
      async () => {
        await openToolsMenuAndClick(page, /Bíblia Sagrada/i);
        await page.getByTestId('bible-studio-modal').waitFor({ state: 'visible', timeout: 5000 });
        await page.waitForTimeout(350);
      },
      page,
      results,
    );
    await closeAnyModal(page);

    await runCapture(
      'automation-flows',
      resolve(README_DIR, 'automation-flows.png'),
      async () => {
        await openToolsMenuAndClick(page, /Automações & OBS Studio/i);
        await page.getByTestId('automation-modal').waitFor({ state: 'visible', timeout: 5000 });
        await page.waitForTimeout(500);
      },
      page,
      results,
    );

    if (!README_ONLY) {
      await runCapture(
        'modal-automation-history',
        resolve(AREAS_DIR, 'modal-automation-history.png'),
        async () => {
          await page.getByTestId('automation-modal').getByRole('button', { name: /Histórico/i }).click();
          await page.waitForTimeout(300);
        },
        page,
        results,
      );
    }
    await closeAnyModal(page);

    await runCapture(
      'stage-view',
      resolve(README_DIR, 'stage-view.png'),
      () => settlePage(page, `${UI_URL}/stage`, 500),
      page,
      results,
    );

    await runCapture(
      'projector-output',
      resolve(README_DIR, 'projector-output.png'),
      () => settlePage(page, `${UI_URL}/projector`, 500),
      page,
      results,
    );

    if (!README_ONLY) {
      console.log('\nCapturando demais áreas, abas, modais e rotas...');
      await settlePage(page, UI_URL, 600);

      for (const tabName of ['Letras', 'Imagens', 'Vídeos', 'Áudio', 'Arquivos']) {
        const slug = tabName
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        await runCapture(
          `tab-${slug}`,
          resolve(AREAS_DIR, `tab-${slug}.png`),
          async () => {
            await page.getByRole('button', { name: tabName, exact: true }).click();
            await page.waitForTimeout(350);
          },
          page,
          results,
        );
      }
      await page.getByRole('button', { name: 'Roteiro', exact: true }).click();

      await runCapture(
        'modal-spotlight',
        resolve(AREAS_DIR, 'modal-spotlight.png'),
        async () => {
          await page.getByText(/Buscar louvor, versículo ou mídia/i).click();
          await page.waitForTimeout(300);
        },
        page,
        results,
      );
      await closeAnyModal(page);

      await runCapture(
        'modal-monitor-config',
        resolve(AREAS_DIR, 'modal-monitor-config.png'),
        async () => {
          await page.getByTestId('monitor-config-button').click();
          await page.getByTestId('monitor-config-modal').waitFor({ state: 'visible', timeout: 5000 });
          await page.waitForTimeout(250);
        },
        page,
        results,
      );
      await closeAnyModal(page);

      const menuModals: Array<[string, RegExp]> = [
        ['modal-projection-theme', /Tema da Projeção/i],
        ['modal-stage-control', /Palco & Recados/i],
        ['modal-remote-pairing', /Controle Remoto/i],
        ['modal-cli-access', /Linha de Comando \(CLI\)/i],
        ['modal-keymap', /Atalhos de Teclado/i],
        ['modal-diagnostics', /Diagnóstico \/ Sobre/i],
      ];

      for (const [slug, pattern] of menuModals) {
        await runCapture(
          slug,
          resolve(AREAS_DIR, `${slug}.png`),
          () => openToolsMenuAndClick(page, pattern),
          page,
          results,
        );
        await closeAnyModal(page);
      }

      await runCapture(
        'route-broadcast',
        resolve(AREAS_DIR, 'route-broadcast.png'),
        () => settlePage(page, `${DAEMON_URL}/broadcast/`, 450),
        page,
        results,
      );

      const { preacherUrl, operatorUrl } = await getRemoteUrls();
      const mobileContext = await browser.newContext({ viewport: { width: 412, height: 915 } });
      const mobilePage = await mobileContext.newPage();
      await runCapture(
        'route-remote-preacher',
        resolve(AREAS_DIR, 'route-remote-preacher.png'),
        () => settlePage(mobilePage, preacherUrl, 500),
        mobilePage,
        results,
      );
      await runCapture(
        'route-remote-operator',
        resolve(AREAS_DIR, 'route-remote-operator.png'),
        () => settlePage(mobilePage, operatorUrl, 500),
        mobilePage,
        results,
      );
      await mobileContext.close();
    }

    await context.close();
  } finally {
    await browser.close();
    stopServers?.();
  }

  console.log(`\nResumo: ${results.ok.length} capturadas, ${results.fail.length} falha(s).`);
  if (results.fail.length > 0) {
    process.exit(1);
  }
}

await main();
