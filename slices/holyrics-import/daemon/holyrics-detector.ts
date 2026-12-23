/**
 * @module slices/holyrics-import/daemon/holyrics-detector
 * @description Detecta automaticamente instalações locais do Holyrics no host (Windows, WSL, Linux e macOS) sem intervenção manual.
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import type { DetectedHolyricsInstall } from '../contracts/holyrics-import-contracts';

const MARKER_FILES = ['database.db', 'set.hly', 'themes.hly', 'history.json', 'config.properties'];

function isDirectory(targetPath: string): boolean {
  try {
    return existsSync(targetPath) && statSync(targetPath).isDirectory();
  } catch {
    return false;
  }
}

function isRegularFile(targetPath: string): boolean {
  try {
    return existsSync(targetPath) && statSync(targetPath).isFile();
  } catch {
    return false;
  }
}

function collectCandidatePaths(): string[] {
  const candidates = new Set<string>();
  const home = homedir();
  const cwd = process.cwd();

  candidates.add(resolve(cwd, 'Holyrics', 'files'));
  candidates.add(resolve(cwd, '..', 'Holyrics', 'files'));
  candidates.add(resolve(cwd, '..', '..', 'Holyrics', 'files'));
  candidates.add(resolve(home, 'Holyrics', 'files'));
  candidates.add(resolve(home, '.holyrics', 'files'));

  if (process.platform === 'win32') {
    const envRoots = [
      process.env.PROGRAMFILES,
      process.env['PROGRAMFILES(X86)'],
      process.env.LOCALAPPDATA,
      process.env.APPDATA,
      process.env.USERPROFILE,
    ].filter((entry): entry is string => Boolean(entry));
    candidates.add('C:\\Holyrics\\files');
    candidates.add('D:\\Holyrics\\files');
    for (const root of envRoots) candidates.add(join(root, 'Holyrics', 'files'));
    return Array.from(candidates);
  }

  candidates.add('/opt/Holyrics/files');
  candidates.add('/Applications/Holyrics/files');
  candidates.add('/mnt/c/Holyrics/files');
  candidates.add('/mnt/d/Holyrics/files');
  candidates.add('/mnt/c/Program Files/Holyrics/files');
  candidates.add('/mnt/c/Program Files (x86)/Holyrics/files');

  const wslUsersDir = '/mnt/c/Users';
  if (isDirectory(wslUsersDir)) {
    try {
      for (const userEntry of readdirSync(wslUsersDir, { withFileTypes: true })) {
        if (!userEntry.isDirectory()) continue;
        candidates.add(join(wslUsersDir, userEntry.name, 'Holyrics', 'files'));
        candidates.add(join(wslUsersDir, userEntry.name, 'AppData', 'Local', 'Holyrics', 'files'));
        candidates.add(join(wslUsersDir, userEntry.name, 'AppData', 'Roaming', 'Holyrics', 'files'));
      }
    } catch {
      // Sem permissão para listar /mnt/c/Users — ignora silenciosamente.
    }
  }

  return Array.from(candidates);
}

function inspectInstallCandidate(filesPath: string): DetectedHolyricsInstall | null {
  if (!isDirectory(filesPath)) return null;
  const parentDir = dirname(filesPath);
  const foundMarkers: string[] = [];

  for (const marker of MARKER_FILES) {
    if (isRegularFile(join(filesPath, marker)) || isRegularFile(join(parentDir, marker))) {
      foundMarkers.push(marker);
    }
  }

  const hasMediaDir = isDirectory(join(filesPath, 'media')) || isDirectory(join(filesPath, 'videos'));
  if (foundMarkers.length === 0 && !hasMediaDir) return null;

  return {
    path: filesPath,
    parentConfigPath: isRegularFile(join(parentDir, 'config.properties'))
      ? join(parentDir, 'config.properties')
      : undefined,
    markers: hasMediaDir ? [...foundMarkers, 'media/'] : foundMarkers,
    hasDatabase: isRegularFile(join(filesPath, 'database.db')),
    hasSettings: isRegularFile(join(filesPath, 'set.hly')),
    hasThemes: isRegularFile(join(filesPath, 'themes.hly')),
    hasHistory: isRegularFile(join(filesPath, 'history.json')),
  };
}

/**
 * Procura automaticamente instalações do Holyrics no host atual.
 *
 * @returns Lista de instalações válidas encontradas, priorizando as que possuem `database.db` ou `set.hly`.
 */
export function detectHolyricsInstalls(): DetectedHolyricsInstall[] {
  const found: DetectedHolyricsInstall[] = [];
  const seen = new Set<string>();

  for (const candidate of collectCandidatePaths()) {
    const normalized = resolve(candidate);
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    const inspected = inspectInstallCandidate(normalized);
    if (inspected) found.push(inspected);
  }

  return found.sort((first, second) => second.markers.length - first.markers.length);
}
