/**
 * @module ui/components/ui/refresh-button
 * @description Botão stateful de atualização/recarga cujo ícone gira suavemente ao clicar ou continuamente enquanto `isLoading`.
 */

import type { MouseEvent, ReactNode } from 'react';
import { useSignal } from '@preact/signals-react';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { Button, type ButtonProps } from './button';
import { RefreshCw, RotateCcw } from './icons';
import { STUDIO_EASE } from './motion/tokens';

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
 * Botão com ícone stateful (`RefreshCw`/`RotateCcw`) que executa uma rotação suave de 360° a cada clique
 * (ou apenas enquanto `isLoading` quando `spinOnClick={false}` para ações protegidas por confirmação).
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
  const spinCount = useSignal<number>(0);
  const direction = iconVariant === 'reset' ? -1 : 1;
  const Icon = iconVariant === 'reset' ? RotateCcw : RefreshCw;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (spinOnClick) {
      spinCount.value += 1;
    }
    onClick?.(event);
  };

  return (
    <Button {...props} onClick={handleClick}>
      <m.span
        animate={{ rotate: spinCount.value * 360 * direction }}
        transition={{ duration: 0.55, ease: STUDIO_EASE }}
        className="inline-flex shrink-0 items-center justify-center"
      >
        <Icon className={cn('h-3.5 w-3.5', isLoading && 'animate-spin', iconClassName)} strokeWidth={strokeWidth} />
      </m.span>
      {children}
    </Button>
  );
}
