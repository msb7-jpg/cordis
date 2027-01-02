/**
 * @module slices/media/ui/services/media-urls
 * @description Helpers centralizados para construção de URLs de mídia (thumbnail e stream) com resolução de origem para browser e Tauri.
 */

import { resolveApiBaseUrl } from '@ui/core/network/http-client';

/**
 * Constrói a URL absoluta de streaming de áudio/vídeo/imagem para um item de mídia.
 *
 * @param mediaId - Identificador do item de mídia.
 * @returns URL completa pronta para `<audio>`, `<video>`, `<img>` ou `fetch`.
 */
export function getMediaStreamUrl(mediaId: string): string {
  return `${resolveApiBaseUrl()}/api/media/stream/${encodeURIComponent(mediaId)}`;
}

/**
 * Constrói a URL absoluta da miniatura em cache para um item de mídia.
 *
 * @param mediaId - Identificador do item de mídia.
 * @returns URL completa da miniatura.
 */
export function getMediaThumbUrl(mediaId: string): string {
  return `${resolveApiBaseUrl()}/api/media/thumb/${encodeURIComponent(mediaId)}`;
}

/**
 * Constrói a URL absoluta da micro-miniatura (`32x18`) usada no efeito blur-up progressivo.
 *
 * @param mediaId - Identificador do item de mídia.
 * @returns URL completa da micro-miniatura.
 */
export function getMediaTinyThumbUrl(mediaId: string): string {
  return `${resolveApiBaseUrl()}/api/media/thumb/${encodeURIComponent(mediaId)}?size=tiny`;
}

/**
 * Extrai o `mediaId` decodificado a partir de uma URL ou caminho `/api/media/stream/:id`.
 *
 * @param mediaSrc - Caminho ou URL armazenada em um item de roteiro.
 * @returns ID real da mídia ou `null` se o formato não corresponder.
 */
export function extractMediaIdFromSrc(mediaSrc: string): string | null {
  const marker = '/api/media/stream/';
  const markerIndex = mediaSrc.indexOf(marker);
  if (markerIndex < 0) return null;
  const rawSegment = mediaSrc
    .slice(markerIndex + marker.length)
    .split('?')[0]
    ?.split('#')[0];
  if (!rawSegment) return null;
  return decodeURIComponent(rawSegment);
}
