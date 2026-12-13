/**
 * @module slices/media
 * @description Fatia de Gestão de Mídias, Loops Contínuos e Player de Áudio com Web Audio API (RF-27, RF-28, RF-29).
 *
 * ## Responsabilidades:
 * - Catálogo e indexação isolada de mídias (`images/`, `videos/`, `audios/`) para backgrounds de projeção e trilhas sonoras.
 * - Roteamento REST `/api/media/*` com suporte a HTTP Range streaming, pastas isoladas, seleção múltipla e exploração no SO.
 *
 * ## Comunicação e Fronteiras:
 * - **Exporta para Daemon:** `MediaRepository` e `handleMediaRoutes`.
 */

export { MediaRepository } from './daemon/media-repository';
export { handleMediaRoutes } from './daemon/routes/media-router';
