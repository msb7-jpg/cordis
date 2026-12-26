/**
 * @module ui/components/ui/breadcrumb
 * @description Primitivos de navegação estrutural (Breadcrumb) baseados no padrão shadcn/ui com suporte a colapso e tokens semânticos do Cordis.
 */

import type { ComponentProps, ReactNode } from 'react';
import { ChevronRight, MoreHorizontal } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';

/** Landmark `<nav>` raiz do breadcrumb. */
export function Breadcrumb({ className, ...props }: ComponentProps<'nav'>) {
  return <nav aria-label="breadcrumb" data-slot="breadcrumb" className={cn('min-w-0', className)} {...props} />;
}

/** Lista ordenada (`<ol>`) contendo os itens e separadores do breadcrumb. */
export function BreadcrumbList({ className, ...props }: ComponentProps<'ol'>) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        'flex min-w-0 flex-wrap items-center gap-1 break-words text-xs text-muted-foreground sm:gap-1.5',
        className,
      )}
      {...props}
    />
  );
}

/** Item individual (`<li>`) dentro da trilha de navegação. */
export function BreadcrumbItem({ className, ...props }: ComponentProps<'li'>) {
  return (
    <li data-slot="breadcrumb-item" className={cn('inline-flex min-w-0 items-center gap-1', className)} {...props} />
  );
}

/** Propriedades do link interativo de breadcrumb (suporta clique e drag-and-drop). */
export interface BreadcrumbLinkProps extends ComponentProps<'button'> {
  active?: boolean;
  variant?: 'inline' | 'menu' | 'icon';
}

/** Botão/link clicável para um nível ancestral do breadcrumb. */
export function BreadcrumbLink({
  className,
  active = false,
  variant = 'inline',
  type = 'button',
  ...props
}: BreadcrumbLinkProps) {
  const variantClass =
    variant === 'menu'
      ? 'w-full justify-start gap-1.5 px-2 py-1.5 text-foreground-secondary'
      : variant === 'icon'
        ? 'gap-0 px-0.5 py-0.5 text-muted-foreground'
        : 'max-w-28 gap-1 px-1 py-0.5 text-muted-foreground';

  return (
    <button
      type={type}
      data-slot="breadcrumb-link"
      data-active={active ? 'true' : undefined}
      className={cn(
        'inline-flex items-center truncate rounded text-xs transition-colors',
        'hover:bg-elevated/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
        active ? 'bg-accent/15 text-accent ring-1 ring-accent-strong/50' : variantClass,
        variant === 'menu' && active && 'w-full justify-start gap-1.5 px-2 py-1.5',
        variant === 'icon' && active && 'px-0.5 py-0.5',
        variant === 'inline' && active && 'max-w-28 gap-1 px-1 py-0.5',
        className,
      )}
      {...props}
    />
  );
}

/** Propriedades do indicador de nível atual do breadcrumb. */
export interface BreadcrumbPageProps extends ComponentProps<'span'> {
  dropActive?: boolean;
}

/** Rótulo não navegável representando o diretório/página atual. */
export function BreadcrumbPage({ className, dropActive = false, ...props }: BreadcrumbPageProps) {
  return (
    <span
      role="link"
      aria-disabled="true"
      aria-current="page"
      data-slot="breadcrumb-page"
      className={cn(
        'inline-flex max-w-36 items-center truncate rounded px-1 py-0.5 text-xs font-medium',
        dropActive ? 'bg-accent/15 text-accent ring-1 ring-accent-strong/50' : 'text-foreground-strong',
        className,
      )}
      {...props}
    />
  );
}

/** Separador visual entre dois itens do breadcrumb. */
export function BreadcrumbSeparator({ children, className, ...props }: ComponentProps<'li'>) {
  return (
    <li
      role="presentation"
      aria-hidden="true"
      data-slot="breadcrumb-separator"
      className={cn('inline-flex shrink-0 items-center text-faint-foreground [&>svg]:h-3 [&>svg]:w-3', className)}
      {...props}
    >
      {children ?? <ChevronRight strokeWidth={1.75} />}
    </li>
  );
}

/** Indicador de reticências para níveis intermediários colapsados. */
export function BreadcrumbEllipsis({ className, ...props }: ComponentProps<'span'> & { children?: ReactNode }) {
  return (
    <span
      role="presentation"
      aria-hidden="true"
      data-slot="breadcrumb-ellipsis"
      className={cn('flex h-5 w-5 items-center justify-center rounded text-muted-foreground', className)}
      {...props}
    >
      <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
      <span className="sr-only">Mais pastas</span>
    </span>
  );
}
