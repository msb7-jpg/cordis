/**
 * @module slices/automation/ui/components/LumikitSceneIcon
 * @description Renderiza um ícone bitmap 32×32 RLE do Lumikit SHOW em `<canvas>`.
 */

import { useLumikitIconCanvas } from '../../hooks/useLumikitIconCanvas';
import { LUMIKIT_ICON_SIZE } from '../../utils/lumikit-icon-decoder';

/** Propriedades do componente de ícone RLE do Lumikit SHOW. */
interface LumikitSceneIconProps {
  iconRle?: string;
  label?: string;
}

/**
 * Exibe o ícone original do Lumikit SHOW quando disponível; retorna `null` se vazio.
 */
export function LumikitSceneIcon({ iconRle, label }: LumikitSceneIconProps) {
  const { canvasRef, hasPixels } = useLumikitIconCanvas(iconRle);
  if (!hasPixels) return null;
  return (
    <canvas
      ref={canvasRef}
      width={LUMIKIT_ICON_SIZE}
      height={LUMIKIT_ICON_SIZE}
      aria-label={label ? `Ícone da cena ${label}` : undefined}
      aria-hidden={!label}
      className="h-4 w-4 shrink-0 rounded-sm"
    />
  );
}
