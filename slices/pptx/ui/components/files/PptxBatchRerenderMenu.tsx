/**
 * @module slices/pptx/ui/components/PptxBatchRerenderMenu
 * @description Menu compacto na toolbar de Arquivos para disparar re-renderização em lote (`Pendentes` ou `Tudo`).
 */

import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Layers, RotateCcw } from '@ui/components/ui/icons';
import { PopoverMenuPresence } from '@ui/components/ui/popover-menu';
import { toast } from '@ui/components/ui/sonner';
import { pptxService } from '../../services/pptx-service';

/**
 * Renderiza o botão e menu suspenso para re-renderização em lote de apresentações PPTX/PDF.
 */
export function PptxBatchRerenderMenu() {
  const isOpen = useSignal(false);
  const isBusy = useSignal(false);

  const runBatch = async (mode: 'pending' | 'all') => {
    isOpen.value = false;
    isBusy.value = true;
    try {
      const result = await pptxService.rerenderBatch(mode);
      if (result.total === 0) {
        toast.info('Nenhuma apresentação pendente para re-renderizar.');
      } else {
        const label = mode === 'all' ? 'reprocessamento completo' : 're-renderização dos pendentes';
        toast.success(
          `${result.total} ${result.total === 1 ? 'apresentação adicionada' : 'apresentações adicionadas'} à fila de ${label}.`,
        );
      }
    } catch (error: unknown) {
      toast.error('Falha ao iniciar re-renderização em lote', {
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      isBusy.value = false;
    }
  };

  return (
    <div className="relative shrink-0">
      <Button
        variant="secondary"
        size="icon-sm"
        disabled={isBusy.value}
        onClick={() => {
          isOpen.value = !isOpen.value;
        }}
        title="Re-renderizar apresentações em lote"
        aria-label="Re-renderizar apresentações em lote"
        aria-expanded={isOpen.value}
      >
        <Layers className="h-3.5 w-3.5" />
      </Button>

      <PopoverMenuPresence isOpen={isOpen.value} align="right" width="md" className="top-full mt-1">
        <Button variant="menu" size="menu" onClick={() => void runBatch('pending')}>
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          <span>Re-renderizar Pendentes</span>
        </Button>
        <Button variant="menu" size="menu" onClick={() => void runBatch('all')}>
          <Layers className="h-3.5 w-3.5 shrink-0" />
          <span>Reprocessar Tudo</span>
        </Button>
      </PopoverMenuPresence>
    </div>
  );
}
