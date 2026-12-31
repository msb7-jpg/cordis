import { useEffect, useId, useState, type HTMLAttributes, type ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AnimatePresence, m } from 'motion/react';
import { X } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';
import { Button } from './button';
import { OVERLAY_OFFSET_PX, STUDIO_TRANSITION } from './motion/tokens';

const ESCAPE_KEYS = new Set(['Escape']);
const DEFAULT_MODAL_UNMOUNT_DELAY_MS = 260;

const openModalStack: string[] = [];

function pushModalToStack(modalId: string): void {
  const existingIndex = openModalStack.indexOf(modalId);
  if (existingIndex !== -1) {
    openModalStack.splice(existingIndex, 1);
  }
  openModalStack.push(modalId);
}

function removeModalFromStack(modalId: string): void {
  const existingIndex = openModalStack.indexOf(modalId);
  if (existingIndex !== -1) {
    openModalStack.splice(existingIndex, 1);
  }
}

function isTopOfModalStack(modalId: string): boolean {
  return openModalStack[openModalStack.length - 1] === modalId;
}

function hasOpenNestedPopup(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('[data-radix-popper-content-wrapper], [role="menu"]'));
}

export interface DeferredModalMountProps {
  isOpen: boolean;
  unmountDelayMs?: number;
  children: ReactNode;
}

/**
 * Mantém um modal montado durante sua animação de saída e o desmonta logo após,
 * garantindo reset automático de todo estado efêmero interno ao reabrir.
 */
export function DeferredModalMount({
  isOpen,
  unmountDelayMs = DEFAULT_MODAL_UNMOUNT_DELAY_MS,
  children,
}: DeferredModalMountProps) {
  const [shouldRender, setShouldRender] = useState(isOpen);

  if (isOpen && !shouldRender) {
    setShouldRender(true);
  }

  useEffect(() => {
    if (isOpen) return;
    const timer = window.setTimeout(() => {
      setShouldRender(false);
    }, unmountDelayMs);
    return () => window.clearTimeout(timer);
  }, [isOpen, unmountDelayMs]);

  if (!isOpen && !shouldRender) {
    return null;
  }
  return <>{children}</>;
}

export const modalDialogVariants = cva(
  'flex w-full flex-col rounded-xl border text-foreground modal-specular-shell overflow-hidden',
  {
    variants: {
      tone: {
        default: 'border-border bg-surface',
        canvas: 'border-border-subtle bg-canvas',
      },
      size: {
        sm: 'max-w-md',
        md: 'max-w-lg',
        lg: 'max-w-2xl',
        xl: 'max-w-4xl',
        '2xl': 'max-w-6xl',
        spotlight: 'max-w-2xl bg-canvas/85 backdrop-blur-md',
      },
      height: {
        auto: 'max-h-[90vh]',
        content: 'max-h-[85vh]',
        'fixed-md': 'h-[min(36rem,85vh)]',
        'fixed-lg': 'h-[80vh]',
        'fixed-xl': 'h-[90vh]',
      },
    },
    defaultVariants: {
      tone: 'default',
      size: 'lg',
      height: 'auto',
    },
  },
);

