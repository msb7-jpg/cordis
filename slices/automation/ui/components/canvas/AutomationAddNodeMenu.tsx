/**
 * @module slices/automation/ui/components/AutomationAddNodeMenu
 * @description Menu suspenso categorizado e pesquisável `+ Adicionar Nó` da barra de ferramentas de automações.
 */

import { ChevronDown, Plus } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { SearchInput } from '@ui/components/ui/input';
import { PopoverMenuPresence } from '@ui/components/ui/popover-menu';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import { useAddNodeMenu } from '../../hooks/useAddNodeMenu';
import { filterNodePaletteGroups } from '../../utils/automation-node-palette';

/**
 * Propriedades do menu suspenso de adição de nós no editor de automações.
 */
interface AutomationAddNodeMenuProps {
  onAddNode: (kind: AutomationNode['kind']) => void;
}

/**
 * Renderiza o botão `+ Adicionar Nó` com dropdown categorizado (`Gatilhos`, `Lógica & Controle`, `Ações`) e busca.
 */
export function AutomationAddNodeMenu({ onAddNode }: AutomationAddNodeMenuProps) {
  const { isOpen, searchQuery, menuRef, toggleMenu, setSearchQuery, selectNode } = useAddNodeMenu(onAddNode);
  const filteredGroups = filterNodePaletteGroups(searchQuery);

  return (
    <div ref={menuRef} className="relative shrink-0">
      <Button
        variant="secondary"
        size="sm"
        onClick={toggleMenu}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        data-testid="add-node-menu-trigger"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Adicionar Nó</span>
        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
      </Button>

      <PopoverMenuPresence
        isOpen={isOpen}
        align="right"
        width="xl"
        testId="add-node-menu-popover"
        className="overflow-hidden"
      >
        <Surface border="bottom" padding="x-sm">
          <SearchInput
            size="sm"
            value={searchQuery}
            autoFocus
            aria-label="Buscar nó de automação"
            placeholder="Buscar nó..."
            onChange={event => setSearchQuery(event.target.value)}
          />
        </Surface>

        <div className="max-h-[min(22rem,calc(90vh-12rem))] overflow-y-auto py-1 pb-2">
          {filteredGroups.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground">Nenhum nó encontrado.</p>
          ) : (
            filteredGroups.map((group, groupIndex) => (
              <div key={group.id}>
                {groupIndex > 0 && <ContextMenuSeparator />}
                <ContextMenuLabel>{group.label}</ContextMenuLabel>
                {group.items.map(item => {
                  const Icon = item.Icon;
                  return (
                    <Button
                      key={item.kind}
                      role="menuitem"
                      variant="menu"
                      size="menu"
                      data-testid={`add-node-option-${item.kind}`}
                      onClick={() => selectNode(item.kind)}
                      className="items-start"
                    >
                      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="font-medium text-foreground">{item.label}</span>
                        <span className="text-caption leading-snug text-muted-foreground">{item.description}</span>
                      </span>
                    </Button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </PopoverMenuPresence>
    </div>
  );
}
