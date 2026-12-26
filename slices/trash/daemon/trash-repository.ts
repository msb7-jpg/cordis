/**
 * @module slices/trash/daemon/trash-repository
 * @description Repositório em disco para lixeira recuperável (`data/trash.json` + `.trash/`).
 */

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { createLogger } from '@cordis/core';
import {
  EMPTY_TRASH_STORE,
  TrashStoreSchema,
  type TrashItem,
  type TrashItemKind,
  type TrashStore,
} from '../contracts/trash-contracts';

const logger = createLogger('trash-repo');

/** Metadados opcionais recebidos ao registrar um item de mídia excluído. */
interface RecordDeletedMediaInput {
  name: string;
  kind?: TrashItemKind;
  metadata?: Record<string, unknown>;
}

function isPathInsideBase(baseDir: string, candidatePath: string): boolean {
  const normalizedBase = resolve(baseDir);
  const normalizedTarget = resolve(candidatePath);
  const rel = relative(normalizedBase, normalizedTarget);
  return rel !== '' && !rel.startsWith('..') && !rel.startsWith(`..${sep}`) && !resolve(rel).startsWith(`${sep}..`);
}

function ensureDirectory(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

function sanitizeBackupName(rawName: string): string {
  const base = basename(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base || 'item.bin';
}

/**
 * Repositório atômico para armazenamento e restauração de itens excluídos na lixeira.
 */
export class TrashRepository {
  private readonly storePath: string;
  private readonly trashDir: string;
  private readonly allowedBaseDir: string;

  /**
   * Inicializa o repositório da lixeira dentro do diretório de dados informado.
   *
   * @param dataDir - Diretório raiz de dados graváveis do daemon.
   */
  constructor(dataDir: string) {
    this.allowedBaseDir = resolve(dataDir);
    this.storePath = join(this.allowedBaseDir, 'data', 'trash.json');
    this.trashDir = join(this.allowedBaseDir, '.trash');
    ensureDirectory(dirname(this.storePath));
    ensureDirectory(this.trashDir);
  }

  /**
   * Lista todos os itens atualmente presentes na lixeira, do mais recente ao mais antigo.
   *
   * @returns Lista de itens recuperáveis validados via Zod v4.
   */
  public list(): TrashItem[] {
    return this.readStore().items;
  }

  /**
   * Registra um arquivo de mídia excluído copiando-o para `.trash/` antes da remoção original.
   *
   * @param filePath - Caminho absoluto do arquivo original no disco.
   * @param item - Metadados descritivos do item excluído.
   * @returns Registro criado na lixeira.
   */
  public recordDeletedMedia(filePath: string, item: RecordDeletedMediaInput): TrashItem {
    const resolvedSource = resolve(filePath);
    if (!isPathInsideBase(this.allowedBaseDir, resolvedSource)) {
      throw new Error('Caminho de origem fora do diretório de dados permitido.');
    }

    const entryId = `trash-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    let backupFileName: string | undefined;

    if (existsSync(resolvedSource)) {
      ensureDirectory(this.trashDir);
      backupFileName = `${entryId}-${sanitizeBackupName(resolvedSource)}`;
      const backupTarget = join(this.trashDir, backupFileName);
      copyFileSync(resolvedSource, backupTarget);
    }

    const entry: TrashItem = {
      id: entryId,
      kind: item.kind ?? 'MEDIA',
      name: item.name,
      originalPath: resolvedSource,
      backupFileName,
      metadata: item.metadata ?? {},
      deletedAt: new Date().toISOString(),
    };

    const store = this.readStore();
    this.writeStore({ version: 1, items: [entry, ...store.items] });
    logger.info({ id: entry.id, kind: entry.kind, name: entry.name }, 'Item movido para a lixeira');
    return entry;
  }

  /**
   * Registra um item lógico (como fluxo de automação ou deck sem arquivo) com snapshot em JSON.
   *
   * @param item - Metadados descritivos e tipo do item excluído.
   * @returns Registro criado na lixeira.
   */
  public recordDeletedLogicalItem(item: RecordDeletedMediaInput & { kind: TrashItemKind }): TrashItem {
    const entryId = `trash-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const entry: TrashItem = {
      id: entryId,
      kind: item.kind,
      name: item.name,
      metadata: item.metadata ?? {},
      deletedAt: new Date().toISOString(),
    };
    const store = this.readStore();
    this.writeStore({ version: 1, items: [entry, ...store.items] });
    logger.info({ id: entry.id, kind: entry.kind, name: entry.name }, 'Item lógico movido para a lixeira');
    return entry;
  }

  /**
   * Restaura um item da lixeira para o seu caminho original (quando disponível).
   *
   * @param id - Identificador do item na lixeira.
   * @returns Item restaurado ou `null` caso não exista.
   */
  public restore(id: string): TrashItem | null {
    const store = this.readStore();
    const target = store.items.find(entry => entry.id === id);
    if (!target) return null;

    if (target.backupFileName && target.originalPath) {
      const backupPath = resolve(this.trashDir, target.backupFileName);
      const originalPath = resolve(target.originalPath);
      if (!isPathInsideBase(this.trashDir, backupPath)) {
        throw new Error('Caminho de backup inválido na lixeira.');
      }
      if (!isPathInsideBase(this.allowedBaseDir, originalPath)) {
        throw new Error('Caminho original de restauração fora do diretório permitido.');
      }
      if (existsSync(backupPath)) {
        ensureDirectory(dirname(originalPath));
        copyFileSync(backupPath, originalPath);
        unlinkSync(backupPath);
      }
    }

    this.writeStore({ version: 1, items: store.items.filter(entry => entry.id !== id) });
    logger.info({ id: target.id, name: target.name }, 'Item restaurado da lixeira');
    return target;
  }

  /**
   * Remove permanentemente um item da lixeira e seu arquivo de backup.
   *
   * @param id - Identificador do item na lixeira.
   * @returns `true` se o item existia e foi removido, ou `false` caso contrário.
   */
  public removePermanently(id: string): boolean {
    const store = this.readStore();
    const target = store.items.find(entry => entry.id === id);
    if (!target) return false;

    this.deleteBackupFile(target.backupFileName);
    this.writeStore({ version: 1, items: store.items.filter(entry => entry.id !== id) });
    logger.info({ id: target.id, name: target.name }, 'Item excluído permanentemente da lixeira');
    return true;
  }

  /**
   * Esvazia completamente a lixeira removendo todos os backups e metadados.
   *
   * @returns Quantidade de itens removidos.
   */
  public empty(): number {
    const store = this.readStore();
    for (const entry of store.items) {
      this.deleteBackupFile(entry.backupFileName);
    }
    if (existsSync(this.trashDir)) {
      rmSync(this.trashDir, { recursive: true, force: true });
      ensureDirectory(this.trashDir);
    }
    this.writeStore(EMPTY_TRASH_STORE);
    logger.info({ removedCount: store.items.length }, 'Lixeira esvaziada');
    return store.items.length;
  }

  private deleteBackupFile(backupFileName?: string): void {
    if (!backupFileName) return;
    const backupPath = resolve(this.trashDir, backupFileName);
    if (!isPathInsideBase(this.trashDir, backupPath)) return;
    if (existsSync(backupPath)) {
      unlinkSync(backupPath);
    }
  }

  private readStore(): TrashStore {
    if (!existsSync(this.storePath)) {
      return EMPTY_TRASH_STORE;
    }
    try {
      const raw = readFileSync(this.storePath, 'utf-8');
      return TrashStoreSchema.parse(JSON.parse(raw));
    } catch (error) {
      logger.error({ error, storePath: this.storePath }, 'Falha ao ler trash.json; retornando lista vazia.');
      return EMPTY_TRASH_STORE;
    }
  }

  private writeStore(store: TrashStore): void {
    const validated = TrashStoreSchema.parse(store);
    ensureDirectory(dirname(this.storePath));
    const tempPath = `${this.storePath}.tmp`;
    try {
      writeFileSync(tempPath, JSON.stringify(validated, null, 2), 'utf-8');
      renameSync(tempPath, this.storePath);
    } catch (error) {
      if (existsSync(tempPath)) {
        unlinkSync(tempPath);
      }
      logger.error({ error, storePath: this.storePath }, 'Erro ao persistir trash.json de forma atômica');
      throw error;
    }
  }
}
