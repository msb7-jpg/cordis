/**
 * @module slices/liturgy/ui/components/QuickTextModal
 * @description Modal compacto de entrada rápida de texto livre de emergência (RF-22A).
 */

import { useSignal } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import { MessageSquareText, Tv } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Checkbox } from '@ui/components/ui/checkbox';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Textarea } from '@ui/components/ui/textarea';
import { useQuickTextMutation } from '../queries/liturgy-queries';
import { liturgyKeys } from '../queries/liturgy-query-keys';

const ENTER_KEY = 'Enter' as const;

/**
 * Propriedades do modal de projeção rápida de texto livre.
 */
interface QuickTextModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Diálogo de texto avulso de emergência com opção de salvar também no Roteiro.
 */
export function QuickTextModal({ isOpen, onClose }: QuickTextModalProps) {
  const queryClient = useQueryClient();
  const title = useSignal('Aviso Importante');
  const text = useSignal('');
  const textError = useSignal<string | null>(null);
  const category = useSignal<'ALERT' | 'ANNOUNCEMENT' | 'PASTORAL_NOTE'>('ALERT');
  const addToLiturgy = useSignal(false);

  const { mutate: sendQuickText, isPending } = useQuickTextMutation();

  const handleSend = () => {
    if (isPending) return;
    if (!text.value.trim()) {
      textError.value = 'Digite o conteúdo do aviso para projetar.';
      return;
    }
    textError.value = null;

    sendQuickText(
      {
        title: title.value.trim() || 'Aviso Rápido',
        text: text.value.trim(),
        category: category.value,
        broadcastOnly: false,
        addToLiturgy: addToLiturgy.value,
      },
      {
        onSuccess: () => {
          if (addToLiturgy.value) {
            void queryClient.invalidateQueries({ queryKey: liturgyKeys.current() });
          }
          text.value = '';
          addToLiturgy.value = false;
          onClose();
        },
      },
    );
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key === ENTER_KEY) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" testId="quick-text-modal">
      <ModalHeader
        icon={<MessageSquareText className="h-4 w-4" strokeWidth={1.75} />}
        title="Aviso Rápido no Telão"
        description="Projete um aviso imediato sem sair da música ou leitura atual"
        onClose={onClose}
      />

      <ModalBody padding="lg">
        <div className="flex flex-col gap-3 text-xs" onKeyDown={handleKeyDown}>
          <Field label="Título do Slide">
            <Input
              value={title.value}
              onChange={event => {
                title.value = event.target.value;
              }}
              placeholder="Ex: Veículo no Estacionamento"
            />
          </Field>

          <Field
            label="Conteúdo do Recado"
            error={textError.value ?? undefined}
            hint="Dica: Linha em branco separa em múltiplos slides. Pressione Ctrl+Enter para projetar."
          >
            <Textarea
              rows={4}
              value={text.value}
              invalid={Boolean(textError.value)}
              onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => {
                text.value = event.target.value;
                if (textError.value && event.target.value.trim()) textError.value = null;
              }}
              placeholder="Digite o aviso que será exibido no telão imediatamente..."
              autoFocus
            />
          </Field>

          <div className="flex items-center gap-2">
            <span className="text-caption text-muted-foreground">Tipo:</span>
            <SegmentedControl tone="recessed">
              <SegmentedControlItem
                active={category.value === 'ALERT'}
                onClick={() => {
                  category.value = 'ALERT';
                }}
              >
                Urgência
              </SegmentedControlItem>
              <SegmentedControlItem
                active={category.value === 'ANNOUNCEMENT'}
                onClick={() => {
                  category.value = 'ANNOUNCEMENT';
                }}
              >
                Aviso Geral
              </SegmentedControlItem>
              <SegmentedControlItem
                active={category.value === 'PASTORAL_NOTE'}
                onClick={() => {
                  category.value = 'PASTORAL_NOTE';
                }}
              >
                Pastoral
              </SegmentedControlItem>
            </SegmentedControl>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="quick-text-add-liturgy"
              size="sm"
              checked={addToLiturgy.value}
              onChange={event => {
                addToLiturgy.value = event.target.checked;
              }}
            />
            <Label htmlFor="quick-text-add-liturgy" size="caption" tone="default">
              Adicionar também ao Roteiro
            </Label>
          </div>
        </div>
      </ModalBody>

      <ModalFooter>
        <Button variant="ghost" size="sm" onClick={onClose} disabled={isPending}>
          Cancelar
        </Button>
        <Button size="sm" onClick={handleSend} disabled={isPending}>
          <Tv className="h-3.5 w-3.5" />
          {isPending ? 'Enviando...' : 'Lançar no Telão'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
