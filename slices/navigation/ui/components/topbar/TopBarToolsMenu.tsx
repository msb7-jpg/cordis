/**
 * @module slices/navigation/ui/components/TopBarToolsMenu
 * @description Menu suspenso de ferramentas de apoio, palco, controle remoto e configurações do sistema.
 */

import { ChevronDown, SlidersHorizontal } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { PopoverMenuPresence } from '@ui/components/ui/popover-menu';
import { tourStore } from '@ui/core/tour/tour-store';
import { cn } from '@ui/lib/utils';
import { useTopBarToolsMenu } from '../../hooks/useTopBarMenus';
import type { OperatorTopBarStatus, OperatorTopBarToolActions } from '../../types/topbar-types';
import { TopBarToolsMenuSections } from './TopBarToolsMenuSections';

/**
 * Propriedades do menu gaveta de ferramentas secundárias do operador.
 */
interface TopBarToolsMenuProps {
  status: Pick<OperatorTopBarStatus, 'isBibleActive' | 'availableUpdateVersion'>;
  actions: OperatorTopBarToolActions;
}

const TOOLS_OPERATION_STEP_ID = 'tools-menu' as const;
const TOOLS_SYSTEM_STEP_ID = 'tools-system' as const;

/**
 * Renderiza o botão e o menu gaveta de ferramentas operacionais e configurações.
 */
export function TopBarToolsMenu({ status, actions }: TopBarToolsMenuProps) {
  const { isOpen, menuRef, toggleMenu, closeMenu } = useTopBarToolsMenu();
  const activeStepId = tourStore.isOpen.value ? (tourStore.currentStep.value?.id as string | undefined) : undefined;
  const isOperationTourStep = activeStepId === TOOLS_OPERATION_STEP_ID;
  const isSystemTourStep = activeStepId === TOOLS_SYSTEM_STEP_ID;
  const triggerAndClose = (action: () => void) => {
    closeMenu();
    action();
  };

  return (
    <div
      data-tour="tools-menu"
      className={cn('relative', (isOperationTourStep || isSystemTourStep) && 'z-50')}
      ref={menuRef}
    >
      <Button
        variant="ghost"
        onClick={toggleMenu}
        title="Abrir ferramentas de apoio, palco, controle remoto e configurações"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
        <span>Ferramentas</span>
        <ChevronDown className="h-3 w-3 text-muted-foreground" />
      </Button>
      <PopoverMenuPresence isOpen={isOpen} align="right" width="lg">
        <TopBarToolsMenuSections
          status={status}
          actions={actions}
          isOperationHighlighted={isOperationTourStep}
          isSystemHighlighted={isSystemTourStep}
          onSelectAction={triggerAndClose}
        />
      </PopoverMenuPresence>
    </div>
  );
}
