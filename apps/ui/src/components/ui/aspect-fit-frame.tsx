import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@ui/lib/utils';

export type AspectFitRatio = '16/9' | '4/3' | '1/1';

const RATIO_DIMENSIONS: Record<AspectFitRatio, { width: number; height: number }> = {
  '16/9': { width: 16, height: 9 },
  '4/3': { width: 4, height: 3 },
  '1/1': { width: 1, height: 1 },
};

export interface AspectFitFrameProps extends HTMLAttributes<HTMLDivElement> {
  ratio?: AspectFitRatio;
  bezel?: 'default' | 'studio';
  frameClassName?: string;
  frameTestId?: string;
  children: ReactNode;
}

/**
 * Container adaptativo via CSS Container Queries que mantém a proporção exata
 * do quadro interno cabendo integralmente na altura e largura disponíveis sem overflow.
 */
export function AspectFitFrame({
  ratio = '16/9',
  bezel = 'default',
  frameClassName,
  frameTestId,
  className,
  style,
  children,
  ...props
}: AspectFitFrameProps) {
  const { width, height } = RATIO_DIMENSIONS[ratio];
  const bezelClass =
    bezel === 'studio'
      ? 'rounded-xl ring-1 ring-border-strong shadow-2xl shadow-scrim/60 bg-scrim'
      : 'rounded-lg border border-border bg-scrim';

  const stagePadding = bezel === 'studio' ? 'p-4' : '';

  return (
    <div
      data-slot="aspect-fit-stage"
      style={{ containerType: 'size', ...style }}
      className={cn(
        'relative flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden',
        stagePadding,
        className,
      )}
      {...props}
    >
      <div
        data-slot="aspect-fit-frame"
        data-testid={frameTestId}
        style={{
          width: `min(100cqw, calc(100cqh * ${width} / ${height}))`,
          height: `min(100cqh, calc(100cqw * ${height} / ${width}))`,
        }}
        className={cn('relative z-10 overflow-hidden', bezelClass, frameClassName)}
      >
        {children}
      </div>
    </div>
  );
}
