/**
 * @module slices/pptx/daemon/pptx-engine-detector
 * @description Detecção cacheada dos motores locais de conversão fiel de PPTX (PowerPoint COM, LibreOffice e rasterizadores PDF).
 */

import { existsSync } from 'node:fs';
import { createLogger } from '@cordis/core/logger';
import type { PptxRenderCapabilities, PptxRenderEngine } from '../contracts/pptx-contracts';

const logger = createLogger('pptx-engine-detector');

const WSL_POWERSHELL_PATH = '/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const WSL_LIBREOFFICE_PATHS = [
  '/mnt/c/Program Files/LibreOffice/program/soffice.exe',
  '/mnt/c/Program Files (x86)/LibreOffice/program/soffice.exe',
] as const;
const WIN_LIBREOFFICE_PATHS = [
  'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
  'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
] as const;

type PdfRasterizerKind = PptxRenderCapabilities['pdfRasterizer'];

let cachedCapabilities: PptxRenderCapabilities | null = null;

async function runQuickCommand(
  args: string[],
  timeoutMs: number,
): Promise<{ exitCode: number; stdout: string; timedOut: boolean }> {
  const proc = Bun.spawn(args, {
    stdout: 'pipe',
    stderr: 'ignore',
  });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    proc.kill();
  }, timeoutMs);

  try {
    const [stdout, exitCode] = await Promise.all([new Response(proc.stdout).text(), proc.exited]);
    return { exitCode: timedOut ? -1 : exitCode, stdout: stdout.trim(), timedOut };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolve o executável do PowerShell disponível no Windows nativo ou via WSL2.
 *
 * @returns Caminho do `powershell.exe` ou null se indisponível.
 */
export function resolvePowerShellBinary(): string | null {
  if (process.platform === 'win32') {
    return Bun.which('powershell.exe') ?? Bun.which('powershell') ?? 'powershell.exe';
  }
  if (existsSync(WSL_POWERSHELL_PATH)) {
    return WSL_POWERSHELL_PATH;
  }
  return null;
}

/**
 * Resolve o binário do LibreOffice (`soffice`/`libreoffice`) no PATH ou caminhos padrão.
 *
 * @returns Caminho do binário do LibreOffice ou null se não encontrado.
 */
export function resolveLibreOfficeBinary(): string | null {
  const pathBinary = Bun.which('soffice') ?? Bun.which('libreoffice');
  if (pathBinary) return pathBinary;

  const candidates = process.platform === 'win32' ? WIN_LIBREOFFICE_PATHS : WSL_LIBREOFFICE_PATHS;
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/**
 * Resolve o rasterizador de PDF disponível na ordem de preferência (`mutool`, `pdftoppm`, `gs`).
 *
 * @returns Identificador do rasterizador encontrado ou `'none'`.
 */
function detectPdfRasterizer(): PdfRasterizerKind {
  if (Bun.which('mutool')) return 'mutool';
  if (Bun.which('pdftoppm')) return 'pdftoppm';
  if (Bun.which('gs')) return 'gs';
  return 'none';
}

/**
 * Converte um caminho POSIX do WSL para o formato Windows usando `wslpath -w`.
 *
 * @param filePath - Caminho absoluto no host.
 * @returns Caminho equivalente para o PowerShell no Windows.
 */
export async function toWindowsPathIfWsl(filePath: string): Promise<string> {
  if (process.platform === 'win32') {
    return filePath;
  }
  const wslPathBin = Bun.which('wslpath');
  if (!wslPathBin) {
    return filePath;
  }
  try {
    const result = await runQuickCommand([wslPathBin, '-w', filePath], 3000);
    return result.exitCode === 0 && result.stdout ? result.stdout : filePath;
  } catch (error: unknown) {
    logger.warn({ err: error, filePath }, 'Falha ao converter caminho com wslpath');
    return filePath;
  }
}

async function detectPowerPointComAvailability(): Promise<boolean> {
  const powerShell = resolvePowerShellBinary();
  if (!powerShell) return false;

  const probeTimeoutMs = 12_000;
  try {
    const probeScript =
      "if (Test-Path 'Registry::HKEY_CLASSES_ROOT\\PowerPoint.Application') { 'OK' } else { 'MISSING' }";
    const result = await runQuickCommand(
      [powerShell, '-NoProfile', '-NonInteractive', '-Command', probeScript],
      probeTimeoutMs,
    );
    if (result.timedOut) {
      logger.warn(
        { timeoutMs: probeTimeoutMs, powerShell },
        'Timeout ao consultar registro do PowerPoint COM via PowerShell',
      );
      return false;
    }
    return result.exitCode === 0 && result.stdout.includes('OK');
  } catch (error: unknown) {
    logger.warn({ err: error }, 'Falha ao consultar registro do PowerPoint COM');
    return false;
  }
}

function resolvePreferredEngine(
  powerpointAvailable: boolean,
  libreofficeAvailable: boolean,
  pdfRasterizer: PdfRasterizerKind,
): PptxRenderEngine {
  if (powerpointAvailable) return 'powerpoint_com';
  if (libreofficeAvailable && pdfRasterizer !== 'none') return 'libreoffice_pdf';
  return 'text_fallback';
}

/**
 * Detecta e cacheia os motores de renderização de slides disponíveis no host.
 *
 * @param forceRefresh - Ignora o cache em memória e reexecuta a sondagem.
 * @returns Capacidades detectadas para renderização PPTX/PDF.
 */
export async function detectPptxRenderCapabilities(forceRefresh = false): Promise<PptxRenderCapabilities> {
  if (cachedCapabilities && !forceRefresh) {
    return cachedCapabilities;
  }

  const [powerpointAvailable, libreofficeBinary, pdfRasterizer] = await Promise.all([
    detectPowerPointComAvailability(),
    Promise.resolve(resolveLibreOfficeBinary()),
    Promise.resolve(detectPdfRasterizer()),
  ]);

  const libreofficeAvailable = Boolean(libreofficeBinary);
  const preferredEngine = resolvePreferredEngine(powerpointAvailable, libreofficeAvailable, pdfRasterizer);

  cachedCapabilities = {
    powerpointAvailable,
    libreofficeAvailable,
    pdfRasterizer,
    preferredEngine,
  };

  logger.info(cachedCapabilities, 'Capacidades de renderização PPTX detectadas');
  return cachedCapabilities;
}
