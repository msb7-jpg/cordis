/**
 * @module slices/navigation/ui/components/TopBarToolSlots
 * @description Slots editáveis de atalhos rápidos na barra superior persistidos no `settings.json` global.
 */

import { ArrowDown, ArrowUp, Check, Plus } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { PopoverMenuPresence } from '@ui/components/ui/popover-menu';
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

function moveSlot(current: TopBarToolId[], toolId: TopBarToolId, delta: -1 | 1): TopBarToolId[] {
  const index = current.indexOf(toolId);
  const nextIndex = index + delta;
  if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
  const copy = [...current];
  const [moved] = copy.splice(index, 1);
  if (!moved) return current;
  copy.splice(nextIndex, 0, moved);
  return copy;
}

/**
 * Renderiza os slots rápidos fixados na barra superior e o popover para personalizá-los em `settings.json`.
 */
export function TopBarToolSlots({ status, tools }: TopBarToolSlotsProps) {
  const { data: settings } = useSettingsQuery();
  const updateSettings = useUpdateSettingsMutation();
  const { isOpen, menuRef, toggleMenu } = useTopBarToolsMenu();
  const activeSlots = settings.topbar.slots;

  const persistSlots = (nextSlots: TopBarToolId[]) => {
    updateSettings.mutate(
      { topbar: { slots: nextSlots } },
      {
        onError: error => {
          toast.error('Falha ao salvar settings.json', {
            description: error instanceof Error ? error.message : 'Tente novamente.',
          });
        },
      },
    );
  };

  const handleToggle = (toolId: TopBarToolId) => {
    const nextSlots = toggleSlot(activeSlots, toolId);
    if (!nextSlots) {
      toast.info(`Limite de ${MAX_TOPBAR_SLOTS} slots atingido`, {
        description: 'Remova um atalho antes de adicionar outro.',
      });
      return;
    }
    persistSlots(nextSlots);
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
          title="Personalizar atalhos da barra superior (settings.json)"
          aria-label="Personalizar atalhos da barra superior"
          data-testid="topbar-slots-customize-btn"
        >
          <Plus className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
        </Button>

        <PopoverMenuPresence isOpen={isOpen} align="left" width="lg">
          <ContextMenuLabel>
            Atalhos fixos ({activeSlots.length}/{MAX_TOPBAR_SLOTS})
          </ContextMenuLabel>
          <ContextMenuSeparator />
          <div className="flex max-h-96 flex-col gap-0.5 overflow-y-auto px-1.5 py-1">
            {TOPBAR_TOOL_CATALOG.map(entry => {
              const Icon = entry.icon;
              const slotIndex = activeSlots.indexOf(entry.id);
              const isPinned = slotIndex >= 0;
              return (
                <div
                  key={entry.id}
                  className={isPinned ? 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1' : 'flex items-center'}
                >
                  <Button
                    variant={isPinned ? 'subtle' : 'ghost'}
                    size="sm"
                    onClick={() => handleToggle(entry.id)}
                    className="w-full min-w-0 justify-start overflow-hidden"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                    <span className="truncate">{entry.shortLabel}</span>
                    {isPinned && <Check className="ml-auto h-3 w-3 shrink-0 text-live-foreground" />}
                  </Button>
                  {isPinned && (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={slotIndex === 0}
                        aria-label={`Mover ${entry.shortLabel} para esquerda`}
                        onClick={() => persistSlots(moveSlot(activeSlots, entry.id, -1))}
                      >
                        <ArrowUp className="h-3 w-3 -rotate-90" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={slotIndex === activeSlots.length - 1}
                        aria-label={`Mover ${entry.shortLabel} para direita`}
                        onClick={() => persistSlots(moveSlot(activeSlots, entry.id, 1))}
                      >
                        <ArrowDown className="h-3 w-3 -rotate-90" />
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </PopoverMenuPresence>
      </div>
    </div>
  );
}
