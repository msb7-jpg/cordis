/**
 * @module slices/keymap/ui/components/KeymapModal
 * @description Modal para consulta e gerenciamento dos atalhos de teclado (keybindings.json) no padrão Slate Pro Studio.
 */

import { useSignal } from '@preact/signals-react';
import { Keyboard, RotateCcw, Check } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { SearchInput } from '@ui/components/ui/input';
import { Kbd } from '@ui/components/ui/kbd';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@ui/components/ui/table';
import { formatKeyComboDisplay } from '../../contracts/keymap-contracts';
import { useKeymapModal } from '../hooks/useKeymapModal';

/**
 * Propriedades do modal de atalhos de teclado.
 */
interface KeymapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Diálogo modal para consulta e restauração dos atalhos de teclado.
 */
export function KeymapModal({ isOpen, onClose }: KeymapModalProps) {
  const confirmReset = useSignal(false);
  const { searchQuery, setSearchQuery, resetFeedback, isApple, filteredBindings, handleReset } = useKeymapModal(
    isOpen,
    onClose,
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" height="fixed-lg" testId="keymap-modal">
      <ModalHeader
        icon={<Keyboard className="h-4 w-4" strokeWidth={1.75} />}
        title="Atalhos de Teclado"
        description="Teclas rápidas para operação sem mouse e suporte a Stream Deck"
        onClose={onClose}
      />

      <Surface
        tone="canvas"
        border="bottom"
        padding="bar-lg"
        gap="md"
        className="flex items-center justify-between shrink-0"
      >
        <SearchInput
          variant="default"
          size="sm"
          containerClassName="w-80"
          placeholder="Filtrar por tecla ou descrição..."
          value={searchQuery}
          onChange={event => setSearchQuery(event.target.value)}
        />

        <Button
          variant={confirmReset.value ? 'destructive' : 'secondary'}
          size="sm"
          onClick={() => {
            if (!confirmReset.value && !resetFeedback) {
              confirmReset.value = true;
              return;
            }
            confirmReset.value = false;
            void handleReset();
          }}
        >
          {resetFeedback ? (
            <>
              <Check className="h-3.5 w-3.5 text-live-foreground" />
              <span className="text-live-foreground">Restaurado!</span>
            </>
          ) : (
            <>
              <RotateCcw className="h-3.5 w-3.5 text-warning-foreground" />
              <span>{confirmReset.value ? 'Confirmar Restauração?' : 'Restaurar Padrões'}</span>
            </>
          )}
        </Button>
      </Surface>

      <ModalBody padding="lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descrição</TableHead>
              <TableHead>Escopo</TableHead>
              <TableHead className="text-right">Atalho</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredBindings.map(item => (
              <TableRow key={item.id}>
                <TableCell tone="soft">{item.description}</TableCell>
                <TableCell>
                  <Badge variant="secondary" size="xs">
                    {item.scope}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Kbd variant="elevated" size="sm">
                    {formatKeyComboDisplay(item.combo, isApple)}
                  </Kbd>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ModalBody>
    </Modal>
  );
}
