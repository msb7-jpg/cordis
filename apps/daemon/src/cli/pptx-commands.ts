/**
 * @module cordis/daemon/cli/pptx-commands
 * @description Registro Commander para listagem e busca de apresentações PPTX e PDF (`pptx list`).
 */

import type { Command } from 'commander';
import { requestApi, resolveCliContext } from './client';

/**
 * Registra os comandos de apresentações PPTX/PDF (`pptx list`) no programa Commander.
 *
 * @param program - Instância raiz do Commander.
 */
export function registerPptxCommands(program: Command): void {
  const pptx = program.command('pptx').description('Consulta de apresentações PPTX e PDF');

  pptx
    .command('list')
    .description('Lista apresentações disponíveis com filtros opcionais')
    .option('--folder <pasta>', 'Filtra por pasta relativa')
    .option('--q <termo>', 'Busca por título, ID ou nome do arquivo')
    .action(async (options: { folder?: string; q?: string }, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<{
        ok: boolean;
        data: Array<{ id: string; title: string; filename?: string; format: string; folder?: string }>;
      }>(context, '/api/pptx');
      let filtered = result.data;
      if (options.folder) {
        const folderLower = options.folder.toLowerCase();
        filtered = filtered.filter(deck => (deck.folder ?? '').toLowerCase() === folderLower);
      }
      if (options.q) {
        const queryLower = options.q.toLowerCase();
        filtered = filtered.filter(
          deck =>
            deck.title.toLowerCase().includes(queryLower) ||
            deck.id.toLowerCase().includes(queryLower) ||
            (deck.filename?.toLowerCase().includes(queryLower) ?? false) ||
            (deck.folder?.toLowerCase().includes(queryLower) ?? false),
        );
      }
      if (context.isJson) {
        console.log(JSON.stringify({ ok: true, data: filtered }));
        return;
      }
      for (const deck of filtered) {
        console.log(`  [${deck.id}] ${deck.title} (${deck.format})${deck.folder ? ` — ${deck.folder}` : ''}`);
      }
    });
}
