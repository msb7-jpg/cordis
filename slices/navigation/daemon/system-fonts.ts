/**
 * @module slices/navigation/daemon/system-fonts
 * @description Leitor cross-platform de famílias tipográficas instaladas no sistema operacional com cache em memória.
 */

import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join } from 'node:path';
import { createLogger } from '@cordis/core/logger';

const logger = createLogger('system-fonts');
const FONT_EXTENSIONS: ReadonlySet<string> = new Set(['.ttf', '.otf', '.ttc', '.otc']);
const WINDOWS_PLATFORM = 'win32' as const;
const MAC_PLATFORM = 'darwin' as const;
const LINUX_PLATFORM = 'linux' as const;

let cachedFonts: string[] | null = null;

function normalizeFontNames(rawNames: string[]): string[] {
  const unique = new Set<string>();
  for (const rawName of rawNames) {
    const cleaned = rawName.replace(/\s+/g, ' ').trim();
    if (cleaned.length >= 2 && !cleaned.startsWith('.') && !cleaned.startsWith('@')) {
      unique.add(cleaned);
    }
  }
  return [...unique].sort((left, right) => left.localeCompare(right, 'pt-BR', { sensitivity: 'base' }));
}

function readLinuxFonts(): string[] {
  const proc = Bun.spawnSync(['fc-list', ':', 'family'], { stdout: 'pipe', stderr: 'pipe' });
  if (proc.exitCode !== 0) {
    logger.warn({ exitCode: proc.exitCode }, 'fc-list retornou erro ao listar fontes do sistema');
    return [];
  }
  const output = new TextDecoder().decode(proc.stdout);
  const families: string[] = [];
  for (const line of output.split(/\r?\n/)) {
    for (const part of line.split(',')) {
      families.push(part);
    }
  }
  return normalizeFontNames(families);
}

function stripWindowsFontSuffix(label: string): string {
  return label
    .replace(/\s*\((?:TrueType|OpenType|All Res|VGA Res)\)\s*$/i, '')
    .replace(/\s+(?:Regular|Bold|Italic|Bold Italic|Light|Medium|SemiBold|Semibold|Thin|Black|ExtraBold)$/i, '')
    .trim();
}

function readWindowsFonts(): string[] {
  const proc = Bun.spawnSync(['reg', 'query', 'HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts', '/s'], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (proc.exitCode !== 0) {
    logger.warn({ exitCode: proc.exitCode }, 'reg query retornou erro ao listar fontes do Windows');
    return [];
  }
  const output = new TextDecoder().decode(proc.stdout);
  const families: string[] = [];
  for (const line of output.split(/\r?\n/)) {
    const match = /^\s*(.+?)\s+REG_(?:SZ|EXPAND_SZ)\s+/i.exec(line);
    const rawLabel = match?.[1];
    if (!rawLabel) continue;
    for (const part of rawLabel.split('&')) {
      families.push(stripWindowsFontSuffix(part));
    }
  }
  return normalizeFontNames(families);
}

function readMacFonts(): string[] {
  const fontDirs = ['/System/Library/Fonts', '/Library/Fonts', join(homedir(), 'Library', 'Fonts')];
  const families: string[] = [];
  for (const dir of fontDirs) {
    if (!existsSync(dir)) continue;
    try {
      for (const entry of readdirSync(dir)) {
        const ext = extname(entry).toLowerCase();
        if (!FONT_EXTENSIONS.has(ext)) continue;
        const baseName = entry
          .slice(0, -ext.length)
          .replace(/[-_](?:Regular|Bold|Italic|BoldItalic|Light|Medium|SemiBold)$/i, '');
        families.push(baseName);
      }
    } catch (error: unknown) {
      logger.warn({ error, dir }, 'Falha ao ler diretório de fontes do macOS');
    }
  }
  return normalizeFontNames(families);
}

/**
 * Lista as famílias tipográficas instaladas no sistema operacional com cache em memória.
 *
 * @param forceRefresh - Quando verdadeiro, descarta o cache e relê as fontes do SO.
 * @returns Lista ordenada e sem duplicatas de nomes de famílias tipográficas.
 */
export function listSystemFonts(forceRefresh = false): string[] {
  if (cachedFonts && !forceRefresh) {
    return cachedFonts;
  }

  try {
    if (process.platform === LINUX_PLATFORM) {
      cachedFonts = readLinuxFonts();
    } else if (process.platform === WINDOWS_PLATFORM) {
      cachedFonts = readWindowsFonts();
    } else if (process.platform === MAC_PLATFORM) {
      cachedFonts = readMacFonts();
    } else {
      cachedFonts = [];
    }
  } catch (error: unknown) {
    logger.warn({ error, platform: process.platform }, 'Falha ao enumerar fontes instaladas do sistema');
    cachedFonts = [];
  }

  return cachedFonts;
}
