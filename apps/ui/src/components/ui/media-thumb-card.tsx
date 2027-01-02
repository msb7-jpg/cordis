/**
 * @module ui/components/ui/media-thumb-card
 * @description Card reutilizável de miniatura com preview progressivo (blur-up) e barra inferior translúcida (`glass-card`).
 */

import { useSignal } from '@preact/signals-react';
import type { ReactNode } from 'react';
import { Card, type CardProps } from './card';
import { Check } from './icons';
import { Surface } from './surface';

/** Configuração de carregamento progressivo (blur-up) para miniaturas de imagem. */
export interface MediaThumbProgressiveImage {
  /** URL da miniatura principal em resolução normal. */
  src: string;
  /** URL opcional de micro-miniatura exibida desfocada enquanto `src` carrega. */
  placeholderSrc?: string;
  /** Texto alternativo acessível da imagem. */
  alt: string;
  /** Classes adicionais aplicadas à imagem principal. */
  className?: string;
}

/** Propriedades do card reutilizável de miniatura com legenda translúcida no rodapé. */
export interface MediaThumbCardProps extends Omit<CardProps, 'children' | 'padding'> {
  /** Conteúdo visual principal (vídeo, swatch gradiente, ícone ou fallback quando `progressiveImage` falha). */
  preview?: ReactNode;
  /** Configuração opcional de imagem com preview blur-up progressivo. */
  progressiveImage?: MediaThumbProgressiveImage;
  /** Título exibido na barra inferior translúcida. */
  title: string;
  /** Sufixo discreto opcional exibido ao lado do título (ex.: extensão `.jpg` ou família do shader). */
  meta?: string;
  /** Badge ou ícone opcional no canto superior esquerdo. */
  topLeft?: ReactNode;
  /** Indicador opcional no canto superior direito (ex.: floco de neve congelado). */
  topRight?: ReactNode;
  /** Exibe anel de destaque de alto contraste e badge de checkmark no canto superior direito. */
  selected?: boolean;
  /** Altura da área de preview (`default` = `h-20`). Ignorado quando `aspectRatio` diferente de `'fixed'`. */
  thumbHeight?: 'default' | 'compact';
  /** Proporção da área de preview (`'fixed'` mantém `h-20`/`h-16`; `'16/9'`, `'4/3'` ou `'1/1'` aplicam aspect ratio exato). */
  aspectRatio?: 'fixed' | '16/9' | '4/3' | '1/1';
  /** Atributo `data-media-thumb` opcional para testes/cache. */
  thumbId?: string;
}

const ASPECT_RATIO_CLASSES: Record<NonNullable<MediaThumbCardProps['aspectRatio']>, string> = {
  fixed: '',
  '16/9': 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '1/1': 'aspect-square',
};

function ProgressiveThumbLayers({ image, onError }: { image: MediaThumbProgressiveImage; onError: () => void }) {
  const isLoaded = useSignal(false);

  return (
    <>
      {image.placeholderSrc && (
        <img
          src={image.placeholderSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          data-testid="media-thumb-blur-placeholder"
          data-loaded={isLoaded.value ? 'true' : 'false'}
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-md transition-opacity duration-200 data-[loaded=true]:opacity-0"
        />
      )}
      <img
        src={image.src}
        alt={image.alt}
        draggable={false}
        loading="lazy"
        decoding="async"
        data-loaded={isLoaded.value ? 'true' : 'false'}
        onLoad={() => {
          isLoaded.value = true;
        }}
        onError={onError}
        className={`relative h-full w-full object-cover opacity-0 transition-opacity duration-200 data-[loaded=true]:opacity-100 ${image.className ?? ''}`}
      />
    </>
  );
}

/**
 * Shell padronizado de card visual com preview blur-up progressivo e rodapé `glass-card`.
 */
export function MediaThumbCard({
  preview,
  progressiveImage,
  title,
  meta,
  topLeft,
  topRight,
  selected = false,
  thumbHeight = 'default',
  aspectRatio = 'fixed',
  thumbId,
  variant = 'default',
  interactive = true,
  className = '',
  ...cardProps
}: MediaThumbCardProps) {
  const hasImageError = useSignal(false);
  const sizeClass =
    aspectRatio !== 'fixed' ? ASPECT_RATIO_CLASSES[aspectRatio] : thumbHeight === 'compact' ? 'h-16' : 'h-20';
  const showProgressive = Boolean(progressiveImage) && !hasImageError.value;

  return (
    <Card
      variant={variant}
      padding="none"
      ring={selected ? 'accent' : 'none'}
      interactive={interactive}
      data-selected={selected ? 'true' : undefined}
      className={`group relative flex flex-col overflow-hidden ${className}`}
      {...cardProps}
    >
      <Surface
        tone={showProgressive ? 'well' : 'canvas'}
        overflow="hidden"
        data-media-thumb={thumbId}
        className={`relative flex ${sizeClass} w-full items-center justify-center`}
      >
        {showProgressive && progressiveImage ? (
          <ProgressiveThumbLayers
            image={progressiveImage}
            onError={() => {
              hasImageError.value = true;
            }}
          />
        ) : (
          preview
        )}

        {topLeft && (
          <Surface
            tone="canvas-subtle"
            radius="md"
            padding="xs"
            className="pointer-events-none absolute top-1 left-1 z-10 flex items-center justify-center"
            aria-hidden="true"
          >
            {topLeft}
          </Surface>
        )}

        {(topRight || selected) && (
          <div className="pointer-events-none absolute top-1 right-1 z-10 flex items-center gap-1">
            {topRight && (
              <Surface tone="canvas-subtle" radius="md" padding="xs" className="flex items-center justify-center">
                {topRight}
              </Surface>
            )}
            {selected && (
              <Surface
                tone="accent-solid"
                radius="full"
                padding="2xs"
                data-testid="media-thumb-selected-badge"
                aria-hidden="true"
                className="flex items-center justify-center shadow-sm"
              >
                <Check className="h-2.5 w-2.5" />
              </Surface>
            )}
          </div>
        )}

        <Surface
          tone="glass-card"
          padding="px-xs"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-6 items-center"
        >
          <span className={meta?.startsWith('.') ? 'flex min-w-0 items-baseline' : 'flex min-w-0 items-baseline gap-1'}>
            <span className="min-w-0 truncate text-caption font-medium leading-none text-foreground-strong">
              {title}
            </span>
            {meta && <span className="shrink-0 text-2xs font-medium leading-none text-muted-foreground">{meta}</span>}
          </span>
        </Surface>
      </Surface>
    </Card>
  );
}
