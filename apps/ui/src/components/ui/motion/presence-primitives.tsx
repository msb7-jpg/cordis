import type { ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { OVERLAY_OFFSET_PX, STUDIO_TRANSITION } from './tokens';

export type PresenceDirection = 'none' | 'up' | 'down' | 'left' | 'right';

export interface PresencePanelProps {
  contentKey: string | number;
  direction?: PresenceDirection;
  distance?: number;
  speed?: 'micro' | 'fast' | 'base' | 'ambient';
  mode?: 'sync' | 'wait' | 'popLayout' | 'enter-only';
  initial?: boolean;
  className?: string;
  children: ReactNode;
}

function resolveDirectionOffset(direction: PresenceDirection, distance: number): { x: number; y: number } {
  switch (direction) {
    case 'up':
      return { x: 0, y: distance };
    case 'down':
      return { x: 0, y: -distance };
    case 'left':
      return { x: distance, y: 0 };
    case 'right':
      return { x: -distance, y: 0 };
    case 'none':
      return { x: 0, y: 0 };
  }
}

/**
 * Painel genérico para transições suaves entre estados ou abas identificadas por `contentKey`.
 */
export function PresencePanel({
  contentKey,
  direction = 'none',
  distance = OVERLAY_OFFSET_PX.tab,
  speed = 'fast',
  mode = 'wait',
  initial = false,
  className,
  children,
}: PresencePanelProps) {
  const offset = resolveDirectionOffset(direction, distance);
  const transition = STUDIO_TRANSITION[speed];

  if (mode === 'enter-only') {
    return (
      <m.div
        key={contentKey}
        initial={{ opacity: 0, x: offset.x, y: offset.y }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={transition}
        className={cn(className)}
      >
        {children}
      </m.div>
    );
  }

  return (
    <AnimatePresence mode={mode} initial={initial}>
      <m.div
        key={contentKey}
        initial={{ opacity: 0, x: offset.x, y: offset.y }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        exit={{ opacity: 0, x: -offset.x * 0.5, y: -offset.y * 0.5 }}
        transition={transition}
        className={cn(className)}
      >
        {children}
      </m.div>
    </AnimatePresence>
  );
}

export interface CollapsibleRegionProps {
  isOpen: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Região colapsável com expansão/recolhimento suave em altura e opacidade.
 */
export function CollapsibleRegion({ isOpen, className, children }: CollapsibleRegionProps) {
  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <m.div
          key="collapsible-region"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={STUDIO_TRANSITION.base}
          className={cn('overflow-hidden', className)}
        >
          {children}
        </m.div>
      )}
    </AnimatePresence>
  );
}

export interface OverlayPresenceProps {
  isOpen: boolean;
  contentKey?: string | number;
  anchor?: 'top' | 'bottom' | 'center' | 'none';
  className?: string;
  children: ReactNode;
}

function resolveOverlayOffset(anchor: 'top' | 'bottom' | 'center' | 'none'): { y: number; scale: number } {
  switch (anchor) {
    case 'top':
      return { y: OVERLAY_OFFSET_PX.top, scale: 0.985 };
    case 'bottom':
      return { y: OVERLAY_OFFSET_PX.bottom, scale: 0.985 };
    case 'center':
      return { y: 0, scale: 0.97 };
    case 'none':
      return { y: 0, scale: 1 };
  }
}

/**
 * Wrapper para entrada e saída suave de overlays, alertas e banners posicionados sobre a cena.
 */
export function OverlayPresence({
  isOpen,
  contentKey = 'overlay',
  anchor = 'bottom',
  className,
  children,
}: OverlayPresenceProps) {
  const { y, scale } = resolveOverlayOffset(anchor);

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <m.div
          key={contentKey}
          initial={{ opacity: 0, y, scale }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y, scale }}
          transition={STUDIO_TRANSITION.base}
          className={cn(className)}
        >
          {children}
        </m.div>
      )}
    </AnimatePresence>
  );
}

export interface RetainedOverlayProps<T> {
  item: T | null | undefined;
  getKey: (item: T) => string | number;
  anchor?: 'top' | 'bottom' | 'center' | 'none';
  className?: string;
  children: (activeItem: T) => ReactNode;
}

/**
 * Mantém o último elemento renderizado via `AnimatePresence` durante a animação de saída,
 * evitando flash vazio ao dispensar alertas ou banners dinâmicos.
 */
export function RetainedOverlay<T>({ item, getKey, anchor = 'bottom', className, children }: RetainedOverlayProps<T>) {
  const { y, scale } = resolveOverlayOffset(anchor);

  return (
    <AnimatePresence initial={false}>
      {item !== null && item !== undefined && (
        <m.div
          key={getKey(item)}
          initial={{ opacity: 0, y, scale }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y, scale }}
          transition={STUDIO_TRANSITION.base}
          className={cn(className)}
        >
          {children(item)}
        </m.div>
      )}
    </AnimatePresence>
  );
}

export interface BlurRevealProps {
  contentKey: string | number;
  className?: string;
  children: ReactNode;
}

/**
 * Reveal suave de foco (`blur` → nítido) sem desmontar o contêiner pai nem deslocar o layout.
 */
export function BlurReveal({ contentKey, className, children }: BlurRevealProps) {
  return (
    <m.div
      key={contentKey}
      initial={{ opacity: 0.3, scale: 0.96, filter: 'blur(8px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      transition={STUDIO_TRANSITION.ambient}
      className={cn(className)}
    >
      {children}
    </m.div>
  );
}
