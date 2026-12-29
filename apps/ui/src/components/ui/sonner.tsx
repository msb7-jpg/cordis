/**
 * @module ui/components/ui/sonner
 * @description Toaster global baseado exatamente no estilo oficial do shadcn/ui Sonner, adaptado com S1 Smoke Glass.
 */

import type { ComponentProps, CSSProperties } from 'react';
import { Toaster as SonnerToaster, toast } from 'sonner';
import { AlertCircle, AlertTriangle, Bell, CheckCircle2, Loader2 } from './icons';

export type ToasterProps = ComponentProps<typeof SonnerToaster>;

const TOASTER_STYLE = {
  '--normal-bg': 'rgba(15, 15, 18, 0.58)',
  '--normal-text': 'var(--color-foreground)',
  '--normal-border': 'rgba(255, 255, 255, 0.1)',
  '--border-radius': '0.75rem',
} as CSSProperties;

/**
 * Host de Toasts global (shadcn/ui Sonner) no topo central com S1 Smoke Glass e botão de fechar.
 */
export function Toaster({
  position = 'top-center',
  offset = { top: 16 },
  closeButton = true,
  toastOptions,
  ...props
}: ToasterProps) {
  return (
    <SonnerToaster
      theme="dark"
      position={position}
      offset={offset}
      closeButton={closeButton}
      className="group font-sans"
      style={TOASTER_STYLE}
      toastOptions={{
        ...toastOptions,
        classNames: {
          ...toastOptions?.classNames,
          description: ['line-clamp-3 break-words', toastOptions?.classNames?.description].filter(Boolean).join(' '),
        },
      }}
      icons={{
        success: <CheckCircle2 className="size-4 text-live-foreground" />,
        info: <Bell className="size-4 text-info-foreground" />,
        warning: <AlertTriangle className="size-4 text-warning-foreground" />,
        error: <AlertCircle className="size-4 text-destructive-foreground" />,
        loading: <Loader2 className="size-4 animate-spin text-muted-foreground" />,
      }}
      {...props}
    />
  );
}

export { toast };
