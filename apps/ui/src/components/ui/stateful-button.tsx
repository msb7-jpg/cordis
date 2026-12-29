/**
 * @module ui/components/ui/stateful-button
 * @description Botão assíncrono inspirado no `@aceternity/stateful-button`, adaptado aos tokens Slate Pro Studio (sem `layoutId` global colidente e com suporte a estado de erro).
 */

import { useEffect, type ReactNode } from 'react';
import { useSignal } from '@preact/signals-react';
import { AnimatePresence, m } from 'motion/react';
import { AlertCircle, CheckCircle2, Loader2 } from './icons';
import { Button, type ButtonProps } from './button';
import { STUDIO_TRANSITION } from './motion/tokens';

/** Estado visual do `StatefulButton`. */
export type StatefulButtonStatus = 'idle' | 'pending' | 'success' | 'error';

/** Propriedades do `StatefulButton`. */
export interface StatefulButtonProps extends Omit<ButtonProps, 'onClick'> {
  status?: StatefulButtonStatus;
  pendingLabel?: ReactNode;
  successLabel?: ReactNode;
  errorLabel?: ReactNode;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void | Promise<void>;
}

/**
 * Botão primário para ações assíncronas com transições suaves entre `idle`, `pending`, `success` e `error`.
 */
export function StatefulButton({
  status,
  pendingLabel,
  successLabel,
  errorLabel,
  onClick,
  disabled,
  children,
  ...props
}: StatefulButtonProps) {
  const internalStatus = useSignal<StatefulButtonStatus>('idle');
  const activeStatus = status ?? internalStatus.value;

  useEffect(() => {
    if (status !== undefined || (internalStatus.value !== 'success' && internalStatus.value !== 'error')) {
      return;
    }
    const timer = window.setTimeout(() => {
      internalStatus.value = 'idle';
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [status, internalStatus, internalStatus.value]);

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!onClick || activeStatus === 'pending') return;
    if (status !== undefined) {
      await onClick(event);
      return;
    }
    try {
      const result = onClick(event);
      if (result && typeof (result as Promise<void>).then === 'function') {
        internalStatus.value = 'pending';
        await result;
        internalStatus.value = 'success';
      }
    } catch {
      internalStatus.value = 'error';
    }
  };

  return (
    <Button {...props} disabled={disabled || activeStatus === 'pending'} onClick={event => void handleClick(event)}>
      <AnimatePresence mode="popLayout" initial={false}>
        {activeStatus === 'pending' && (
          <m.span
            key="pending"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={STUDIO_TRANSITION.micro}
            className="inline-flex items-center gap-1.5"
          >
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            <span>{pendingLabel ?? children}</span>
          </m.span>
        )}
        {activeStatus === 'success' && (
          <m.span
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={STUDIO_TRANSITION.micro}
            className="inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-live" />
            <span>{successLabel ?? children}</span>
          </m.span>
        )}
        {activeStatus === 'error' && (
          <m.span
            key="error"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={STUDIO_TRANSITION.micro}
            className="inline-flex items-center gap-1.5"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-destructive" />
            <span>{errorLabel ?? children}</span>
          </m.span>
        )}
        {activeStatus === 'idle' && (
          <m.span
            key="idle"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={STUDIO_TRANSITION.micro}
            className="inline-flex items-center gap-1.5"
          >
            {children}
          </m.span>
        )}
      </AnimatePresence>
    </Button>
  );
}
