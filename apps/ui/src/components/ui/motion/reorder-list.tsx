/**
 * @module ui/components/ui/motion/reorder-list
 * @description Lista reordenável em tempo real encapsulada sobre `motion/react` (`Reorder`, `useDragControls` e sombra dinâmica).
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  Reorder,
  animate,
  m,
  useDragControls,
  useMotionValue,
  type DragControls,
  type MotionValue,
} from 'motion/react';
import { GripVertical } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';
import { STUDIO_TRANSITION } from './tokens';

const INACTIVE_SHADOW = '0px 0px 0px rgba(0,0,0,0)';
const ACTIVE_SHADOW = '0px 10px 24px rgba(0,0,0,0.42)';

interface ReorderItemContextValue {
  dragControls: DragControls;
  isActive: boolean;
  onPress: () => void;
}

const ReorderItemContext = createContext<ReorderItemContextValue | null>(null);

function useRaisedShadow(value: MotionValue<number>): MotionValue<string> {
  const boxShadow = useMotionValue(INACTIVE_SHADOW);

  useEffect(() => {
    let isActive = false;
    const unsubscribe = value.on('change', latest => {
      const nextActive = latest !== 0;
      if (nextActive === isActive) return;
      isActive = nextActive;
      animate(boxShadow, nextActive ? ACTIVE_SHADOW : INACTIVE_SHADOW, { duration: 0.16 });
    });
    return () => unsubscribe();
  }, [value, boxShadow]);

  return boxShadow;
}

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
  const gapClass = gap === 'none' ? '' : gap === 'xs' ? 'gap-0.5' : 'gap-1';
  return (
    <Reorder.Group axis="y" values={values} onReorder={onReorder} className={cn('flex flex-col', gapClass, className)}>
      {children}
    </Reorder.Group>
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
  const yOffset = useMotionValue(0);
  const boxShadow = useRaisedShadow(yOffset);
  const dragControls = useDragControls();
  const [isDragging, setIsDragging] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const radiusClass = radius === 'md' ? 'rounded-md' : 'rounded-xl';

  return (
    <Reorder.Item
      value={value}
      layoutId={layoutId}
      style={{ y: yOffset, boxShadow }}
      transition={STUDIO_TRANSITION.tactileSpring}
      dragListener={false}
      dragControls={dragControls}
      onDragStart={() => {
        setIsDragging(true);
        onDragStart?.();
      }}
      onDragEnd={() => {
        setIsDragging(false);
        setIsPressed(false);
        onDragEnd?.();
      }}
      onPointerUp={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      data-slot="reorder-item"
      data-dragging={isDragging ? 'true' : undefined}
      className={cn('relative list-none', radiusClass, isDragging && 'z-20', className)}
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
  className?: string;
}

/**
 * Alça acessível (`GripVertical`) com feedback de mola e tooltip para iniciar o drag em tempo real.
 */
export function ReorderDragHandle({
  title = 'Arrastar para reordenar',
  size = 'md',
  className,
}: ReorderDragHandleProps) {
  const itemContext = useContext(ReorderItemContext);
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <m.button
      type="button"
      data-slot="reorder-handle"
      aria-label={title}
      title={title}
      animate={{ scale: itemContext?.isActive ? 0.88 : 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      onClick={event => event.stopPropagation()}
      onDoubleClick={event => event.stopPropagation()}
      onPointerDown={event => {
        if (!itemContext) return;
        event.stopPropagation();
        event.preventDefault();
        itemContext.onPress();
        itemContext.dragControls.start(event);
      }}
      style={{ touchAction: 'none' }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded p-0.5 text-subtle-foreground transition-colors',
        'cursor-grab hover:bg-hover/60 hover:text-foreground-soft active:cursor-grabbing',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
        className,
      )}
    >
      <GripVertical className={iconClass} strokeWidth={1.75} aria-hidden="true" />
    </m.button>
  );
}
