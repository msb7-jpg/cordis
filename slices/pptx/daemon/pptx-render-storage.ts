/**
 * @module slices/pptx/daemon/pptx-render-storage
 * @description Armazenamento seguro em disco de slides rasterizados em `assets/media/files/.renders/<deckId>/`.
 */

import { existsSync, mkdirSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import type { PptxSlide } from '../contracts/pptx-contracts';

const RM_RETRY_OPTIONS = { recursive: true, force: true, maxRetries: 5, retryDelay: 100 } as const;
const LOCK_ERROR_CODES = new Set(['EBUSY', 'EPERM', 'EACCES']);

function isLockIoError(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  if (code && LOCK_ERROR_CODES.has(code)) return true;
  const message = error instanceof Error ? error.message : String(error);
  return /EBUSY|EPERM|EACCES|resource busy|locked/i.test(message);
}

const IO_ERROR_MESSAGES: Partial<Record<string, string>> = {
  EBUSY:
    'Os arquivos desta apresentação estão em uso por outro programa (como PowerPoint ou antivírus). Aguarde alguns segundos e tente novamente.',
  EPERM:
    'Sem permissão para atualizar os arquivos temporários desta apresentação. Feche programas que estejam usando a pasta e tente novamente.',
  EACCES:
    'Sem permissão para atualizar os arquivos temporários desta apresentação. Feche programas que estejam usando a pasta e tente novamente.',
  ENOENT: 'Arquivo original da apresentação não encontrado em disco.',
};

/**
 * Converte erros de sistema de arquivos (`EBUSY`, `EPERM`, `EACCES`, `ENOENT`) em mensagens amigáveis em português.
 *
 * @param error - Erro original capturado em I/O.
 * @param fallback - Mensagem padrão quando o código não é mapeado.
 * @returns Mensagem segura para exibição ao operador.
 */
export function formatPptxIoError(
  error: unknown,
  fallback = 'Falha ao processar os arquivos da apresentação.',
): string {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  if (code && IO_ERROR_MESSAGES[code]) {
    return IO_ERROR_MESSAGES[code]!;
  }
  const rawMessage = error instanceof Error ? error.message : String(error);
  if (/EBUSY|resource busy|locked/i.test(rawMessage)) {
    return IO_ERROR_MESSAGES.EBUSY!;
  }
  return fallback;
}

function clearDirectoryFilesFallback(directory: string): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      rmSync(entryPath, RM_RETRY_OPTIONS);
    } else {
      unlinkSync(entryPath);
    }
  }
}

const RENDERS_DIR_NAME = '.renders';
const SAFE_DECK_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const SLIDE_EXTENSIONS = [
  { ext: 'png', mimeType: 'image/png' },
  { ext: 'jpg', mimeType: 'image/jpeg' },
  { ext: 'webp', mimeType: 'image/webp' },
] as const;

const DATA_URL_IMAGE_PATTERN = /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i;

const MIME_TO_EXT: Record<string, string> = {
  png: 'png',
  jpeg: 'jpg',
  jpg: 'jpg',
  webp: 'webp',
};

interface ResolvedSlideFile {
  filePath: string;
  mimeType: string;
}

/**
 * Formata o nome canônico de um arquivo de slide (`slide-000.png`).
 *
 * @param slideIndex - Índice base 0 do slide.
 * @param extension - Extensão do arquivo sem ponto (`png`, `jpg`, `webp`).
 * @returns Nome canônico do arquivo.
 */
export function formatSlideFilename(slideIndex: number, extension: string): string {
  return `slide-${String(slideIndex).padStart(3, '0')}.${extension}`;
}

/**
 * Constrói a URL HTTP servida pelo daemon para um slide rasterizado.
 *
 * @param deckId - Identificador da apresentação.
 * @param slideIndex - Índice base 0 do slide.
 * @param cacheBust - Carimbo de versão para invalidação de cache no navegador.
 * @returns Caminho relativo da rota `/api/pptx/slides/...`.
 */
export function buildSlideImageUrl(deckId: string, slideIndex: number, cacheBust: number): string {
  return `/api/pptx/slides/${encodeURIComponent(deckId)}/${slideIndex}?v=${cacheBust}`;
}

/**
 * Valida o identificador da apresentação e retorna o caminho seguro dentro de `.renders/`.
 *
 * @param filesDirectory - Diretório raiz `assets/media/files/`.
 * @param deckId - Identificador da apresentação.
 * @returns Caminho absoluto validado do diretório do deck.
 */
