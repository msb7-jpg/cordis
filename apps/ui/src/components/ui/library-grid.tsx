/**
 * @module ui/components/ui/library-grid
 * @description Grade padronizada de 2 colunas para bibliotecas de mídias, vídeos, imagens e apresentações PPTX/PDF.
 */

import type { HTMLAttributes } from 'react';
import { cn } from '@ui/lib/utils';

/**
 * Propriedades do container de grade de duas colunas das bibliotecas.
 */
export interface LibraryGridProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'bottom-sm';
  className?: string;
}

/**
 * Renderiza a grade canônica de 2 colunas (`grid grid-cols-2 gap-2`) compartilhada entre mídias e arquivos.
 */
export function LibraryGrid({ padding = 'none', className, ...props }: LibraryGridProps) {
  return (
    <div
      data-slot="library-grid"
      className={cn('grid grid-cols-2 gap-2', padding === 'bottom-sm' && 'pb-2', className)}
      {...props}
    />
  );
}
