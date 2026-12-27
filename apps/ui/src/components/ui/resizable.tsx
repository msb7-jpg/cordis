/**
 * @module ui/components/ui/resizable
 * @description Painéis redimensionáveis baseados no shadcn/ui (`react-resizable-panels` v4).
 */

import * as ResizablePrimitive from 'react-resizable-panels';
import { cn } from '@ui/lib/utils';
import { GripVertical } from './icons';

/**
 * Grupo de painéis redimensionáveis (horizontal ou vertical).
 */
function ResizablePanelGroup({ className, ...props }: ResizablePrimitive.GroupProps) {
  return (
    <ResizablePrimitive.Group
      data-slot="resizable-panel-group"
      className={cn('flex h-full w-full aria-[orientation=vertical]:flex-col', className)}
      {...props}
    />
  );
}

/**
 * Painel individual dentro de um `ResizablePanelGroup`.
 */
function ResizablePanel({ ...props }: ResizablePrimitive.PanelProps) {
  return <ResizablePrimitive.Panel data-slot="resizable-panel" {...props} />;
}

/** Propriedades da alça divisória `ResizableHandle`. */
export interface ResizableHandleProps extends ResizablePrimitive.SeparatorProps {
  withHandle?: boolean;
}

/**
 * Separador arrastável entre painéis redimensionáveis.
 */
function ResizableHandle({ withHandle, className, ...props }: ResizableHandleProps) {
  return (
    <ResizablePrimitive.Separator
      data-slot="resizable-handle"
      className={cn(
        'relative flex w-px shrink-0 items-center justify-center bg-border-subtle transition-colors hover:bg-border-focus focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-border-focus',
        'after:absolute after:inset-y-0 after:left-1/2 after:w-1.5 after:-translate-x-1/2',
        'aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:h-1.5 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2',
        '[&[aria-orientation=horizontal]>div]:rotate-90',
        className,
      )}
      {...props}
    >
      {withHandle && (
        <div className="z-10 flex h-4 w-3 items-center justify-center rounded-xs border border-border-strong bg-elevated text-muted-foreground">
          <GripVertical className="size-2.5" />
        </div>
      )}
    </ResizablePrimitive.Separator>
  );
}

export { ResizableHandle, ResizablePanel, ResizablePanelGroup };
