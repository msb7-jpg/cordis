/**
 * @module slices/navigation/ui/components/BroadcastStylePreview
 * @description Pré-visualização ao vivo do estilo das Legendas ao Vivo dentro do modal de configuração.
 */

import type { CSSProperties } from 'react';
import { Surface } from '@ui/components/ui/surface';
import type { BroadcastSettings } from '../../contracts/broadcast-contracts';

const ALIGN_CLASS_MAP: Record<BroadcastSettings['textAlignment'], string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

const WEIGHT_CLASS_MAP: Record<BroadcastSettings['fontWeight'], string> = {
  normal: 'font-normal',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

/** Propriedades da pré-visualização das Legendas ao Vivo. */
export interface BroadcastStylePreviewProps {
  settings: BroadcastSettings;
}

/**
 * Renderiza um cartão de exemplo aplicando cor, fonte, tamanho, peso, alinhamento e opacidade via variáveis CSS.
 */
export function BroadcastStylePreview({ settings }: BroadcastStylePreviewProps) {
  const previewScale = Math.max(14, Math.min(28, Math.round(settings.fontSize * 0.44)));
  const previewVars = {
    '--caption-preview-opacity': String(settings.backgroundOpacity),
    '--caption-preview-font': settings.fontFamily,
    '--caption-preview-color': settings.textColor,
    '--caption-preview-size': `${previewScale}px`,
  } as CSSProperties;

  return (
    <Surface tone="canvas" border="all" radius="xl" padding="sm" className="relative overflow-hidden">
      <div className="relative w-full" style={previewVars}>
        <Surface tone="elevated" border="all" radius="lg" className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 opacity-(--caption-preview-opacity)">
            <Surface tone="scrim" className="h-full w-full" />
          </div>
          <div className="relative px-4 py-3">
            <p
              className={`leading-snug font-(--caption-preview-font) text-(--caption-preview-color) text-(length:--caption-preview-size) shadow-sm ${ALIGN_CLASS_MAP[settings.textAlignment]} ${WEIGHT_CLASS_MAP[settings.fontWeight]}`}
            >
              Exemplo de legenda ao vivo
            </p>
          </div>
        </Surface>
      </div>
    </Surface>
  );
}
