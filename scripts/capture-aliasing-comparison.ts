import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const DAEMON_PORT = process.env.CORDIS_DAEMON_PORT || '5050';
const UI_URL = process.env.CORDIS_UI_URL || 'http://127.0.0.1:3000';
const DAEMON_URL = process.env.CORDIS_DAEMON_URL || `http://127.0.0.1:${DAEMON_PORT}`;
const PHASE = Bun.argv[2] || 'before'; // 'before' | 'after'
const OUTPUT_DIR = resolve(import.meta.dir, `../assets/screenshots/aliasing/${PHASE}`);

mkdirSync(OUTPUT_DIR, { recursive: true });

async function isReachable(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return res.ok;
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
  throw new Error(`Timeout waiting for ${url}`);
}

async function ensureServers(): Promise<(() => void) | null> {
  const [uiUp, daemonUp] = await Promise.all([
    isReachable(UI_URL),
    isReachable(`${DAEMON_URL}/api/status`),
  ]);
  if (uiUp && daemonUp) return null;

  console.log(`Subindo Daemon (porta ${DAEMON_PORT}) + UI para auditoria de aliasing...`);
  const rootDir = resolve(import.meta.dir, '..');
  const daemonProc = Bun.spawn(['bun', 'run', '--filter', '@cordis/daemon', 'dev'], {
    cwd: rootDir,
    env: { ...process.env, PORT: DAEMON_PORT },
    stdout: 'ignore',
    stderr: 'ignore',
  });

  const uiProc = Bun.spawn(['bun', 'run', '--filter', '@cordis/ui', 'dev'], {
    cwd: rootDir,
    env: {
      ...process.env,
      VITE_DAEMON_PORT: DAEMON_PORT,
      VITE_DAEMON_URL: `http://localhost:${DAEMON_PORT}`,
    },
    stdout: 'ignore',
    stderr: 'ignore',
  });

  await Promise.all([waitUntilReachable(UI_URL), waitUntilReachable(`${DAEMON_URL}/api/status`)]);
  return () => {
    daemonProc.kill();
    uiProc.kill();
  };
}

async function main() {
  const stopServers = await ensureServers();
  const browser = await chromium.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1, // Standard 1x DPI where aliasing is most visible
    });
    const page = await context.newPage();

    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.error('PAGE ERROR:', err.message));

    console.log(`\n[${PHASE.toUpperCase()}] Carregando console do operador...`);
    await page.goto(UI_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: resolve(OUTPUT_DIR, '00-full-page.png') });
    console.log(`✔ Captura da página inteira: ${resolve(OUTPUT_DIR, '00-full-page.png')}`);

    // 1. Projeta um slide clicando duas vezes na primeira estrofe da música ativa
    const centerPanel = page.locator('section').nth(1);
    const stanzaCard = centerPanel.locator('[data-slot="card"]').first();
    if (await stanzaCard.isVisible()) {
      await stanzaCard.dblclick();
      await page.waitForTimeout(500);
    }

    // Captura 1: OutputMonitorPanel (Monitor de Saída ao vivo no canto direito)
    const outputCanvas = page.locator('[data-testid="output-monitor-canvas"]');
    if (await outputCanvas.isVisible()) {
      const path = resolve(OUTPUT_DIR, '01-output-monitor-live.png');
      await outputCanvas.screenshot({ path });
      console.log(`✔ Capturado: ${path}`);
    } else {
      console.warn('⚠ output-monitor-canvas não encontrado');
    }

    // Captura 2: Logo na TopBar
    const topBarLogo = page.locator('header').locator('img[src*="favicon.svg"], [data-slot="topbar-brand-mark"]').first();
    if (await topBarLogo.isVisible()) {
      const path = resolve(OUTPUT_DIR, '02-topbar-logo.png');
      await topBarLogo.screenshot({ path });
      console.log(`✔ Capturado: ${path}`);
    }

    // Captura 3: Modal de Tema de Projeção -> Tipografia (ProjectorScreen isPreview com texto de amostra)
    console.log(`[${PHASE.toUpperCase()}] Abrindo modal Tema da Projeção...`);
    await page.getByRole('button', { name: /Ferramentas/i }).click();
    await page.waitForTimeout(200);
    await page.getByText('Tema da Projeção').click();
    await page.waitForTimeout(500);

    // Clica na aba Tipografia
    await page.getByText('Tipografia').click();
    await page.waitForTimeout(500);

    const themePreview = page.locator('[data-testid="theme-typography-preview"] [data-slot="aspect-fit-frame"]');
    if (await themePreview.isVisible()) {
      const path = resolve(OUTPUT_DIR, '03-theme-typography-preview.png');
      await themePreview.screenshot({ path });
      console.log(`✔ Capturado: ${path}`);
    } else {
      console.warn('⚠ theme-typography-preview não encontrado');
    }

    // Fecha o modal
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    // Captura 4: FolderCard com rotações em leque (amostra isolada para inspeção pixel a pixel das bordas rotacionadas)
    console.log(`[${PHASE.toUpperCase()}] Capturando FolderCard com rotações...`);
    await page.evaluate((phase) => {
      const isAfter = phase === 'after';
      const antiAliasingClasses = isAfter ? 'transform-gpu backface-hidden [outline:1px_solid_transparent]' : '';
      const testContainer = document.createElement('div');
      testContainer.id = 'aliasing-test-folder-container';
      testContainer.style.position = 'fixed';
      testContainer.style.bottom = '20px';
      testContainer.style.left = '20px';
      testContainer.style.zIndex = '99999';
      testContainer.style.width = '200px';
      testContainer.style.background = '#09090b';
      testContainer.style.padding = '16px';
      testContainer.style.borderRadius = '12px';
      testContainer.style.border = '1px solid #27272a';

      testContainer.innerHTML = `
        <div class="relative flex h-20 w-full flex-col justify-end rounded-xl border border-zinc-700 bg-zinc-900">
          <div class="absolute inset-x-0 -top-6 bottom-0 overflow-hidden">
            <span class="absolute flex h-17 items-center justify-center overflow-hidden rounded-md border border-zinc-700 bg-zinc-800 shadow-md left-1.5 right-6 top-2 -rotate-4 ${antiAliasingClasses}">
              <div class="h-full w-full bg-gradient-to-br from-indigo-900 to-sky-600"></div>
            </span>
            <span class="absolute flex h-17 items-center justify-center overflow-hidden rounded-md border border-zinc-700 bg-zinc-800 shadow-md left-6 right-1.5 top-1.5 rotate-4 ${antiAliasingClasses}">
              <div class="h-full w-full bg-gradient-to-br from-amber-900 to-orange-600"></div>
            </span>
          </div>
        </div>
      `;
      document.body.appendChild(testContainer);
    }, PHASE);
    await page.waitForTimeout(200);

    const folderTest = page.locator('#aliasing-test-folder-container');
    if (await folderTest.isVisible()) {
      const path = resolve(OUTPUT_DIR, '04-folder-card-rotations.png');
      await folderTest.screenshot({ path });
      console.log(`✔ Capturado: ${path}`);
    }

    console.log(`\nFase ${PHASE.toUpperCase()} concluída com sucesso.`);
  } finally {
    await browser.close();
    if (stopServers) stopServers();
  }
}

main().catch(err => {
  console.error('Erro na auditoria:', err);
  process.exit(1);
});
