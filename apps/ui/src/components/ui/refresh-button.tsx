/**
 * @module ui/components/ui/refresh-button
 * @description Botão stateful de atualização/recarga com início suave, giro contínuo em `isLoading` e desaceleração até parada total.
 */

import type { MouseEvent, ReactNode } from 'react';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { Button, type ButtonProps } from './button';
import { RefreshCw, RotateCcw } from './icons';
import { useSmoothSpin } from './motion/hooks/use-smooth-spin';

/** Propriedades do `RefreshButton`. */
export interface RefreshButtonProps extends Omit<ButtonProps, 'children'> {
  iconVariant?: 'refresh' | 'reset';
  isLoading?: boolean;
  spinOnClick?: boolean;
  iconClassName?: string;
  strokeWidth?: number;
  children?: ReactNode;
}

/**
 * Botão com ícone stateful (`RefreshCw`/`RotateCcw`) que acelera suavemente e desacelera até 360° completos.
 */
export function RefreshButton({
  iconVariant = 'refresh',
  isLoading = false,
  spinOnClick = true,
  iconClassName,
  strokeWidth,
  onClick,
  children,
  ...props
}: RefreshButtonProps) {
  const direction: 1 | -1 = iconVariant === 'reset' ? -1 : 1;
  const Icon = iconVariant === 'reset' ? RotateCcw : RefreshCw;
  const { rotation, triggerSpin } = useSmoothSpin(isLoading, direction);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (spinOnClick) {
      triggerSpin();
    }
    onClick?.(event);
  };

  return (
    <Button {...props} onClick={handleClick}>
      <m.span
        style={{ rotate: rotation }}
        className="inline-flex shrink-0 items-center justify-center will-change-transform"
      >
        <Icon className={cn('h-3.5 w-3.5', iconClassName)} strokeWidth={strokeWidth} />
      </m.span>
      {children}
    </Button>
  );
}
