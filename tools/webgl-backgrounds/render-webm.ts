/**
 * @module tools/webgl-backgrounds/render-webm
 * @description CLI Bun para renderizar presets WebGL via Storybook + Playwright em pares `.webm` e `.jpg` (poster).
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import type { ExportResolution, ShaderPreset } from './contracts/shader-studio-contracts';
import { normalizedRgbToHex, SHADER_PRESETS } from './engine/shader-presets';

const STORYBOOK_STATIC_DIR = resolve(import.meta.dirname, '../../storybook-static');
const BUNDLED_BACKGROUNDS_ROOT = resolve(import.meta.dirname, '../../assets/media/backgrounds');

function resolveDefaultOutputDir(scope: 'WORSHIP_BG' | 'BIBLE_BG'): string {
  return join(BUNDLED_BACKGROUNDS_ROOT, scope === 'BIBLE_BG' ? 'bible' : 'worship');
}

const STORY_ID_BY_PRESET: Record<string, string> = {
  'flame-ethereal-classic': 'tools-webgl-backgrounds-chromatic-flame--ethereal-classic',
  'flame-hypnotic-slow': 'tools-webgl-backgrounds-chromatic-flame--hypnotic-slow',
  'flame-deep-ultraviolet': 'tools-webgl-backgrounds-chromatic-flame--deep-ultraviolet',
  'flame-amber-spirit': 'tools-webgl-backgrounds-chromatic-flame--amber-spirit',
  'flame-frozen-plasma': 'tools-webgl-backgrounds-chromatic-flame--frozen-plasma',
  'huly-cobalt': 'tools-webgl-backgrounds-volumetric--huly-cobalt',
  'huly-glory-amber': 'tools-webgl-backgrounds-volumetric--huly-glory-amber',
  'huly-sanctuary-cyan': 'tools-webgl-backgrounds-volumetric--huly-sanctuary-cyan',
  'huly-violet-fire': 'tools-webgl-backgrounds-volumetric--huly-violet-fire',
  'huly-river-horizon': 'tools-webgl-backgrounds-volumetric--huly-river-horizon',
  'aurora-emerald': 'tools-webgl-backgrounds-volumetric--aurora-emerald',
  'liquid-silk-worship': 'tools-webgl-backgrounds-volumetric--liquid-silk-worship',
  'sanctuary-nebula': 'tools-webgl-backgrounds-volumetric--sanctuary-nebula',
  'obsidian-velvet': 'tools-webgl-backgrounds-volumetric--obsidian-velvet',
  'volumetric-cross': 'tools-webgl-backgrounds-volumetric--volumetric-cross',
  'communion-embers': 'tools-webgl-backgrounds-volumetric--communion-embers',
  'easter-sunrise': 'tools-webgl-backgrounds-volumetric--easter-sunrise',
  'mesh-sanctuary': 'tools-webgl-backgrounds-organic-gradient--mesh-sanctuary',
};

interface CliOptions {
  presetId: string;
  resolution: ExportResolution;
  durationSeconds: number;
  scope: 'WORSHIP_BG' | 'BIBLE_BG';
  scrimOverride: number | null;
  bakeScrim: boolean;
  outputDir: string;
  storyUrl: string | null;
  storybookBaseUrl: string;
  rawArgsJson: string | null;
}

function parseArgs(argv: readonly string[]): CliOptions {
  let explicitOutputDir: string | null = null;
  const opts: CliOptions = {
    presetId: 'aurora-emerald',
    resolution: '720p',
    durationSeconds: 8,
    scope: 'WORSHIP_BG',
    scrimOverride: null,
    bakeScrim: true,
    outputDir: resolveDefaultOutputDir('WORSHIP_BG'),
    storyUrl: null,
    storybookBaseUrl: 'http://localhost:6006',
    rawArgsJson: null,
  };

  for (let idx = 0; idx < argv.length; idx++) {
    const arg = argv[idx];
    const next = argv[idx + 1];
    if (arg === '--preset' && next) {
      opts.presetId = next;
      idx++;
    } else if (arg === '--resolution' && (next === '720p' || next === '1080p')) {
      opts.resolution = next;
      idx++;
    } else if (arg === '--duration' && next) {
      opts.durationSeconds = Number.parseInt(next, 10) || 8;
      idx++;
    } else if (arg === '--scope' && (next === 'WORSHIP_BG' || next === 'BIBLE_BG')) {
      opts.scope = next;
      idx++;
    } else if (arg === '--scrim' && next) {
      opts.scrimOverride = Math.min(70, Math.max(0, Number.parseInt(next, 10) || 0));
      idx++;
    } else if (arg === '--no-scrim') {
      opts.bakeScrim = false;
    } else if (arg === '--out' && next) {
      explicitOutputDir = resolve(next);
      idx++;
    } else if (arg === '--story-url' && next) {
      opts.storyUrl = next;
      idx++;
    } else if (arg === '--storybook-url' && next) {
      opts.storybookBaseUrl = next.replace(/\/$/, '');
      idx++;
    } else if (arg === '--args' && next) {
      opts.rawArgsJson = next;
      idx++;
    }
  }
  opts.outputDir = explicitOutputDir ?? resolveDefaultOutputDir(opts.scope);
  return opts;
}

function buildStoryArgsQuery(preset: ShaderPreset, options: CliOptions): string {
  const argsMap = new Map<string, string | number | boolean>();
  argsMap.set('exportScope', options.scope);
  argsMap.set('showTextOverlay', false);
  argsMap.set('scrimPercent', options.scrimOverride ?? preset.scrimPercent);
  argsMap.set('speed', preset.speed);

  if (preset.family === 'chromatic-flame' && preset.flame) {
    argsMap.set('colBaseHex', normalizedRgbToHex(preset.colorPrimary));
    argsMap.set('colVeilHex', normalizedRgbToHex(preset.colorSecondary));
    argsMap.set('colMidHex', normalizedRgbToHex(preset.colorBase));
    argsMap.set('colTipHex', normalizedRgbToHex(preset.flame.colTip));
  } else {
    argsMap.set('colorPrimaryHex', normalizedRgbToHex(preset.colorPrimary));
    argsMap.set('colorSecondaryHex', normalizedRgbToHex(preset.colorSecondary));
    argsMap.set('colorBaseHex', normalizedRgbToHex(preset.colorBase));
  }

  if (options.rawArgsJson) {
    const parsed = JSON.parse(options.rawArgsJson) as Record<string, string | number | boolean>;
    for (const [key, val] of Object.entries(parsed)) {
      argsMap.set(key, val);
    }
  }

  const parts: string[] = [];
  for (const [key, value] of argsMap.entries()) {
    parts.push(`${encodeURIComponent(key)}:${encodeURIComponent(String(value))}`);
  }
  return parts.join(';');
}

function startStaticServerIfNeeded(storybookUrl: string): { url: string; stop: () => void } {
  if (!existsSync(STORYBOOK_STATIC_DIR)) {
    return { url: storybookUrl, stop: () => undefined };
  }
  const server = Bun.serve({
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      const relPath = url.pathname === '/' ? '/index.html' : url.pathname;
      const filePath = join(STORYBOOK_STATIC_DIR, relPath);
      if (existsSync(filePath)) return new Response(Bun.file(filePath));
      return new Response('Not found', { status: 404 });
    },
  });
  return {
    url: `http://127.0.0.1:${server.port}`,
    stop: () => server.stop(true),
  };
}

function resolveChromiumExecutable(): string | undefined {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const systemCandidates = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
  for (const candidate of systemCandidates) {
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const preset = SHADER_PRESETS.find(item => item.id === options.presetId);
  if (!preset && !options.storyUrl) {
    throw new Error(`Preset desconhecido: ${options.presetId}. Use um dos ${SHADER_PRESETS.length} IDs do catálogo.`);
  }

  const serverHandle = options.storyUrl
    ? { url: options.storybookBaseUrl, stop: () => undefined }
    : startStaticServerIfNeeded(options.storybookBaseUrl);

  const iframeUrl = options.storyUrl
    ? options.storyUrl
    : `${serverHandle.url}/iframe.html?id=${STORY_ID_BY_PRESET[preset!.id]}&viewMode=story&args=${buildStoryArgsQuery(preset!, options)}`;

  console.info(`[backgrounds:render] Abrindo ${iframeUrl}`);
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(iframeUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForFunction(() => typeof window.__CORDIS_EXPORT_WEBM__ === 'function', undefined, {
      timeout: 30_000,
    });

    const result = await page.evaluate(
      async ({ resolution, durationSeconds, bakeScrim }) => {
        if (!window.__CORDIS_EXPORT_WEBM__) {
          throw new Error('Gancho __CORDIS_EXPORT_WEBM__ não encontrado na página.');
        }
        return window.__CORDIS_EXPORT_WEBM__({ resolution, durationSeconds, bakeScrim });
      },
      {
        resolution: options.resolution,
        durationSeconds: options.durationSeconds,
        bakeScrim: options.bakeScrim,
      },
    );

    mkdirSync(options.outputDir, { recursive: true });
    const suffix = options.bakeScrim ? '' : '-raw';
    const baseName = `${options.presetId}${suffix}`;
    const webmPath = join(options.outputDir, `${baseName}.webm`);
    const posterPath = join(options.outputDir, `${baseName}.jpg`);

    writeFileSync(webmPath, Buffer.from(result.webmBase64, 'base64'));
    writeFileSync(posterPath, Buffer.from(result.posterBase64, 'base64'));

    const webmMb = (Buffer.byteLength(result.webmBase64, 'base64') / (1024 * 1024)).toFixed(2);
    console.info(`[backgrounds:render] Exportado: ${webmPath} (${webmMb} MB) + ${posterPath}`);
  } finally {
    await browser.close();
    serverHandle.stop();
  }
}

await main();
