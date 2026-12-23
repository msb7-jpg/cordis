/**
 * @module slices/holyrics-import/daemon/holyrics-media-handlers
 * @description Handlers de varredura para arquivos de Bíblia (.bib), músicas em texto (.muf/.txt), mídias e arquivos não suportados.
 */

import { basename, extname } from 'node:path';
import { strFromU8 } from 'fflate';
import { parseHolyricsTxtSong } from '@slices/songs/daemon/importer/tag-cleaner';
import type { ImportCategoryId } from '../contracts/holyrics-import-contracts';
import type { RawScannedFile, ScanCollector } from './holyrics-scan-handlers';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.mkv']);
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac']);
const TEXT_SONG_EXTS = new Set(['.muf', '.txt']);
const BIB_EXTS = new Set(['.bib']);

const UNSUPPORTED_FILE_REASONS: Record<string, string> = {
  'thumbcache.hly': 'Cache temporário de miniaturas — regenerado automaticamente pelo Cordis.',
  'thumbcache2.hly': 'Cache temporário de miniaturas — regenerado automaticamente pelo Cordis.',
  'members.hly': 'Cadastro de membros/equipes — fora do escopo de projeção ao vivo do Cordis.',
  'schedules.hly': 'Escalas de voluntários — fora do escopo de projeção ao vivo do Cordis.',
  'events.hly': 'Calendário de eventos legado — não há agenda de membros no Cordis.',
  'favorites.hly': 'Favoritos legados do Swing — sem estrutura equivalente 1:1 no Cordis.',
  'profiles.hly': 'Perfis legados do Holyrics — sem equivalente direto no Cordis.',
  'appmessages.hly': 'Mensagens internas do app antigo — sem equivalente no Cordis.',
  'transitionset.hly': 'Transições específicas do Java Swing — o Cordis usa crossfade padronizado.',
  'myvideos.hly': 'Índice de caminhos locais antigos — os vídeos são importados diretamente da pasta de mídia.',
  'myimages.hly': 'Índice de caminhos locais antigos — as imagens são importados diretamente da pasta de mídia.',
  'ffmpeg.exe': 'Binário nativo Windows — gerenciado separadamente pelo runtime do Cordis.',
};

function registerBibFile(
  file: RawScannedFile,
  normalizedPath: string,
  fileName: string,
  collector: ScanCollector,
): void {
  const itemId = `bib-${collector.items.length}`;
  collector.registerItem(
    {
      id: itemId,
      category: 'bibleVersions',
      status: 'importable',
      label: fileName,
      sourcePath: normalizedPath,
      detail: `Arquivo de tradução bíblica (${Math.max(1, Math.round(file.bytes.length / 1024))} KB).`,
      selectedByDefault: true,
      count: 1,
    },
    {
      id: itemId,
      category: 'bibleVersions',
      label: fileName,
      sourcePath: normalizedPath,
      bibBytes: file.bytes,
      bibFileName: fileName,
    },
  );
}

function registerTextSong(
  file: RawScannedFile,
  normalizedPath: string,
  fileName: string,
  collector: ScanCollector,
): void {
  try {
    const song = parseHolyricsTxtSong(strFromU8(file.bytes), fileName);
    const itemId = `song-txt-${collector.items.length}`;
    collector.registerItem(
      {
        id: itemId,
        category: 'songs',
        status: 'importable',
        label: song.title || fileName,
        sourcePath: normalizedPath,
        detail: song.artist ? `Artista: ${song.artist}` : 'Letra em texto simples.',
        selectedByDefault: true,
        count: 1,
      },
      { id: itemId, category: 'songs', label: song.title || fileName, sourcePath: normalizedPath, songs: [song] },
    );
  } catch {
    collector.skippedUnsupportedFiles.push({ path: normalizedPath, reason: 'Texto de música inválido ou vazio.' });
  }
}

function resolveMediaCategory(lowerPath: string, ext: string): { category: ImportCategoryId; isWorshipBg: boolean } {
  const isWorshipBg = lowerPath.includes('/videos/') || lowerPath.startsWith('videos/');
  if (isWorshipBg) return { category: 'worshipBackgrounds', isWorshipBg: true };
  if (IMAGE_EXTS.has(ext)) return { category: 'mediaImages', isWorshipBg: false };
  if (VIDEO_EXTS.has(ext)) return { category: 'mediaVideos', isWorshipBg: false };
  return { category: 'mediaAudio', isWorshipBg: false };
}

function registerMediaFile(
  file: RawScannedFile,
  normalizedPath: string,
  fileName: string,
  ext: string,
  collector: ScanCollector,
): void {
  const { category, isWorshipBg } = resolveMediaCategory(normalizedPath.toLowerCase(), ext);
  const itemId = `media-${collector.items.length}`;
  collector.registerItem(
    {
      id: itemId,
      category,
      status: 'importable',
      label: fileName,
      sourcePath: normalizedPath,
      detail: `${isWorshipBg ? 'Fundo de louvor' : 'Mídia'} (${Math.max(1, Math.round(file.bytes.length / 1024))} KB).`,
      selectedByDefault: true,
      count: 1,
    },
    {
      id: itemId,
      category,
      label: fileName,
      sourcePath: normalizedPath,
      mediaBytes: file.bytes,
      mediaFileName: fileName,
      mediaScope: isWorshipBg ? 'WORSHIP_BG' : 'MEDIA',
    },
  );
}

/**
 * Classifica arquivos `.bib`, `.muf`/`.txt`, mídias (`images`/`videos`/`audios`/`backgrounds`) e arquivos não suportados.
 *
 * @param file - Arquivo bruto lido da origem.
 * @param normalizedPath - Caminho relativo com barras `/`.
 * @param collector - Acumulador da varredura.
 * @returns Nada; registra os itens encontrados diretamente no `collector`.
 */
export function classifyAssetOrUnsupportedFile(
  file: RawScannedFile,
  normalizedPath: string,
  collector: ScanCollector,
): void {
  const fileName = basename(normalizedPath);
  const lowerName = fileName.toLowerCase();
  const ext = extname(lowerName);

  if (BIB_EXTS.has(ext)) return registerBibFile(file, normalizedPath, fileName, collector);
  if (TEXT_SONG_EXTS.has(ext)) return registerTextSong(file, normalizedPath, fileName, collector);
  if (IMAGE_EXTS.has(ext) || VIDEO_EXTS.has(ext) || AUDIO_EXTS.has(ext)) {
    return registerMediaFile(file, normalizedPath, fileName, ext, collector);
  }

  const knownReason = UNSUPPORTED_FILE_REASONS[lowerName];
  collector.skippedUnsupportedFiles.push({
    path: normalizedPath,
    reason: knownReason ?? 'Formato de arquivo sem importador implementado no Cordis.',
  });
  if (knownReason) {
    collector.registerItem({
      id: `unsupported-${collector.items.length}`,
      category: 'unsupported',
      status: 'unsupported',
      label: fileName,
      sourcePath: normalizedPath,
      detail: 'Detectado na origem Holyrics.',
      warning: knownReason,
      selectedByDefault: false,
    });
  }
}
