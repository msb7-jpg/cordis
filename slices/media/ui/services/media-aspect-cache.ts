/**
 * @module slices/media/ui/services/media-aspect-cache
 * @description Cache leve em memória para pré-carregar imagens e preservar a proporção natural na abertura do lightbox.
 */

import { getMediaStreamUrl } from './media-urls';

const aspectRatioCache = new Map<string, number>();

/**
 * Converte uma string de resolução (ex: `"1920x1080"` ou `"1080×1080"`) em proporção largura/altura.
 *
 * @param resolution - String de resolução no formato `largura x altura`.
 * @returns Razão largura/altura ou `undefined` se inválida.
 */
function parseResolutionRatio(resolution: string | undefined): number | undefined {
  if (!resolution) return undefined;
  const match = resolution.match(/^(\d+)\s*[x×]\s*(\d+)$/i);
  if (!match) return undefined;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return undefined;
  }
  return width / height;
}

/**
 * Registra em cache a proporção natural já decodificada de uma imagem ou vídeo.
 *
 * @param mediaId - Identificador único da mídia.
 * @param width - Largura natural em pixels.
 * @param height - Altura natural em pixels.
 */
export function setCachedMediaAspectRatio(mediaId: string, width: number, height: number): void {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
  aspectRatioCache.set(mediaId, width / height);
}

/**
 * Retorna a proporção conhecida de uma mídia (cache em memória ou `resolution` do catálogo).
 *
 * @param mediaId - Identificador único da mídia.
 * @param resolution - Resolução opcional vinda do catálogo.
 * @returns Razão largura/altura conhecida ou `undefined`.
 */
export function getCachedMediaAspectRatio(mediaId: string, resolution?: string): number | undefined {
  return aspectRatioCache.get(mediaId) ?? parseResolutionRatio(resolution);
}

/**
 * Pré-carrega a imagem original e salva sua proporção natural antes da abertura do lightbox,
 * evitando glitch de redimensionamento no primeiro clique.
 *
 * @param mediaId - Identificador único da mídia a pré-carregar.
 */
export function preloadMediaImage(mediaId: string): void {
  if (typeof window === 'undefined' || aspectRatioCache.has(mediaId)) return;
  const image = new window.Image();
  image.onload = () => {
    setCachedMediaAspectRatio(mediaId, image.naturalWidth, image.naturalHeight);
  };
  image.src = getMediaStreamUrl(mediaId);
}
