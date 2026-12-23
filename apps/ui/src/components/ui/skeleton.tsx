import type { HTMLAttributes } from 'react';
import { cn } from '@ui/lib/utils';

export type SkeletonProps = HTMLAttributes<HTMLDivElement>;

/**
 * Indicador de carregamento pulsante genérico (Skeleton) no padrão Slate Pro Studio.
 */
export function Skeleton({ className, ...props }: SkeletonProps) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded bg-elevated/80', className)} {...props} />;
}
