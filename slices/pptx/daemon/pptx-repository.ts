/**
 * @module slices/pptx/daemon/pptx-repository
 * @description Repositório atômico para apresentações PPTX/PDF e gerenciamento isolado de pastas na raiz `assets/media/files/`.
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { z } from 'zod';
import { PptxPresentationSchema, type PptxPresentation } from '../contracts/pptx-contracts';
import { comparePptxDecks, comparePptxNames } from '../contracts/pptx-sort-helpers';
import { persistDataUrlSlidesToDisk, removeDeckRenderDir } from './pptx-render-storage';

/**
 * Repositório de apresentações `.pptx` e `.pdf` com persistência em JSON atômico e arquivos em `assets/media/files/`.
 */
export class PptxRepository {
  private readonly filePath: string;
  private readonly filesDirectory: string;

  /**
   * Inicializa o repositório apontando para `pptx-decks.json` e a raiz isolada `assets/media/files/`.
   *
   * @param customFilePath - Caminho opcional do arquivo JSON de decks.
   * @param customFilesDirectory - Caminho opcional da pasta física para arquivos `.pptx`/`.pdf`.
   */
  constructor(customFilePath?: string, customFilesDirectory?: string) {
    this.filePath = customFilePath || resolve(process.cwd(), 'data/pptx-decks.json');
    this.filesDirectory = customFilesDirectory || resolve(process.cwd(), 'assets/media/files');
    this.ensureSeed();
  }

  /**
   * Retorna o diretório raiz absoluto de apresentações/arquivos ou de uma subpasta segura.
   *
   * @param subFolder - Subpasta relativa opcional.
   * @returns Caminho absoluto validado no disco.
   */
  public getFilesDirectory(subFolder?: string): string {
    if (!existsSync(this.filesDirectory)) {
      mkdirSync(this.filesDirectory, { recursive: true });
    }
    if (!subFolder || !subFolder.trim()) {
      return this.filesDirectory;
    }
    return this.resolveSafePath(subFolder);
  }

  /**
   * Lista todas as apresentações salvas.
   *
   * @returns Lista ordenada de `PptxPresentation`.
   */
  public listAll(): PptxPresentation[] {
    try {
      if (!existsSync(this.filePath)) {
        return [];
      }
      const rawContent = readFileSync(this.filePath, 'utf-8');
      const parsed = z.array(PptxPresentationSchema).safeParse(JSON.parse(rawContent));
      return parsed.success ? [...parsed.data].sort(comparePptxDecks) : [];
    } catch {
      return [];
    }
  }

  /**
   * Busca uma apresentação pelo seu ID.
   *
   * @param id - Identificador único da apresentação.
   * @returns Apresentação encontrada ou null.
   */
  public getById(id: string): PptxPresentation | null {
    const allDecks = this.listAll();
    return allDecks.find(deck => deck.id === id) || null;
  }

  /**
   * Salva ou atualiza uma apresentação no repositório (opcionalmente persistindo o arquivo binário em disco).
   *
   * @param presentation - Objeto validado da apresentação.
   * @param rawBytes - Bytes opcionais do arquivo `.pptx`/`.pdf` original para salvar em `files/`.
   * @returns A apresentação salva.
   */
  public savePresentation(presentation: PptxPresentation, rawBytes?: Uint8Array): PptxPresentation {
    const folder = this.sanitizeFolderPath(presentation.folder || '');
    let resolvedFilePath = presentation.filePath;

    if (rawBytes && rawBytes.byteLength > 0) {
      const targetDir = folder ? this.resolveSafePath(folder) : this.getFilesDirectory();
      if (!existsSync(targetDir)) {
        mkdirSync(targetDir, { recursive: true });
      }
      const safeFilename = presentation.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
      let diskPath = join(targetDir, safeFilename);
      if (existsSync(diskPath)) {
        const ext = extname(safeFilename);
        const base = basename(safeFilename, ext);
        diskPath = join(targetDir, `${base}-${Date.now()}${ext}`);
      }
      writeFileSync(diskPath, rawBytes);
      resolvedFilePath = diskPath;
    }

    const normalizedSlides = persistDataUrlSlidesToDisk(
      this.getFilesDirectory(),
      presentation.id,
      presentation.slides,
      presentation.renderedAt ?? Date.now(),
    );

    const validated = PptxPresentationSchema.parse({
      ...presentation,
      slides: normalizedSlides,
      folder: folder || undefined,
      filePath: resolvedFilePath,
    });
    const allDecks = this.listAll().filter(item => item.id !== validated.id);
    const updatedList = [validated, ...allDecks];
    this.writeAtomic(updatedList);
    return validated;
  }

