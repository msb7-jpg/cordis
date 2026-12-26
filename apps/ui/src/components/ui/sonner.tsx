/**
 * @module ui/components/ui/sonner
 * @description Primitiva de Toaster global do Slate Pro Studio baseada no Sonner.
 */

import type { ComponentProps } from 'react';
import { Toaster as SonnerToaster, toast } from 'sonner';
import { AlertCircle, AlertTriangle, CheckCircle2, Bell, Loader2 } from './icons';

export type ToasterProps = ComponentProps<typeof SonnerToaster>;

/**
 * Host de Toasts do sistema Slate Pro Studio com suporte a empilhamento físico e tema escuro.
 */
export function Toaster({ position = 'bottom-right', offset = { bottom: 16, right: 16 }, ...props }: ToasterProps) {
  return (
    <SonnerToaster
      theme="dark"
      position={position}
      offset={offset}
      className="group font-sans"
      richColors={false}
      expand={false}
      gap={8}
      icons={{
        success: <CheckCircle2 className="h-4 w-4 text-live-foreground shrink-0" />,
        error: <AlertCircle className="h-4 w-4 text-destructive-foreground shrink-0" />,
        warning: <AlertTriangle className="h-4 w-4 text-warning-foreground shrink-0" />,
        info: <Bell className="h-4 w-4 text-info-foreground shrink-0" />,
        loading: <Loader2 className="h-4 w-4 animate-spin text-muted-foreground shrink-0" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            'group flex items-center gap-3 w-full max-w-md p-3.5 rounded-xl border border-border-strong bg-elevated text-foreground shadow-2xl transition-all select-none text-xs',
          title: 'font-semibold text-foreground text-xs leading-tight',
          description: 'text-muted-foreground text-caption leading-relaxed mt-0.5 line-clamp-3 break-words',
          actionButton:
            'bg-surface hover:bg-hover text-foreground-secondary font-mono text-2xs uppercase tracking-wider px-2.5 py-1 rounded-md border border-border-strong transition-colors',
          cancelButton:
            'bg-transparent hover:bg-surface text-muted-foreground font-mono text-2xs uppercase tracking-wider px-2 py-1 rounded transition-colors',
          closeButton:
            'border-border bg-surface text-muted-foreground hover:text-foreground hover:bg-hover transition-colors',
          success: 'border-live/25 bg-elevated text-foreground',
          error: 'border-destructive/30 bg-elevated text-foreground',
          warning: 'border-warning/30 bg-elevated text-foreground',
          info: 'border-info/25 bg-elevated text-foreground',
        },
      }}
      {...props}
    />
  );
}

export { toast };
