/**
 * @module ui/components/ui/marquee-selection-box
 * @description Retângulo translúcido de seleção múltipla (Marquee rubber-band estilo Windows/Explorer).
 */

/** Coordenadas em pixels do retângulo de seleção dentro do contêiner rolável. */
export interface MarqueeBoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Propriedades do retângulo visual de seleção múltipla. */
export interface MarqueeSelectionBoxProps {
  rect: MarqueeBoxRect | null;
}

/**
 * Exibe o retângulo de seleção em lote acima dos itens sem interceptar eventos de ponteiro.
 */
export function MarqueeSelectionBox({ rect }: MarqueeSelectionBoxProps) {
  if (!rect) return null;
  return (
    <div
      data-slot="marquee-selection-box"
      data-testid="marquee-selection-box"
      aria-hidden="true"
      style={{
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      }}
      className="pointer-events-none absolute z-40 rounded-[2px] border border-marquee-border bg-marquee-fill"
    />
  );
}
