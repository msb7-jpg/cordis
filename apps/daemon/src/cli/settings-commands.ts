/**
 * @module cordis/daemon/cli/settings-commands
 * @description Registro Commander para leitura e atualização JSONC segura de `settings.json` (incluindo tema).
 */

import type { Command } from 'commander';
import type { CliContext } from './client';
import { exitWithCliError, requestApi, resolveCliContext } from './client';

function buildNestedPatch(dotPath: string, parsedValue: unknown): Record<string, unknown> {
  const segments = dotPath
    .split('.')
    .map(part => part.trim())
    .filter(Boolean);
  if (segments.length < 2) {
    throw new Error('Use o formato seção.chave (ex.: theme.textColor, bible.defaultVersion, topbar.slots).');
  }
  const root: Record<string, unknown> = {};
  let cursor: Record<string, unknown> = root;
  for (let index = 0; index < segments.length - 1; index += 1) {
    const key = segments[index];
    if (!key) continue;
    const next: Record<string, unknown> = {};
    cursor[key] = next;
    cursor = next;
  }
  const leafKey = segments[segments.length - 1];
  if (leafKey) {
    cursor[leafKey] = parsedValue;
  }
  return root;
}

function parseCliValue(rawValue: string): unknown {
  try {
    return JSON.parse(rawValue);
  } catch {
    return rawValue;
  }
}

async function handleGetSettings(context: CliContext): Promise<void> {
  const result = await requestApi<{ ok: boolean; data: Record<string, unknown> }>(context, '/api/settings');
  console.log(JSON.stringify(result, null, 2));
}

/**
 * Registra o grupo de comandos `settings` para gerenciamento de `settings.json` (JSONC) e schema.
 *
 * @param program - Instância raiz do Commander.
 */
export function registerSettingsCommands(program: Command): void {
  const settings = program
    .command('settings')
    .description('Gerencia configurações globais e tema (settings.json)')
    .action(async (_opts, cmd: Command) => {
      await handleGetSettings(resolveCliContext(cmd));
    });

  settings
    .command('get')
    .description('Exibe o objeto de configurações ativo')
    .action(async (_opts, cmd: Command) => {
      await handleGetSettings(resolveCliContext(cmd));
    });

  settings
    .command('raw')
    .description('Exibe o conteúdo bruto JSONC de settings.json')
    .action(async (_opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<{ ok: boolean; data: { content: string } }>(context, '/api/settings/raw');
      if (context.isJson) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        process.stdout.write(result.data.content);
      }
    });

  settings
    .command('schema')
    .description('Exibe o JSON Schema das configurações')
    .action(async (_opts, cmd: Command) => {
      const result = await requestApi<{ ok: boolean; data: Record<string, unknown> }>(
        resolveCliContext(cmd),
        '/api/settings/schema',
      );
      console.log(JSON.stringify(result, null, 2));
    });

  settings
    .command('set <dotPath> <valor...>')
    .description('Atualiza um campo em settings.json preservando comentários JSONC')
    .action(async (dotPath: string, valueParts: string[], _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const rawValue = valueParts.join(' ');
      let patch: Record<string, unknown>;
      try {
        patch = buildNestedPatch(dotPath, parseCliValue(rawValue));
      } catch (error: unknown) {
        exitWithCliError(context, 'INVALID_ARGUMENT', error instanceof Error ? error.message : 'Caminho inválido.');
      }
      const result = await requestApi<{ ok: boolean; data: Record<string, unknown> }>(context, '/api/settings', {
        method: 'POST',
        body: JSON.stringify(patch),
      });
      if (context.isJson) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        console.log(`\x1b[32m✔\x1b[0m Configuração atualizada: ${dotPath} = ${rawValue}`);
      }
    });
}
