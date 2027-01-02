/**
 * @module slices/navigation/ui/components/TopBarToolSlots
 * @description Slots editáveis de atalhos rápidos na barra superior com reordenação em tempo real (`ReorderList`).
 */

import { useSignal } from '@preact/signals-react';
import { Check, Plus } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import {
  AnimatedToolbarSlot,
  AnimatedToolbarSlots,
  LayoutSlotRow,
  MotionLayoutGroup,
} from '@ui/components/ui/motion/layout-list';
import { ReorderDragHandle, ReorderList, ReorderListItem } from '@ui/components/ui/motion/reorder-list';
import { PopoverMenuPresence } from '@ui/components/ui/popover-menu';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { toast } from '@ui/components/ui/sonner';
import { tourStore } from '@ui/core/tour/tour-store';
import { cn } from '@ui/lib/utils';
import { MAX_TOPBAR_SLOTS, type TopBarToolId } from '../../../contracts/settings-contracts';
import { useTopBarToolsMenu } from '../../hooks/useTopBarMenus';
import { useSettingsSelect, useUpdateSettingsMutation } from '../../queries/settings-queries';
import type { OperatorTopBarStatus, OperatorTopBarToolActions } from '../../types/topbar-types';
import { TOPBAR_TOOL_CATALOG, TOPBAR_TOOL_MAP } from '../../utils/topbar-tool-catalog';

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

function arraysEqual(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((item, index) => item === second[index]);
}

const FAVORITES_TOUR_STEP_ID = 'topbar-favorites' as const;

/**
 * Renderiza os slots rápidos fixados na barra superior e o popover com seção Fixados (reordenação em tempo real) e Disponíveis.
 */
export function TopBarToolSlots({ status, tools }: TopBarToolSlotsProps) {
  const { data: slots } = useSettingsSelect(settings => settings.topbar.slots);
  const updateSettings = useUpdateSettingsMutation();
  const { isOpen, menuRef, toggleMenu } = useTopBarToolsMenu();
  const previewSlots = useSignal<TopBarToolId[] | null>(null);

  if (previewSlots.value && arraysEqual(previewSlots.value, slots)) {
    previewSlots.value = null;
  }

  const activeSlots = previewSlots.value ?? slots;
  const unpinnedEntries = TOPBAR_TOOL_CATALOG.filter(entry => !slots.includes(entry.id));

  const persistSlots = (nextSlots: TopBarToolId[]) => {
    updateSettings.mutate(
      { topbar: { slots: nextSlots } },
      {
        onError: error => {
          previewSlots.value = null;
          toast.error('Falha ao salvar atalhos', {
            description: error instanceof Error ? error.message : 'Tente novamente.',
          });
        },
      },
    );
  };

  const handleToggle = (toolId: TopBarToolId) => {
    const nextSlots = toggleSlot(slots, toolId);
    if (!nextSlots) {
      toast.info(`Limite de ${MAX_TOPBAR_SLOTS} atalhos atingido`, {
        description: 'Remova um atalho fixo antes de adicionar outro.',
      });
      return;
    }
    previewSlots.value = null;
    persistSlots(nextSlots);
  };

  const commitReorder = () => {
    const pending = previewSlots.value;
    if (!pending) return;
    if (!arraysEqual(pending, slots)) {
      persistSlots(pending);
    } else {
      previewSlots.value = null;
    }
  };

  const isFavoritesTourStep =
    tourStore.isOpen.value && (tourStore.currentStep.value?.id as string | undefined) === FAVORITES_TOUR_STEP_ID;

  return (
    <div
      className={cn('flex shrink-0 items-center', isFavoritesTourStep && 'relative z-50')}
      data-testid="topbar-tool-slots"
    >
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
            Fixados ({slots.length}/{MAX_TOPBAR_SLOTS})
          </ContextMenuLabel>
          <ScrollArea className="h-96">
            <MotionLayoutGroup id="topbar-slots-menu">
              <div className="flex flex-col px-1.5 py-1">
                <ReorderList
                  values={activeSlots}
                  gap="none"
                  onReorder={nextIds => {
                    previewSlots.value = nextIds;
                  }}
                >
                  {activeSlots.map(slotId => {
                    const entry = TOPBAR_TOOL_MAP[slotId];
                    const Icon = entry.icon;
                    return (
                      <ReorderListItem
                        key={entry.id}
                        value={entry.id}
                        layoutId={`topbar-slot-row-${entry.id}`}
                        radius="md"
                        onDragEnd={commitReorder}
                      >
                        <div data-testid={`pinned-slot-${entry.id}`} className="flex items-center gap-0.5 pb-0.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggle(entry.id)}
                            className="min-w-0 flex-1 justify-start overflow-hidden"
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                            <span className="truncate">{entry.shortLabel}</span>
                            <Check className="ml-auto h-3 w-3 shrink-0 text-live-foreground" />
                          </Button>
                          <ReorderDragHandle size="md" title="Arrastar para reordenar" />
                        </div>
                      </ReorderListItem>
                    );
                  })}
                </ReorderList>

                {unpinnedEntries.length > 0 && (
                  <>
                    <LayoutSlotRow>
                      <ContextMenuSeparator />
                      <ContextMenuLabel>Disponíveis</ContextMenuLabel>
                    </LayoutSlotRow>
                    {unpinnedEntries.map(entry => {
                      const Icon = entry.icon;
                      return (
                        <LayoutSlotRow key={entry.id} layoutId={`topbar-slot-row-${entry.id}`}>
                          <div className="pb-0.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggle(entry.id)}
                              className="w-full min-w-0 justify-start overflow-hidden"
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                              <span className="truncate">{entry.shortLabel}</span>
                            </Button>
                          </div>
                        </LayoutSlotRow>
                      );
                    })}
                  </>
                )}
              </div>
            </MotionLayoutGroup>
          </ScrollArea>
        </PopoverMenuPresence>
      </div>

      <AnimatedToolbarSlots>
        {slots.map(slotId => {
          const entry = TOPBAR_TOOL_MAP[slotId];
          const onSelect = entry.resolveAction(tools);
          if (!onSelect) return null;
          const Icon = entry.icon;
          const isHighlighted = Boolean(entry.isActive?.(status));
          return (
            <AnimatedToolbarSlot key={slotId}>
              <Button
                variant={isHighlighted ? 'positive' : 'ghost'}
                size="icon-sm"
                onClick={onSelect}
                title={entry.label}
                aria-label={entry.shortLabel}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>
            </AnimatedToolbarSlot>
          );
        })}
      </AnimatedToolbarSlots>
    </div>
  );
}
