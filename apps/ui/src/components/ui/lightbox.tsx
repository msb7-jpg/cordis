import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { X } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';
import { Button } from './button';
import { STUDIO_TRANSITION } from './motion/tokens';

const ESCAPE_KEYS = new Set(['Escape']);

export interface LightboxProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  action?: ReactNode;
  closeLabel?: string;
  testId?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Lightbox em tela cheia sem bordas ou molduras para visualização limpa de imagens e vídeos.
 * Sem `backdrop-filter` animado para manter fluidez no WebView/Tauri.
 */
export function Lightbox({
  isOpen,
  onClose,
  title,
  action,
  closeLabel = 'Fechar visualização',
  testId,
  className,
  children,
}: LightboxProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (ESCAPE_KEYS.has(event.key)) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <m.div
          key="lightbox-scrim"
          role="dialog"
          aria-modal="true"
          data-slot="lightbox"
          data-testid={testId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: STUDIO_TRANSITION.overlayIn }}
          exit={{ opacity: 0, transition: STUDIO_TRANSITION.overlayOut }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/92 select-none"
        >
          <Button
            variant="overlay"
            size="icon-lg"
            onClick={event => {
              event.stopPropagation();
              onClose();
            }}
            aria-label={closeLabel}
            title="Fechar (Esc)"
            className="fixed top-4 right-4 z-20 rounded-full"
          >
            <X className="h-5 w-5" />
          </Button>

          <m.div
            key="lightbox-media"
            data-slot="lightbox-media"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1, transition: STUDIO_TRANSITION.overlayIn }}
            exit={{ opacity: 0, scale: 0.97, transition: STUDIO_TRANSITION.overlayOut }}
            onClick={event => event.stopPropagation()}
            className={cn(
              'relative flex max-h-[90vh] max-w-[92vw] items-center justify-center will-change-transform',
              className,
            )}
          >
            {children}
          </m.div>

          {(title || action) && (
            <div
              onClick={event => event.stopPropagation()}
              className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 px-6 py-4"
            >
              <div className="min-w-0 truncate text-xs font-medium text-foreground-soft drop-shadow">{title}</div>
              {action && <div className="shrink-0">{action}</div>}
            </div>
          )}
        </m.div>
      )}
    </AnimatePresence>
  );
}
