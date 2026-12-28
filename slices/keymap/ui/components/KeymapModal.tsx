/**
 * @module slices/keymap/ui/components/KeymapModal
 * @description Modal minimalista estilo Spotlight para consulta dos atalhos de teclado agrupados por contexto.
 */

import { Braces, Keyboard } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { SearchInput } from '@ui/components/ui/input';
import { Kbd } from '@ui/components/ui/kbd';
import { Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { formatKeyComboDisplay, type Keybinding } from '../../contracts/keymap-contracts';
import { useKeymapModal } from '../hooks/useKeymapModal';

/**
 * Propriedades do modal de atalhos de teclado.
 */
interface KeymapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEditKeybindings?: () => void;
}

const SCOPE_LABELS: Record<Keybinding['scope'], string> = {
  global: 'Global',
  operator: 'Console do Operador',
  projector: 'Projetor',
};

const SCOPE_ORDER: readonly Keybinding['scope'][] = ['global', 'operator', 'projector'];

/**
 * Diálogo modal minimalista para consulta dos atalhos de teclado agrupados por escopo.
 */
export function KeymapModal({ isOpen, onClose, onEditKeybindings }: KeymapModalProps) {
  const { searchQuery, setSearchQuery, isApple, filteredBindings } = useKeymapModal(isOpen, onClose);

  const groupedSections = SCOPE_ORDER.map(scope => ({
    scope,
    title: SCOPE_LABELS[scope],
    items: filteredBindings.filter(item => item.scope === scope),
  })).filter(section => section.items.length > 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" height="fixed-lg" testId="keymap-modal">
      <ModalHeader icon={<Keyboard className="h-4 w-4" />} title="Atalhos de Teclado" onClose={onClose} />

      <div className="shrink-0 px-5 py-3">
        <SearchInput
          variant="default"
          size="default"
          containerClassName="w-full"
          placeholder="Filtrar por tecla ou ação..."
          value={searchQuery}
          onChange={event => setSearchQuery(event.target.value)}
        />
      </div>

      <ModalBody padding="none" scrollable={false} className="flex flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <div className="flex flex-col gap-5 px-5 pt-1 pb-5">
            {groupedSections.length === 0 ? (
              <EmptyState size="sm" title="Nenhum atalho encontrado." />
            ) : (
              groupedSections.map(section => (
                <section key={section.scope} className="flex flex-col gap-1">
                  <div className="pb-1">
                    <Label size="2xs" tone="muted" uppercase>
                      {section.title}
                    </Label>
                  </div>
                  {section.items.map(item => (
                    <div key={item.id} className="flex items-center justify-between gap-4 py-1.5 text-xs">
                      <span className="min-w-0 truncate text-foreground-soft">{item.description}</span>
                      <Kbd variant="elevated" size="sm" className="shrink-0">
                        {formatKeyComboDisplay(item.combo, isApple)}
                      </Kbd>
                    </div>
                  ))}
                </section>
              ))
            )}
          </div>
        </ScrollArea>
      </ModalBody>

      {onEditKeybindings && (
        <ModalFooter className="justify-start">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onClose();
              onEditKeybindings();
            }}
          >
            <Braces className="h-3.5 w-3.5" />
            <span>Editar atalhos (JSON)</span>
          </Button>
        </ModalFooter>
      )}
    </Modal>
  );
}
