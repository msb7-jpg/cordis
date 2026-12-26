/**
 * @module slices/liturgy/ui/components/LiturgyNoteModal
 * @description Modal para criar ou editar anotações de culto (`TEXT`) salvas no roteiro litúrgico.
 */

import { useSignal } from '@preact/signals-react';
import { FileText, Save } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Textarea } from '@ui/components/ui/textarea';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { normalizeNoteLines } from '../../contracts/note-slide-helpers';

type LiturgyTextItem = Extract<LiturgyItem, { type: 'TEXT' }>;

/**
 * Propriedades do modal de criação e edição de anotações do roteiro.
 */
interface LiturgyNoteModalProps {
  isOpen: boolean;
  noteToEdit?: LiturgyTextItem | null;
  onClose: () => void;
  onSave: (item: LiturgyTextItem) => void;
}

function LiturgyNoteFormContent({ noteToEdit, onClose, onSave }: Omit<LiturgyNoteModalProps, 'isOpen'>) {
  const title = useSignal(noteToEdit?.title ?? 'Anotação de Culto');
  const content = useSignal(noteToEdit ? noteToEdit.content.join('\n') : '');
  const titleError = useSignal<string | null>(null);
  const contentError = useSignal<string | null>(null);

  const lines = normalizeNoteLines(content.value);

  const handleSubmit = () => {
    const missingTitle = !title.value.trim();
    const missingContent = !lines.some(line => line.length > 0);
    titleError.value = missingTitle ? 'Digite um título para a anotação.' : null;
    contentError.value = missingContent ? 'Digite o conteúdo da anotação.' : null;
    if (missingTitle || missingContent) return;
    onSave({
      id: noteToEdit?.id ?? `item-note-${Date.now()}`,
      type: 'TEXT',
      title: title.value.trim(),
      content: lines,
      category: 'FREE_TEXT',
    });
    onClose();
  };

  return (
    <>
      <ModalHeader
        icon={<FileText className="h-4 w-4" strokeWidth={1.75} />}
        title={noteToEdit ? 'Editar Anotação de Culto' : 'Nova Anotação de Culto'}
        description="Adicione avisos, lembretes ou textos preparados para o roteiro"
        onClose={onClose}
      />

      <ModalBody padding="lg">
        <div className="flex flex-col gap-3 text-xs">
          <Field label="Título da Anotação" error={titleError.value ?? undefined} reserveMessage>
            <Input
              value={title.value}
              invalid={Boolean(titleError.value)}
              onChange={event => {
                title.value = event.target.value;
                if (titleError.value && event.target.value.trim()) titleError.value = null;
              }}
              placeholder="Ex: Avisos da Semana"
              autoFocus
            />
          </Field>

          <Field
            label="Conteúdo"
            error={contentError.value ?? undefined}
            hint="Linha em branco (Enter duplo) separa o texto em múltiplos slides."
          >
            <Textarea
              rows={6}
              value={content.value}
              invalid={Boolean(contentError.value)}
              onChange={event => {
                content.value = event.target.value;
                if (contentError.value && event.target.value.trim()) contentError.value = null;
              }}
              placeholder={'Sábado às 19h teremos ensaio geral.\n\nDomingo café da manhã às 09h.'}
            />
          </Field>
        </div>
      </ModalBody>

      <ModalFooter>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancelar
        </Button>
        <Button size="sm" onClick={handleSubmit}>
          <Save className="h-3.5 w-3.5" />
          <span>{noteToEdit ? 'Salvar Alterações' : 'Salvar no Roteiro'}</span>
        </Button>
      </ModalFooter>
    </>
  );
}

/**
 * Diálogo para criação e edição de anotações de culto persistidas no roteiro litúrgico.
 */
export function LiturgyNoteModal({ isOpen, noteToEdit, onClose, onSave }: LiturgyNoteModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" testId="liturgy-note-modal">
      {isOpen && (
        <LiturgyNoteFormContent
          key={noteToEdit?.id ?? 'new-note'}
          noteToEdit={noteToEdit}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </Modal>
  );
}
