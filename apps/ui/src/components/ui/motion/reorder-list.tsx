/**
 * @module ui/components/ui/motion/reorder-list
 * @description Lista reordenável em tempo real encapsulada sobre `motion/react` (`Reorder`, `useDragControls` e sombra dinâmica).
 */

import { createContext, useContext, useState, type ReactNode } from 'react';
import { Reorder, m, useDragControls, type DragControls } from 'motion/react';
import { GripVertical } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';
import { STUDIO_TRANSITION } from './tokens';

interface ReorderItemContextValue {
  dragControls: DragControls;
  isActive: boolean;
  onPress: () => void;
}

const ReorderItemContext = createContext<ReorderItemContextValue | null>(null);

interface ReorderListContextValue {
  isDraggingAny: boolean;
  setIsDraggingAny: (dragging: boolean) => void;
}

const ReorderListContext = createContext<ReorderListContextValue>({
  isDraggingAny: false,
  setIsDraggingAny: () => undefined,
});

/** Propriedades do container de lista reordenável em tempo real. */
export interface ReorderListProps<T> {
  values: T[];
  onReorder: (nextValues: T[]) => void;
  gap?: 'none' | 'xs' | 'sm';
  className?: string;
  children: ReactNode;
}

/**
 * Container vertical reordenável em tempo real via Pointer Events (`motion/react` `Reorder.Group`).
 */
export function ReorderList<T>({ values, onReorder, gap = 'sm', className, children }: ReorderListProps<T>) {
  const [isDraggingAny, setIsDraggingAny] = useState(false);
  const gapClass = gap === 'none' ? '' : gap === 'xs' ? 'gap-0.5' : 'gap-1';
  return (
    <ReorderListContext.Provider value={{ isDraggingAny, setIsDraggingAny }}>
      <Reorder.Group
        axis="y"
        values={values}
        onReorder={onReorder}
        className={cn('flex flex-col', gapClass, className)}
      >
        {children}
      </Reorder.Group>
    </ReorderListContext.Provider>
  );
}

/** Propriedades de cada item reordenável em tempo real. */
export interface ReorderListItemProps<T> {
  value: T;
  layoutId?: string;
  radius?: 'md' | 'xl';
  onDragStart?: () => void;
  onDragEnd?: () => void;
  className?: string;
  children: ReactNode;
}

/**
 * Item reordenável com sombra elevada dinâmica enquanto arrastado exclusivamente pela alça `ReorderDragHandle`.
 */
export function ReorderListItem<T>({
  value,
  layoutId,
  radius = 'xl',
  onDragStart,
  onDragEnd,
  className,
  children,
}: ReorderListItemProps<T>) {
  const listContext = useContext(ReorderListContext);
  const dragControls = useDragControls();
  const [isDragging, setIsDragging] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const radiusClass = radius === 'md' ? 'rounded-md' : 'rounded-xl';

  return (
    <Reorder.Item
      value={value}
      layoutId={layoutId}
      transition={STUDIO_TRANSITION.tactileSpring}
      dragListener={false}
      dragControls={dragControls}
      onDragStart={() => {
        setIsDragging(true);
        listContext.setIsDraggingAny(true);
        onDragStart?.();
      }}
      onDragEnd={() => {
        setIsDragging(false);
        setIsPressed(false);
        listContext.setIsDraggingAny(false);
        onDragEnd?.();
      }}
      onPointerUp={() => {
        setIsPressed(false);
        listContext.setIsDraggingAny(false);
      }}
      onPointerCancel={() => {
        setIsPressed(false);
        listContext.setIsDraggingAny(false);
      }}
      data-slot="reorder-item"
      data-dragging={isDragging ? 'true' : undefined}
      className={cn(
        'relative list-none will-change-transform',
        radiusClass,
        isDragging && 'z-20 shadow-xl',
        listContext.isDraggingAny && !isDragging && 'pointer-events-none select-none',
        className,
      )}
    >
      <ReorderItemContext.Provider
        value={{
          dragControls,
          isActive: isDragging || isPressed,
          onPress: () => setIsPressed(true),
        }}
      >
        {children}
      </ReorderItemContext.Provider>
    </Reorder.Item>
  );
}

/** Propriedades da alça de arraste para itens dentro de `ReorderListItem`. */
export interface ReorderDragHandleProps {
  title?: string;
  size?: 'sm' | 'md';
  hitArea?: 'default' | 'strip';
  className?: string;
}

/**
 * Alça acessível (`GripVertical`) com feedback de mola e tooltip para iniciar o drag em tempo real.
 */
export function ReorderDragHandle({
  title = 'Arrastar para reordenar',
  size = 'md',
  hitArea = 'default',
  className,
}: ReorderDragHandleProps) {
  const itemContext = useContext(ReorderItemContext);
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <button
      type="button"
      data-slot="reorder-handle"
      aria-label={title}
      title={title}
      onClick={event => event.stopPropagation()}
      onDoubleClick={event => event.stopPropagation()}
      onPointerDown={event => {
        if (!itemContext) return;
        event.stopPropagation();
        event.preventDefault();
        try {
          (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
        } catch {
          // ambiente sem suporte a setPointerCapture
        }
        itemContext.onPress();
        itemContext.dragControls.start(event);
      }}
      style={{ touchAction: 'none' }}
      className={cn(
        hitArea === 'strip'
          ? 'absolute inset-y-0 right-0 z-10 flex w-8 cursor-grab items-center justify-center rounded-r-xl text-subtle-foreground transition-colors hover:bg-hover/40 hover:text-foreground-soft active:cursor-grabbing'
          : 'inline-flex shrink-0 cursor-grab items-center justify-center rounded p-0.5 text-subtle-foreground transition-colors hover:bg-hover/60 hover:text-foreground-soft active:cursor-grabbing',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
        className,
      )}
    >
      <m.span
        animate={{ scale: itemContext?.isActive ? 0.88 : 1 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="flex items-center justify-center"
      >
        <GripVertical className={iconClass} strokeWidth={1.75} aria-hidden="true" />
      </m.span>
    </button>
  );
}
