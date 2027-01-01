/**
 * @module slices/navigation/ui/__tests__/tauri-acl.test
 * @description Garante paridade entre comandos Rust registrados, `AppManifest` em `build.rs` e `capabilities/default.json`.
 */

import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dir, '../../../..');
const LIB_RS_PATH = resolve(REPO_ROOT, 'apps/ui/src-tauri/src/lib.rs');
const BUILD_RS_PATH = resolve(REPO_ROOT, 'apps/ui/src-tauri/build.rs');
const CAPABILITY_PATH = resolve(REPO_ROOT, 'apps/ui/src-tauri/capabilities/default.json');

function extractRegisteredCommands(libSource: string): string[] {
  const match = libSource.match(/tauri::generate_handler!\[([\s\S]*?)\]/);
  if (!match?.[1]) {
    throw new Error('Bloco tauri::generate_handler! não encontrado em src-tauri/src/lib.rs');
  }
  return match[1]
    .split(',')
    .map(entry => entry.trim())
    .filter(Boolean)
    .map(entry => {
      const segments = entry.split('::');
      return segments[segments.length - 1] ?? entry;
    });
}

function extractManifestCommands(buildSource: string): string[] {
  const match = buildSource.match(/AppManifest::new\(\)\.commands\(&\[([\s\S]*?)\]\)/);
  if (!match?.[1]) {
    throw new Error('Bloco AppManifest::new().commands(...) não encontrado em src-tauri/build.rs');
  }
  return Array.from(match[1].matchAll(/"([^"]+)"/g), found => found[1] ?? '').filter(Boolean);
}

describe('Tauri ACL parity', () => {
  it('declara todos os comandos customizados em build.rs e permite-os em capabilities/default.json', () => {
    const libSource = readFileSync(LIB_RS_PATH, 'utf8');
    const buildSource = readFileSync(BUILD_RS_PATH, 'utf8');
    const capability = JSON.parse(readFileSync(CAPABILITY_PATH, 'utf8')) as { permissions: string[] };

    const registeredCommands = extractRegisteredCommands(libSource);
    const manifestCommands = extractManifestCommands(buildSource);
    const permissionSet = new Set(capability.permissions);

    expect(registeredCommands.length).toBeGreaterThan(0);
    expect(registeredCommands).toContain('prepare_app_update');

    for (const commandName of registeredCommands) {
      expect(manifestCommands).toContain(commandName);
      const expectedPermission = `allow-${commandName.replaceAll('_', '-')}`;
      expect(permissionSet.has(expectedPermission)).toBe(true);
    }
  });
});
