/**
 * @module slices/navigation/ui/components/TopBarToolSlots
 * @description Slots editáveis de atalhos rápidos na barra superior com reordenação por drag-and-drop.
 */

import { useSignal } from '@preact/signals-react';
import { Check, GripVertical, Plus } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { PopoverMenuPresence } from '@ui/components/ui/popover-menu';
import { Surface } from '@ui/components/ui/surface';
import { toast } from '@ui/components/ui/sonner';
import { MAX_TOPBAR_SLOTS, type TopBarToolId } from '../../contracts/settings-contracts';
import { useTopBarToolsMenu } from '../hooks/useTopBarMenus';
import { useSettingsQuery, useUpdateSettingsMutation } from '../queries/settings-queries';
import type { OperatorTopBarStatus, OperatorTopBarToolActions } from '../types/topbar-types';
import { TOPBAR_TOOL_CATALOG, TOPBAR_TOOL_MAP } from './topbar-tool-catalog';

interface TopBarToolSlotsProps {
  status: OperatorTopBarStatus;
  tools: OperatorTopBarToolActions;
}

function toggleSlot(current: TopBarToolId[], toolId: TopBarToolId): TopBarToolId[] | null {
  if (current.includes(toolId)) {
    return current.filter(id => id !== toolId);
  }
  if (current.length >= MAX_TOPBAR_SLOTS) {
    return null;
  }
  return [...current, toolId];
}

function reorderSlots(current: TopBarToolId[], fromIndex: number, toIndex: number): TopBarToolId[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= current.length) return current;
  const copy = [...current];
  const [moved] = copy.splice(fromIndex, 1);
  if (!moved) return current;
  copy.splice(Math.min(toIndex, copy.length), 0, moved);
  return copy;
}

/**
 * Renderiza os slots rápidos fixados na barra superior e o popover com seção Fixados (arrastável) e Disponíveis.
 */
export function TopBarToolSlots({ status, tools }: TopBarToolSlotsProps) {
  const { data: settings } = useSettingsQuery();
  const updateSettings = useUpdateSettingsMutation();
  const { isOpen, menuRef, toggleMenu } = useTopBarToolsMenu();
  const draggedSlotIndex = useSignal<number | null>(null);
  const dropTargetIndex = useSignal<number | null>(null);
  const activeSlots = settings.topbar.slots;
  const pinnedEntries = activeSlots.map(id => TOPBAR_TOOL_MAP[id]);
  const unpinnedEntries = TOPBAR_TOOL_CATALOG.filter(entry => !activeSlots.includes(entry.id));

  const persistSlots = (nextSlots: TopBarToolId[]) => {
    updateSettings.mutate(
      { topbar: { slots: nextSlots } },
      {
        onError: error => {
          toast.error('Falha ao salvar atalhos', {
            description: error instanceof Error ? error.message : 'Tente novamente.',
          });
        },
      },
    );
  };

  const handleToggle = (toolId: TopBarToolId) => {
    const nextSlots = toggleSlot(activeSlots, toolId);
    if (!nextSlots) {
      toast.info(`Limite de ${MAX_TOPBAR_SLOTS} atalhos atingido`, {
        description: 'Remova um atalho fixo antes de adicionar outro.',
      });
      return;
    }
    persistSlots(nextSlots);
  };

  const resetDrag = () => {
    draggedSlotIndex.value = null;
    dropTargetIndex.value = null;
  };

  return (
    <div className="flex shrink-0 items-center gap-1" data-testid="topbar-tool-slots">
      {activeSlots.map(slotId => {
        const entry = TOPBAR_TOOL_MAP[slotId];
        const onSelect = entry.resolveAction(tools);
        if (!onSelect) return null;
        const Icon = entry.icon;
        const isHighlighted = Boolean(entry.isActive?.(status));
        return (
          <Button
            key={slotId}
            variant={isHighlighted ? 'positive' : 'ghost'}
            size="icon-sm"
            onClick={onSelect}
            title={entry.label}
            aria-label={entry.shortLabel}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
        );
      })}

      <div className="relative" ref={menuRef}>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleMenu}
          title="Personalizar atalhos"
          aria-label="Personalizar atalhos da barra superior"
          data-testid="topbar-slots-customize-btn"
        >
          <Plus className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
        </Button>

        <PopoverMenuPresence isOpen={isOpen} align="left" width="lg">
          <ContextMenuLabel>
            Fixados ({activeSlots.length}/{MAX_TOPBAR_SLOTS})
          </ContextMenuLabel>
          <div className="flex max-h-96 flex-col gap-0.5 overflow-y-auto px-1.5 py-1">
            {pinnedEntries.map((entry, index) => {
              const Icon = entry.icon;
              const isDropTarget = dropTargetIndex.value === index && draggedSlotIndex.value !== index;
              return (
                <div
                  key={entry.id}
                  draggable
                  data-testid={`pinned-slot-${entry.id}`}
                  onDragStart={event => {
                    draggedSlotIndex.value = index;
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', String(index));
                  }}
                  onDragOver={event => {
                    if (draggedSlotIndex.value === null) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    dropTargetIndex.value = index;
                  }}
                  onDragEnd={resetDrag}
                  onDrop={event => {
                    event.preventDefault();
                    const fromIdx = draggedSlotIndex.value;
                    resetDrag();
                    if (fromIdx === null) return;
                    const reordered = reorderSlots(activeSlots, fromIdx, index);
                    if (reordered !== activeSlots) persistSlots(reordered);
                  }}
                  className="relative flex items-center"
                >
                  {isDropTarget && (
                    <Surface
                      tone="accent-solid"
                      radius="full"
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-0.5 right-1 left-1 z-10 h-0.5"
                    />
                  )}
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => handleToggle(entry.id)}
                    className="w-full min-w-0 justify-start overflow-hidden"
                  >
                    <GripVertical
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 cursor-grab text-faint-foreground"
                      strokeWidth={1.5}
                    />
                    <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                    <span className="truncate">{entry.shortLabel}</span>
                    <Check className="ml-auto h-3 w-3 shrink-0 text-live-foreground" />
                  </Button>
                </div>
              );
            })}

            {unpinnedEntries.length > 0 && (
              <>
                <ContextMenuSeparator />
                <ContextMenuLabel>Disponíveis</ContextMenuLabel>
                {unpinnedEntries.map(entry => {
                  const Icon = entry.icon;
                  return (
                    <Button
                      key={entry.id}
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggle(entry.id)}
                      className="w-full min-w-0 justify-start overflow-hidden"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                      <span className="truncate">{entry.shortLabel}</span>
                    </Button>
                  );
                })}
              </>
            )}
          </div>
        </PopoverMenuPresence>
      </div>
    </div>
  );
}