  /**
   * Remove múltiplas apresentações em lote.
   *
   * @param ids - Lista de IDs de apresentações a excluir.
   * @returns Lista atualizada de apresentações restantes.
   */
  public deletePresentations(ids: string[]): PptxPresentation[] {
    const idSet = new Set(ids);
    const current = this.listAll();
    for (const item of current) {
      if (!idSet.has(item.id)) continue;
      if (item.filePath && existsSync(item.filePath)) {
        try {
          unlinkSync(item.filePath);
        } catch {
          // Ignora falha de remoção física
        }
      }
      removeDeckRenderDir(this.filesDirectory, item.id);
    }
    const remaining = current.filter(item => !idSet.has(item.id));
    this.writeAtomic(remaining);
    return remaining;
  }

  /**
   * Renomeia uma apresentação existente.
   *
   * @param id - Identificador da apresentação.
   * @param newTitle - Novo título desejado.
   * @returns Apresentação atualizada ou null caso não encontrada.
   */
  public renamePresentation(id: string, newTitle: string): PptxPresentation | null {
    const allDecks = this.listAll();
    const target = allDecks.find(item => item.id === id);
    if (!target) return null;
    target.title = newTitle.trim() || target.title;
    this.writeAtomic(allDecks);
    return target;
  }

  /**
   * Lista todas as subpastas reais em `assets/media/files/`.
   *
   * @returns Lista ordenada de caminhos relativos de subpastas.
   */
  public listFolders(): string[] {
    const root = this.getFilesDirectory();
    const folders: string[] = [];
    const walk = (dir: string) => {
      const entries = readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        const full = join(dir, entry.name);
        const rel = relative(root, full).split(sep).join('/');
        folders.push(rel);
        walk(full);
      }
    };
    walk(root);
    return folders.sort(comparePptxNames);
  }

  /**
   * Cria uma nova subpasta em `assets/media/files/`.
   *
   * @param folderPath - Caminho relativo da nova pasta.
   * @returns Caminho sanitizado criado.
   */
  public createFolder(folderPath: string): string {
    const safeName = this.sanitizeFolderPath(folderPath);
    if (!safeName) {
      throw new Error('Nome de pasta inválido');
    }
    const target = this.resolveSafePath(safeName);
    mkdirSync(target, { recursive: true });
    return safeName;
  }

  /**
   * Renomeia uma subpasta em `assets/media/files/` e atualiza as apresentações contidas nela.
   *
   * @param folderPath - Caminho relativo atual da pasta.
   * @param newName - Novo nome da pasta.
   * @returns Novo caminho relativo após a renomeação.
   */
  public renameFolder(folderPath: string, newName: string): string {
    const cleanSource = this.sanitizeFolderPath(folderPath);
    const source = this.resolveSafePath(cleanSource);
    if (!existsSync(source)) {
      throw new Error('Pasta não encontrada');
    }
    const cleanName = newName.trim().replace(/[<>:"/\\|?*]/g, '_');
    if (!cleanName) throw new Error('Nome de pasta inválido');

    const target = join(dirname(source), cleanName);
    renameSync(source, target);
    const nextFolderRel = relative(this.filesDirectory, target).split(sep).join('/');

    const decks = this.listAll().map(deck => {
      if (!deck.folder) return deck;
      if (deck.folder === cleanSource || deck.folder.startsWith(`${cleanSource}/`)) {
        const updatedFolder =
          deck.folder === cleanSource ? nextFolderRel : `${nextFolderRel}${deck.folder.slice(cleanSource.length)}`;
        const updatedPath = deck.filePath
          ? join(this.filesDirectory, updatedFolder, basename(deck.filePath))
          : deck.filePath;
        return { ...deck, folder: updatedFolder, filePath: updatedPath };
      }
      return deck;
    });
    this.writeAtomic(decks);
    return nextFolderRel;
  }

  /**
   * Remove uma subpasta em `assets/media/files/` e as apresentações contidas nela.
   *
   * @param folderPath - Caminho relativo da pasta a remover.
   * @returns Verdadeiro se removida com sucesso.
   */
  public deleteFolder(folderPath: string): boolean {
    const cleanSource = this.sanitizeFolderPath(folderPath);
    const target = this.resolveSafePath(cleanSource);
    if (!existsSync(target) || target === resolve(this.filesDirectory)) {
      return false;
    }
    rmSync(target, { recursive: true, force: true });
    const allDecks = this.listAll();
    const removed = allDecks.filter(
      deck => deck.folder === cleanSource || (deck.folder && deck.folder.startsWith(`${cleanSource}/`)),
    );
    for (const deck of removed) {
      removeDeckRenderDir(this.filesDirectory, deck.id);
    }
    const remaining = allDecks.filter(
      deck => deck.folder !== cleanSource && !(deck.folder && deck.folder.startsWith(`${cleanSource}/`)),
    );
    this.writeAtomic(remaining);
    return true;
  }

  /**
   * Move apresentações selecionadas para outra subpasta em `assets/media/files/`.
   *
   * @param ids - IDs das apresentações a mover.
   * @param targetFolder - Pasta de destino (`''` para raiz).
   * @returns Lista completa de apresentações atualizada.
   */
  public movePresentations(ids: string[], targetFolder: string): PptxPresentation[] {
    const cleanFolder = this.sanitizeFolderPath(targetFolder);
    const destDir = cleanFolder ? this.resolveSafePath(cleanFolder) : this.getFilesDirectory();
    if (!existsSync(destDir)) {
      mkdirSync(destDir, { recursive: true });
    }

    const idSet = new Set(ids);
    const updated = this.listAll().map(deck => {
      if (!idSet.has(deck.id)) return deck;
      let nextFilePath = deck.filePath;
      if (deck.filePath && existsSync(deck.filePath)) {
        const fileName = basename(deck.filePath);
        let candidate = join(destDir, fileName);
        if (candidate !== deck.filePath) {
          if (existsSync(candidate)) {
            const ext = extname(fileName);
            const base = basename(fileName, ext);
            candidate = join(destDir, `${base}-${Date.now()}${ext}`);
          }
          renameSync(deck.filePath, candidate);
          nextFilePath = candidate;
        }
      }
      return {
        ...deck,
        folder: cleanFolder || undefined,
        filePath: nextFilePath,
      };
    });
    this.writeAtomic(updated);
    return updated;
  }

  private sanitizeFolderPath(folderPath: string): string {
    return folderPath
      .split('/')
      .map(seg => seg.trim().replace(/[<>:"|?*\\]/g, '_'))
      .filter(Boolean)
      .join('/');
  }

  private resolveSafePath(relativePath: string): string {
    const baseDir = resolve(this.getFilesDirectory());
    const cleaned = relativePath.replace(/^[/\\]+/, '');
    const target = resolve(baseDir, cleaned);
    if (target !== baseDir && !target.startsWith(baseDir + sep)) {
      throw new Error('Caminho inválido fora do diretório de arquivos');
    }
    return target;
  }

  private ensureSeed(): void {
    this.getFilesDirectory();
    if (!existsSync(this.filePath)) {
      this.writeAtomic([]);
    }
  }

  private writeAtomic(decks: PptxPresentation[]): void {
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${this.filePath}.tmp`;
    writeFileSync(tempPath, JSON.stringify(decks, null, 2), 'utf-8');
    renameSync(tempPath, this.filePath);
  }
}
