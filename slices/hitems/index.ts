/**
 * @module slices/hitems
 * @description Fatia de Itens Polimórficos de Apresentação Litúrgica (HItems).
 *
 * ## Responsabilidades:
 * - Modelagem polimórfica unificada de itens projetáveis (Músicas, Versículos, Avisos, Mídias, Textos Avulsos, Contagens).
 * - Prover Schemas Zod v4 e contratos compartilhados isomórficos.
 * - Despachante polimórfico de renderização para o projetor HDMI e telão.
 *
 * ## Comunicação e Fronteiras:
 * - **Dispara:** Comandos de renderização direcionados ao `core`.
 * - **Consome:** Dados resolvidos por fatias de domínio (`songs`, `bible`, `media`, `pptx`).
 * - **Exporta:** Contratos e schemas Zod para `liturgy` e interface visual do operador.
 */

export type { HItem, ResolvedSongBackground } from './contracts/hitem-contracts';
export { HItemSchema, resolveSongBackgroundOverride } from './contracts/hitem-contracts';
