/**
 * @module slices/automation/ui/components/LumikitPageStepper
 * @description Stepper de página no estilo Studio (`<  1  >`) + botão de recarga para o seletor de cenas do Lumikit SHOW.
 */

import { ChevronLeft, ChevronRight, RefreshCw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Field } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import { getLumikitPageName } from '../../../contracts/lumikit-contracts';

/** Propriedades do stepper de páginas do Lumikit SHOW. */
interface LumikitPageStepperProps {
  page: number;
  isLoading: boolean;
  onChangePage: (nextPage: number) => void;
  onReload: () => void;
}

/**
 * Controle de navegação de páginas sem spinners nativos do navegador.
 */
export function LumikitPageStepper({ page, isLoading, onChangePage, onReload }: LumikitPageStepperProps) {
  return (
    <div className="flex items-end gap-1.5">
      <div className="min-w-0 flex-1">
        <Field label="Página">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={page <= 0}
              aria-label="Página anterior"
              onClick={() => onChangePage(Math.max(0, page - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Surface
              tone="canvas"
              border="all"
              radius="md"
              textSize="xs"
              mono
              weight="medium"
              className="flex h-7 min-w-0 flex-1 items-center justify-center"
            >
              {getLumikitPageName(page)}
            </Surface>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={page >= 99}
              aria-label="Próxima página"
              onClick={() => onChangePage(Math.min(99, page + 1))}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Field>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        disabled={isLoading}
        onClick={onReload}
        aria-label="Recarregar cenas e ícones do Lumikit"
        title="Recarregar cenas e ícones do Lumikit"
      >
        <RefreshCw className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
