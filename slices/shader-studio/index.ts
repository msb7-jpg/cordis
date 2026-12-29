/**
 * @module slices/shader-studio
 * @description Estúdio modular de fundos animados WebGL/GLSL com exportação direta em `.webm` para a biblioteca de fundos.
 *
 * ## Responsabilidades:
 * - Fornecer 3 famílias de shaders limpos e modulares: Volumétricos (6 modos), Chama Cromática e Gradiente Orgânico.
 * - Exportar loops `.webm` (`720p`/`1080p`, `8s–16s`) direto em `WORSHIP_BG` ou `BIBLE_BG` com fallback `ffmpeg`.
 *
 * ## Comunicação e Fronteiras:
 * - Contratos compartilhados em `contracts/`; rotas HTTP em `daemon/`; UI e GLSL em `ui/`.
 */

export { handleShaderStudioRoutes } from './daemon/routes/shader-studio-router';
