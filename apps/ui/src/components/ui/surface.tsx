import type { HTMLAttributes, Ref } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const surfaceVariants = cva('', {
  variants: {
    tone: {
      transparent: 'bg-transparent',
      well: 'bg-well text-foreground',
      canvas: 'bg-canvas text-foreground',
      base: 'bg-surface text-foreground',
      'base-subtle': 'bg-surface/80 text-foreground',
      'surface-high': 'bg-surface-high text-foreground',
      'surface-float': 'bg-surface-float text-foreground',
      'canvas-subtle': 'bg-canvas/80 text-foreground',
      'glass-canvas': 'bg-canvas/75 text-foreground',
      'glass-surface': 'bg-surface/70 text-foreground',
      'glass-card': 'glass-card-bar text-foreground',
      elevated: 'bg-elevated text-foreground',
      'elevated-subtle': 'bg-elevated/80 text-foreground',
      accent: 'bg-accent/10 text-accent',
      positive: 'bg-live/10 text-live-foreground',
      warning: 'bg-warning/15 text-warning-soft',
      destructive: 'bg-destructive/15 text-destructive-soft',
      info: 'bg-info/10 text-info-foreground',
      contrast: 'bg-foreground-strong text-canvas',
      scrim: 'bg-scrim',
      'scrim-soft': 'bg-scrim/30',
      backdrop: 'bg-backdrop',
      'accent-solid': 'bg-accent text-accent-foreground',
      'accent-muted': 'bg-accent-soft/60',
      'live-solid': 'bg-live-foreground',
      'live-muted': 'bg-live-soft/60',
      'hover-muted': 'bg-hover/80',
    },
    textTone: {
      inherit: '',
      default: 'text-foreground',
      soft: 'text-foreground-soft',
      muted: 'text-muted-foreground',
      subtle: 'text-subtle-foreground',
      accent: 'text-accent',
      positive: 'text-live-foreground',
      warning: 'text-warning-soft',
      destructive: 'text-destructive-soft',
      info: 'text-info-foreground',
    },
    textSize: {
      inherit: '',
      '2xs': 'text-2xs',
      caption: 'text-caption',
      xs: 'text-xs',
      ui: 'text-ui',
      sm: 'text-sm',
      xl: 'text-xl',
    },
    weight: {
      inherit: '',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
    },
    motion: {
      none: '',
      pulse: 'animate-pulse',
      transition: 'transition-all duration-300',
      ambient: 'transition-all duration-700 ease-out',
      colors: 'transition-colors duration-100',
    },
    mono: {
      true: 'font-mono',
      false: '',
    },
    border: {
      none: '',
      all: 'border border-border',
      strong: 'border border-border-strong',
      subtle: 'border border-border-subtle',
      top: 'border-t border-border',
      bottom: 'border-b border-border',
      left: 'border-l border-border',
      right: 'border-r border-border',
      dashed: 'border border-dashed border-border',
      accent: 'border border-accent/40',
      positive: 'border border-live/30',
      warning: 'border border-warning/30',
      destructive: 'border border-destructive/30',
    },
    padding: {
      none: '',
      '2xs': 'p-0.5',
      xs: 'p-1',
      sm: 'p-2.5',
      md: 'p-4',
      lg: 'p-5',
      't-sm': 'pt-2',
      't-md': 'pt-3',
      'b-sm': 'pb-2',
      'b-md': 'pb-3',
      'x-sm': 'px-2.5 py-1.5',
      'x-md': 'px-4 py-2.5',
      'x-lg': 'px-5 py-3.5',
      'bar-sm': 'px-3 py-2',
      'bar-md': 'px-4 py-2',
      'bar-lg': 'px-5 py-3',
      'px-xs': 'px-1.5',
      'px-sm': 'px-3',
      'px-md': 'px-4',
      'pl-md': 'pl-4',
    },
    gap: {
      none: '',
      '2xs': 'gap-0.5',
      xs: 'gap-1',
      sm: 'gap-2',
      md: 'gap-3',
      lg: 'gap-4',
    },
    radius: {
      none: '',
      sm: 'rounded',
      md: 'rounded-md',
      lg: 'rounded-lg',
      xl: 'rounded-xl',
      '2xl': 'rounded-2xl',
      full: 'rounded-full',
    },
    dimmed: {
      true: 'opacity-40 grayscale',
      soft: 'opacity-50',
      subtle: 'opacity-70',
      false: '',
    },
    blur: {
      none: '',
      '2xl': 'blur-2xl',
    },
    divided: {
      true: 'divide-y divide-border-subtle',
      false: '',
    },
    shadow: {
      none: '',
      sm: 'shadow-sm',
      lg: 'shadow-lg',
      '2xl': 'shadow-2xl',
    },
    glass: {
      none: '',
      xl: 'backdrop-blur-xl',
      liquid: 'glass-liquid',
      menu: 'glass-menu',
      smoke: 'glass-card-bar',
    },
    overflow: {
      visible: '',
      hidden: 'overflow-hidden',
      auto: 'overflow-auto',
      'y-auto': 'overflow-y-auto',
    },
  },
  defaultVariants: {
    tone: 'transparent',
    textTone: 'inherit',
    textSize: 'inherit',
    weight: 'inherit',
    motion: 'none',
    mono: false,
    border: 'none',
    padding: 'none',
    gap: 'none',
    radius: 'none',
    dimmed: false,
    blur: 'none',
    divided: false,
    shadow: 'none',
    glass: 'none',
    overflow: 'visible',
  },
});