export interface ModalProps extends VariantProps<typeof modalDialogVariants> {
  isOpen: boolean;
  onClose: () => void;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  align?: 'center' | 'top';
  testId?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Diálogo modal padronizado do Design System Slate Pro Studio com backdrop,
 * fechamento por Esc e clique externo encapsulados.
 */
export function Modal({
  isOpen,
  onClose,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  align = 'center',
  tone,
  size,
  height,
  testId,
  className,
  children,
}: ModalProps) {
  const modalId = useId();

  useEffect(() => {
    if (!isOpen) return;
    pushModalToStack(modalId);
    return () => removeModalFromStack(modalId);
  }, [isOpen, modalId]);

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!ESCAPE_KEYS.has(event.key)) return;
      if (!isTopOfModalStack(modalId)) return;
      if (hasOpenNestedPopup()) return;
      onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeOnEscape, modalId, onClose]);

  const isTopAligned = align === 'top';

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <m.div
          key="modal-backdrop"
          data-slot="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: STUDIO_TRANSITION.overlayIn }}
          exit={{ opacity: 0, transition: STUDIO_TRANSITION.overlayOut }}
          onClick={closeOnBackdropClick ? onClose : undefined}
          className={cn(
            'fixed inset-0 z-50 flex justify-center bg-backdrop p-4 select-none',
            isTopAligned ? 'items-start pt-16' : 'items-center',
          )}
        >
          <m.div
            key="modal-dialog"
            data-slot="modal-dialog"
            role="dialog"
            aria-modal="true"
            data-testid={testId}
            initial={
              isTopAligned
                ? { opacity: 0, y: -OVERLAY_OFFSET_PX.panel, scale: 0.985 }
                : { opacity: 0, scale: 0.97, y: OVERLAY_OFFSET_PX.tab }
            }
            animate={{ opacity: 1, y: 0, scale: 1, transition: STUDIO_TRANSITION.overlayIn }}
            exit={
              isTopAligned
                ? { opacity: 0, y: -OVERLAY_OFFSET_PX.tab, scale: 0.985, transition: STUDIO_TRANSITION.overlayOut }
                : { opacity: 0, scale: 0.98, transition: STUDIO_TRANSITION.overlayOut }
            }
            onClick={event => event.stopPropagation()}
            className={cn(modalDialogVariants({ tone, size, height }), 'will-change-transform', className)}
          >
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

export interface ModalHeaderProps {
  icon?: ReactNode;
  title: ReactNode;
  actions?: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  closeTitle?: string;
  bordered?: boolean;
  tone?: 'transparent' | 'surface' | 'canvas';
  className?: string;
}

/**
 * Cabeçalho canônico de modal com superfície limpa, ícone sutil e botão fechar acessível.
 */
export function ModalHeader({
  icon,
  title,
  actions,
  onClose,
  closeLabel = 'Dispensar',
  closeTitle = 'Fechar (Esc)',
  bordered = true,
  tone = 'transparent',
  className,
}: ModalHeaderProps) {
  const toneClass = tone === 'canvas' ? 'bg-canvas' : tone === 'surface' ? 'bg-surface' : 'bg-transparent';
  return (
    <div
      data-slot="modal-header"
      className={cn(
        'flex min-h-11 items-center justify-between gap-3 px-5 py-2.5 shrink-0',
        toneClass,
        bordered && 'border-b border-border-subtle',
        className,
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        {icon && <span className="text-muted-foreground shrink-0">{icon}</span>}
        <h2 className="text-ui font-semibold tracking-tight text-foreground truncate">{title}</h2>
      </div>
      {(actions || onClose) && (
        <div className="flex items-center gap-2 shrink-0">
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          {onClose && (
            <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={closeLabel} title={closeTitle}>
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function ModalBody({
  className,
  padding = 'md',
  scrollable = true,
  tone,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  scrollable?: boolean;
  tone?: 'surface' | 'well' | 'canvas';
}) {
  const paddingClass = padding === 'none' ? '' : padding === 'sm' ? 'p-3' : padding === 'lg' ? 'p-6' : 'p-5';
  const toneClass =
    tone === 'well' ? 'bg-well' : tone === 'canvas' ? 'bg-canvas' : tone === 'surface' ? 'bg-surface' : '';
  return (
    <div
      data-slot="modal-body"
      className={cn(
        'flex-1 min-h-0 min-w-0',
        toneClass,
        scrollable ? 'overflow-y-auto scrollbar-gutter-stable' : 'overflow-hidden',
        paddingClass,
        className,
      )}
      {...props}
    />
  );
}

export function ModalFooter({
  bordered = true,
  tone = 'transparent',
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { bordered?: boolean; tone?: 'transparent' | 'surface' | 'canvas' }) {
  const toneClass = tone === 'canvas' ? 'bg-canvas' : tone === 'surface' ? 'bg-surface' : 'bg-transparent';
  return (
    <div
      data-slot="modal-footer"
      className={cn(
        'flex min-h-11 items-center justify-end gap-2 px-5 py-2.5 shrink-0',
        toneClass,
        bordered && 'border-t border-border-subtle',
        className,
      )}
      {...props}
    />
  );
}
