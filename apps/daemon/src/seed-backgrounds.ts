/**
 * @module cordis/daemon/seed-backgrounds
 * @description Copia fundos padrão empacotados do Cordis para os diretórios vazios de louvor e bíblia no primeiro boot.
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { createLogger } from '@cordis/core/logger';

const BACKGROUND_SCOPES: readonly string[] = ['worship', 'bible'];

/**
 * Popula os diretórios de fundo (`worship` e `bible`) com os assets padrão caso estejam vazios.
 *
 * @param seedRootDir - Diretório de origem contendo as subpastas `worship/` e `bible/`.
 * @param targetMediaDir - Diretório gravável `assets/media` do daemon.
 * @param logger - Instância estruturada de logger Pino.
 * @returns Quantidade total de arquivos copiados nesta execução.
 */
export function seedDefaultBackgrounds(
  seedRootDir: string,
  targetMediaDir: string,
  logger: ReturnType<typeof createLogger>,
): number {
  if (!existsSync(seedRootDir)) return 0;

  let copiedCount = 0;
  for (const scopeDir of BACKGROUND_SCOPES) {
    const sourceDir = join(seedRootDir, scopeDir);
    if (!existsSync(sourceDir)) continue;

    const targetDir = join(targetMediaDir, 'backgrounds', scopeDir);
    if (!existsSync(targetDir)) {
      mkdirSync(targetDir, { recursive: true });
    }

    const existingFiles = readdirSync(targetDir);
    if (existingFiles.length > 0) continue;

    const seedFiles = readdirSync(sourceDir);
    for (const fileName of seedFiles) {
      copyFileSync(join(sourceDir, fileName), join(targetDir, fileName));
      copiedCount += 1;
    }
  }

  if (copiedCount > 0) {
    logger.info({ copiedCount, seedRootDir }, 'Fundos padrão do Cordis populados no primeiro boot');
  }
  return copiedCount;
}
