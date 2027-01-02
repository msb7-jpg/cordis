/**
 * @module slices/navigation/ui/components/BroadcastStylePreview
 * @description Pré-visualização 16:9 das Legendas ao Vivo sobre cenário realista para evidenciar a opacidade do fundo.
 */

import type { CSSProperties } from 'react';
import { Surface } from '@ui/components/ui/surface';
import type { BroadcastSettings } from '../../../contracts/broadcast-contracts';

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
interface BroadcastStylePreviewProps {
  settings: BroadcastSettings;
}

/**
 * Renderiza uma cena 16:9 de estúdio com faixa de legenda flutuante na base, tornando visível o ajuste de opacidade.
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
    <div className="flex w-full flex-col gap-2" style={previewVars} data-testid="broadcast-style-preview">
      <div className="flex items-center justify-between text-caption text-muted-foreground">
        <span>Prévia da Legenda ao Vivo</span>
        <span className="font-mono text-2xs tabular-nums">
          16:9 · Fundo {Math.round(settings.backgroundOpacity * 100)}%
        </span>
      </div>
      <Surface
        tone="well"
        border="subtle"
        radius="lg"
        overflow="hidden"
        className="relative flex aspect-video w-full flex-col justify-end"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 640 360"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="cordis-stage-bg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-canvas)" />
              <stop offset="55%" stopColor="var(--color-elevated)" />
              <stop offset="100%" stopColor="var(--color-hover)" />
            </linearGradient>
            <radialGradient id="cordis-stage-glow-a" cx="28%" cy="32%" r="48%">
              <stop offset="0%" stopColor="var(--color-marquee-border)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--color-marquee-border)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="cordis-stage-glow-b" cx="76%" cy="52%" r="42%">
              <stop offset="0%" stopColor="var(--color-info-foreground)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--color-info-foreground)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="640" height="360" fill="url(#cordis-stage-bg)" />
          <rect width="640" height="360" fill="url(#cordis-stage-glow-a)" />
          <rect width="640" height="360" fill="url(#cordis-stage-glow-b)" />
        </svg>
        <div className="relative w-full">
          <div className="pointer-events-none absolute inset-0 opacity-(--caption-preview-opacity)">
            <Surface tone="scrim" border="none" className="h-full w-full" />
          </div>
          <div className="relative px-5 py-4">
            <p
              className={`leading-snug font-(--caption-preview-font) text-(--caption-preview-color) text-(length:--caption-preview-size) shadow-sm ${ALIGN_CLASS_MAP[settings.textAlignment]} ${WEIGHT_CLASS_MAP[settings.fontWeight]}`}
            >
              Grandioso és Tu, meu Deus
            </p>
          </div>
        </div>
      </Surface>
      <p className="text-2xs text-muted-foreground">
        A faixa escura atrás do texto reflete a opacidade configurada sobre a transmissão.
      </p>
    </div>
  );
}
