/**
 * @module slices/pptx/daemon/pptx-renderer
 * @description Pipeline híbrido convert-once (PowerPoint COM → LibreOffice + rasterizador PDF → fallback explícito) com fila serializada.
 */

import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createLogger } from '@cordis/core/logger';
import type { PptxRenderCapabilities, PptxRenderEngine } from '../contracts/pptx-contracts';
import {
  detectPptxRenderCapabilities,
  resolveLibreOfficeBinary,
  resolvePowerShellBinary,
  toWindowsPathIfWsl,
} from './pptx-engine-detector';
import { formatSlideFilename } from './pptx-render-storage';

const logger = createLogger('pptx-renderer');

const DEFAULT_TIMEOUT_MS = 45_000;
const FALLBACK_WARNING =
  'Nenhum motor de renderização PPTX (PowerPoint ou LibreOffice + mutool/pdftoppm) disponível. Instale o LibreOffice Impress ou exporte como PDF para fidelidade visual completa.';

interface PptxRenderOutcome {
  engine: PptxRenderEngine;
  slideCount: number;
  warning?: string;
}

interface RenderPptxOptions {
  timeoutMs?: number;
  forceRefreshCapabilities?: boolean;
}

let renderQueueTail: Promise<void> = Promise.resolve();

/**
 * Serializa tarefas de renderização com concorrência máxima igual a 1 para evitar múltiplos processos Office simultâneos.
 *
 * @param task - Tarefa assíncrona a ser enfileirada.
 * @returns Promise resolvida com o retorno da tarefa.
 */
export function enqueuePptxRenderTask<TResult>(task: () => Promise<TResult>): Promise<TResult> {
  const scheduled = renderQueueTail.then(task, task);
  renderQueueTail = scheduled.then(
    () => undefined,
    () => undefined,
  );
  return scheduled;
}

async function runProcessWithTimeout(
  args: string[],
  timeoutMs: number,
): Promise<{ exitCode: number; stderr: string; timedOut: boolean }> {
  const proc = Bun.spawn(args, {
    stdout: 'ignore',
    stderr: 'pipe',
  });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    proc.kill();
  }, timeoutMs);

  try {
    const [stderr, exitCode] = await Promise.all([new Response(proc.stderr).text(), proc.exited]);
    return { exitCode, stderr: stderr.trim(), timedOut };
  } finally {
    clearTimeout(timer);
  }
}

function normalizeExportedSlides(directory: string, pattern: RegExp): number {
  const matches: Array<{ order: number; filename: string }> = [];
  for (const filename of readdirSync(directory)) {
    const match = filename.match(pattern);
    const orderStr = match?.[1];
    if (orderStr) {
      matches.push({ order: Number.parseInt(orderStr, 10), filename });
    }
  }
  matches.sort((first, second) => first.order - second.order);

  matches.forEach((entry, index) => {
    const source = join(directory, entry.filename);
    const target = join(directory, formatSlideFilename(index, 'png'));
    if (source !== target) {
      renameSync(source, target);
    }
  });
  return matches.length;
}