export function resolveDeckRenderDir(filesDirectory: string, deckId: string): string {
  if (!SAFE_DECK_ID_PATTERN.test(deckId)) {
    throw new Error('Identificador de apresentação inválido');
  }
  const rendersRoot = resolve(filesDirectory, RENDERS_DIR_NAME);
  const deckDir = resolve(rendersRoot, deckId);
  if (deckDir !== rendersRoot && !deckDir.startsWith(rendersRoot + sep)) {
    throw new Error('Caminho de renderização inválido');
  }
  return deckDir;
}

/**
 * Limpa renderizações antigas e prepara um diretório vazio para um deck.
 *
 * @param filesDirectory - Diretório raiz `assets/media/files/`.
 * @param deckId - Identificador da apresentação.
 * @returns Caminho absoluto preparado para gravação dos slides.
 */
export function prepareDeckRenderDir(filesDirectory: string, deckId: string): string {
  const deckDir = resolveDeckRenderDir(filesDirectory, deckId);
  if (existsSync(deckDir)) {
    try {
      rmSync(deckDir, RM_RETRY_OPTIONS);
    } catch (error: unknown) {
      if (!isLockIoError(error)) throw error;
      clearDirectoryFilesFallback(deckDir);
    }
  }
  mkdirSync(deckDir, { recursive: true });
  return deckDir;
}

/**
 * Remove o diretório de slides rasterizados de um deck excluído.
 *
 * @param filesDirectory - Diretório raiz `assets/media/files/`.
 * @param deckId - Identificador da apresentação.
 */
export function removeDeckRenderDir(filesDirectory: string, deckId: string): void {
  if (!SAFE_DECK_ID_PATTERN.test(deckId)) return;
  const deckDir = resolveDeckRenderDir(filesDirectory, deckId);
  if (existsSync(deckDir)) {
    rmSync(deckDir, RM_RETRY_OPTIONS);
  }
}

/**
 * Extrai imagens `data:image/...;base64,...` de uma lista de slides para arquivos em disco e substitui por URL HTTP.
 *
 * @param filesDirectory - Diretório raiz `assets/media/files/`.
 * @param deckId - Identificador da apresentação.
 * @param slides - Lâminas recebidas (ex.: PDF renderizado no cliente).
 * @param cacheBust - Carimbo de versão da renderização.
 * @returns Lista de slides atualizada com URLs HTTP leves.
 */
export function persistDataUrlSlidesToDisk(
  filesDirectory: string,
  deckId: string,
  slides: PptxSlide[],
  cacheBust: number,
): PptxSlide[] {
  const hasDataUrl = slides.some(slide => slide.imageUrl?.startsWith('data:image/'));
  if (!hasDataUrl) return slides;

  const deckDir = prepareDeckRenderDir(filesDirectory, deckId);
  return slides.map((slide, fallbackIndex) => {
    const imageUrl = slide.imageUrl;
    if (!imageUrl) return slide;
    const match = imageUrl.match(DATA_URL_IMAGE_PATTERN);
    const rawFormat = match?.[1]?.toLowerCase();
    const base64Payload = match?.[2];
    if (!rawFormat || !base64Payload) return slide;

    const ext = MIME_TO_EXT[rawFormat] ?? 'png';
    const slideIndex = slide.index >= 0 ? slide.index : fallbackIndex;
    const diskFile = join(deckDir, formatSlideFilename(slideIndex, ext));
    writeFileSync(diskFile, Buffer.from(base64Payload, 'base64'));
    return {
      ...slide,
      index: slideIndex,
      imageUrl: buildSlideImageUrl(deckId, slideIndex, cacheBust),
    };
  });
}

/**
 * Localiza o arquivo de imagem correspondente a um slide específico validando contenção de caminho.
 *
 * @param filesDirectory - Diretório raiz `assets/media/files/`.
 * @param deckId - Identificador da apresentação.
 * @param slideIndex - Índice numérico inteiro não-negativo do slide.
 * @returns Caminho absoluto e tipo MIME, ou null se não encontrado.
 */
export function resolveRenderedSlideFile(
  filesDirectory: string,
  deckId: string,
  slideIndex: number,
): ResolvedSlideFile | null {
  if (!Number.isInteger(slideIndex) || slideIndex < 0) {
    return null;
  }
  const deckDir = resolveDeckRenderDir(filesDirectory, deckId);
  for (const candidate of SLIDE_EXTENSIONS) {
    const filePath = resolve(deckDir, formatSlideFilename(slideIndex, candidate.ext));
    if (!filePath.startsWith(deckDir + sep)) {
      return null;
    }
    if (existsSync(filePath)) {
      return { filePath, mimeType: candidate.mimeType };
    }
  }
  return null;
}