export type SurfaceElement = 'div' | 'section' | 'aside' | 'header' | 'footer' | 'main' | 'nav' | 'article';

export interface SurfaceProps extends HTMLAttributes<HTMLElement>, VariantProps<typeof surfaceVariants> {
  as?: SurfaceElement;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Superfície genérica de layout e elevação com variantes tipadas no padrão Slate Pro Studio.
 */
export function Surface({
  as: Component = 'div',
  className,
  tone,
  textTone,
  textSize,
  weight,
  motion,
  mono,
  border,
  padding,
  gap,
  radius,
  dimmed,
  blur,
  divided,
  shadow,
  glass,
  overflow,
  ref,
  ...props
}: SurfaceProps) {
  return (
    <Component
      data-slot="surface"
      ref={ref as Ref<never>}
      className={cn(
        surfaceVariants({
          tone,
          textTone,
          textSize,
          weight,
          motion,
          mono,
          border,
          padding,
          gap,
          radius,
          dimmed,
          blur,
          divided,
          shadow,
          glass,
          overflow,
        }),
        className,
      )}
      {...props}
    />
  );
}

export const containerVariants = cva('w-full flex flex-col min-w-0', {
  variants: {
    maxWidth: {
      none: '',
      sm: 'max-w-md mx-auto',
      md: 'max-w-2xl mx-auto',
      lg: 'max-w-4xl mx-auto',
      xl: 'max-w-6xl mx-auto',
      full: 'max-w-full',
    },
    padding: {
      none: '',
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-5',
    },
    gap: {
      none: '',
      xs: 'gap-1.5',
      sm: 'gap-2.5',
      md: 'gap-4',
      lg: 'gap-5',
    },
  },
  defaultVariants: {
    maxWidth: 'none',
    padding: 'none',
    gap: 'none',
  },
});

export interface ContainerProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof containerVariants> {}

/**
 * Container estrutural para agrupamento, largura máxima e espaçamento consistente.
 */
export function Container({ className, maxWidth, padding, gap, ...props }: ContainerProps) {
  return (
    <div data-slot="container" className={cn(containerVariants({ maxWidth, padding, gap }), className)} {...props} />
  );
}

export const stackVariants = cva('flex min-w-0', {
  variants: {
    direction: {
      col: 'flex-col',
      row: 'flex-row',
    },
    gap: {
      none: 'gap-0',
      '2xs': 'gap-0.5',
      xs: 'gap-1',
      sm: 'gap-2',
      md: 'gap-3',
      lg: 'gap-4',
    },
    align: {
      stretch: 'items-stretch',
      start: 'items-start',
      center: 'items-center',
      end: 'items-end',
    },
    justify: {
      start: 'justify-start',
      center: 'justify-center',
      end: 'justify-end',
      between: 'justify-between',
    },
    wrap: {
      true: 'flex-wrap',
      false: 'flex-nowrap',
    },
  },
  defaultVariants: {
    direction: 'col',
    gap: 'sm',
    align: 'stretch',
    justify: 'start',
    wrap: false,
  },
});

export interface StackProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof stackVariants> {}

/**
 * Primitiva de empilhamento vertical ou horizontal com escala de espaçamento padronizada.
 */
export function Stack({ className, direction, gap, align, justify, wrap, ...props }: StackProps) {
  return (
    <div
      data-slot="stack"
      className={cn(stackVariants({ direction, gap, align, justify, wrap }), className)}
      {...props}
    />
  );
}