function escapePowerShellLiteral(value: string): string {
  return value.replace(/'/g, "''");
}

function buildPowerPointExportScript(inputWinPath: string, outputWinDir: string): string {
  const safeInput = escapePowerShellLiteral(inputWinPath);
  const safeOutput = escapePowerShellLiteral(outputWinDir);
  return [
    "$ErrorActionPreference = 'Stop'",
    '$app = $null',
    '$pres = $null',
    '$created = $false',
    'try {',
    "  try { $app = [Runtime.InteropServices.Marshal]::GetActiveObject('PowerPoint.Application') } catch { $app = $null }",
    '  if (-not $app) {',
    '    $app = New-Object -ComObject PowerPoint.Application',
    '    $created = $true',
    '  }',
    `  $pres = $app.Presentations.Open('${safeInput}', -1, 0, 0)`,
    '  $slideWidth = [double]$pres.PageSetup.SlideWidth',
    '  $slideHeight = [double]$pres.PageSetup.SlideHeight',
    '  $exportWidth = 1920',
    '  $exportHeight = if ($slideWidth -gt 0 -and $slideHeight -gt 0) { [int][Math]::Round($exportWidth * ($slideHeight / $slideWidth)) } else { 1080 }',
    `  $pres.Export('${safeOutput}', 'PNG', $exportWidth, $exportHeight)`,
    '} finally {',
    '  if ($pres) {',
    '    $pres.Close()',
    '    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($pres)',
    '  }',
    '  if ($app) {',
    '    if ($created) { $app.Quit() }',
    '    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)',
    '  }',
    '  [GC]::Collect()',
    '  [GC]::WaitForPendingFinalizers()',
    '}',
  ].join('; ');
}

async function renderWithPowerPointCom(
  pptxDiskPath: string,
  outputDir: string,
  timeoutMs: number,
): Promise<number | null> {
  const powerShell = resolvePowerShellBinary();
  if (!powerShell) return null;

  mkdirSync(outputDir, { recursive: true });
  const [winInput, winOutput] = await Promise.all([toWindowsPathIfWsl(pptxDiskPath), toWindowsPathIfWsl(outputDir)]);
  const script = buildPowerPointExportScript(winInput, winOutput);
  const result = await runProcessWithTimeout(
    [powerShell, '-NoProfile', '-NonInteractive', '-Command', script],
    timeoutMs,
  );

  if (result.timedOut || result.exitCode !== 0) {
    logger.warn(
      { exitCode: result.exitCode, timedOut: result.timedOut, stderr: result.stderr },
      'PowerPoint COM falhou ao exportar slides',
    );
    return null;
  }

  const slideCount = normalizeExportedSlides(outputDir, /^Slide(\d+)\.png$/i);
  return slideCount > 0 ? slideCount : null;
}

function buildRasterizerArgs(
  rasterizer: PptxRenderCapabilities['pdfRasterizer'],
  pdfPath: string,
  outputDir: string,
): string[] | null {
  switch (rasterizer) {
    case 'mutool':
      return ['mutool', 'draw', '-r', '150', '-F', 'png', '-o', join(outputDir, 'page-%04d.png'), pdfPath];
    case 'pdftoppm':
      return ['pdftoppm', '-png', '-r', '150', pdfPath, join(outputDir, 'page')];
    case 'gs':
      return [
        'gs',
        '-dNOPAUSE',
        '-dBATCH',
        '-dSAFER',
        '-sDEVICE=png16m',
        '-r150',
        `-sOutputFile=${join(outputDir, 'page-%04d.png')}`,
        pdfPath,
      ];
    case 'none':
      return null;
  }
}

async function renderWithLibreOffice(
  pptxDiskPath: string,
  outputDir: string,
  rasterizer: PptxRenderCapabilities['pdfRasterizer'],
  timeoutMs: number,
): Promise<number | null> {
  const soffice = resolveLibreOfficeBinary();
  if (!soffice || rasterizer === 'none') return null;

  const tempRoot = mkdtempSync(join(tmpdir(), 'cordis-pptx-'));
  const profileDir = join(tempRoot, 'profile');
  const pdfDir = join(tempRoot, 'pdf');
  mkdirSync(profileDir, { recursive: true });
  mkdirSync(pdfDir, { recursive: true });
  mkdirSync(outputDir, { recursive: true });

  try {
    const profileUrl = pathToFileURL(profileDir).href;
    const convertResult = await runProcessWithTimeout(
      [
        soffice,
        '--headless',
        '--nologo',
        '--nodefault',
        '--nofirststartwizard',
        `-env:UserInstallation=${profileUrl}`,
        '--convert-to',
        'pdf',
        '--outdir',
        pdfDir,
        pptxDiskPath,
      ],
      timeoutMs,
    );
    if (convertResult.timedOut || convertResult.exitCode !== 0) {
      logger.warn(
        { exitCode: convertResult.exitCode, timedOut: convertResult.timedOut, stderr: convertResult.stderr },
        'LibreOffice falhou ao converter PPTX para PDF',
      );
      return null;
    }

    const pdfName = readdirSync(pdfDir).find(name => name.toLowerCase().endsWith('.pdf'));
    if (!pdfName) return null;

    const rasterArgs = buildRasterizerArgs(rasterizer, join(pdfDir, pdfName), outputDir);
    if (!rasterArgs) return null;

    const rasterResult = await runProcessWithTimeout(rasterArgs, timeoutMs);
    if (rasterResult.timedOut || rasterResult.exitCode !== 0) {
      logger.warn(
        { exitCode: rasterResult.exitCode, timedOut: rasterResult.timedOut, stderr: rasterResult.stderr },
        'Rasterizador PDF falhou ao gerar imagens dos slides',
      );
      return null;
    }

    const slideCount = normalizeExportedSlides(outputDir, /^page-(\d+)\.png$/i);
    return slideCount > 0 ? slideCount : null;
  } finally {
    if (existsSync(tempRoot)) {
      rmSync(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  }
}

/**
 * Renderiza `.pptx` sem adquirir a fila global (para uso exclusivo dentro do coordenador já enfileirado).
 *
 * @param pptxDiskPath - Caminho absoluto do arquivo `.pptx`.
 * @param outputDir - Diretório de saída para as imagens PNG.
 * @param options - Opções de timeout e refresh de capabilities.
 * @returns Resultado da renderização com motor e contagem de slides.
 */
export async function renderPptxToSlideImagesUnlocked(
  pptxDiskPath: string,
  outputDir: string,
  options: RenderPptxOptions = {},
): Promise<PptxRenderOutcome> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const capabilities = await detectPptxRenderCapabilities(Boolean(options.forceRefreshCapabilities));

  if (capabilities.powerpointAvailable) {
    const count = await renderWithPowerPointCom(pptxDiskPath, outputDir, timeoutMs);
    if (count !== null) {
      return { engine: 'powerpoint_com', slideCount: count };
    }
  }

  if (capabilities.libreofficeAvailable && capabilities.pdfRasterizer !== 'none') {
    const count = await renderWithLibreOffice(pptxDiskPath, outputDir, capabilities.pdfRasterizer, timeoutMs);
    if (count !== null) {
      return { engine: 'libreoffice_pdf', slideCount: count };
    }
  }

  logger.warn({ pptxDiskPath, capabilities }, FALLBACK_WARNING);
  return { engine: 'text_fallback', slideCount: 0, warning: FALLBACK_WARNING };
}

/**
 * Converte uma apresentação `.pptx` em imagens PNG de alta fidelidade usando o melhor motor local disponível.
 *
 * @param pptxDiskPath - Caminho absoluto do arquivo `.pptx` salvo em disco.
 * @param outputDir - Diretório de destino para os arquivos `slide-NNN.png`.
 * @param options - Opções de timeout e atualização de capabilities.
 * @returns Motor efetivo utilizado, total de slides exportados e aviso opcional em fallback.
 */
export async function renderPptxToSlideImages(
  pptxDiskPath: string,
  outputDir: string,
  options: RenderPptxOptions = {},
): Promise<PptxRenderOutcome> {
  return enqueuePptxRenderTask(() => renderPptxToSlideImagesUnlocked(pptxDiskPath, outputDir, options));
}

const PDF_FALLBACK_WARNING =
  'Nenhum rasterizador PDF (mutool, pdftoppm ou Ghostscript) disponível no servidor. Abra o arquivo para renderizar via PDF.js.';

/**
 * Rasteriza `.pdf` sem adquirir a fila global (para uso exclusivo dentro do coordenador já enfileirado).
 *
 * @param pdfDiskPath - Caminho absoluto do arquivo `.pdf`.
 * @param outputDir - Diretório de saída para as imagens PNG.
 * @param options - Opções de timeout e refresh de capabilities.
 * @returns Resultado da rasterização com motor e contagem de slides.
 */
export async function renderPdfToSlideImagesUnlocked(
  pdfDiskPath: string,
  outputDir: string,
  options: RenderPptxOptions = {},
): Promise<PptxRenderOutcome> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const capabilities = await detectPptxRenderCapabilities(Boolean(options.forceRefreshCapabilities));
  if (capabilities.pdfRasterizer === 'none') {
    logger.warn({ pdfDiskPath }, PDF_FALLBACK_WARNING);
    return { engine: 'text_fallback', slideCount: 0, warning: PDF_FALLBACK_WARNING };
  }
  mkdirSync(outputDir, { recursive: true });
  const rasterArgs = buildRasterizerArgs(capabilities.pdfRasterizer, pdfDiskPath, outputDir);
  if (!rasterArgs) {
    return { engine: 'text_fallback', slideCount: 0, warning: PDF_FALLBACK_WARNING };
  }
  const rasterResult = await runProcessWithTimeout(rasterArgs, timeoutMs);
  if (rasterResult.timedOut || rasterResult.exitCode !== 0) {
    logger.warn(
      { exitCode: rasterResult.exitCode, timedOut: rasterResult.timedOut, stderr: rasterResult.stderr },
      'Rasterizador PDF direto falhou',
    );
    return { engine: 'text_fallback', slideCount: 0, warning: PDF_FALLBACK_WARNING };
  }
  const slideCount = normalizeExportedSlides(outputDir, /^page-(\d+)\.png$/i);
  return slideCount > 0
    ? { engine: 'libreoffice_pdf', slideCount }
    : { engine: 'text_fallback', slideCount: 0, warning: PDF_FALLBACK_WARNING };
}

/**
 * Rasteriza diretamente um arquivo `.pdf` em imagens PNG usando `mutool`, `pdftoppm` ou `gs`.
 *
 * @param pdfDiskPath - Caminho absoluto do arquivo PDF em disco.
 * @param outputDir - Diretório de saída para as imagens PNG.
 * @param options - Opções opcionais de timeout e atualização de capabilities.
 * @returns Resultado com motor utilizado e quantidade de slides gerados.
 */
export async function renderPdfToSlideImages(
  pdfDiskPath: string,
  outputDir: string,
  options: RenderPptxOptions = {},
): Promise<PptxRenderOutcome> {
  return enqueuePptxRenderTask(() => renderPdfToSlideImagesUnlocked(pdfDiskPath, outputDir, options));
}
