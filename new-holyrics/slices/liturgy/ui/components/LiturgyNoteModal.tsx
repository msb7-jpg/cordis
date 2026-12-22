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
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Textarea } from '@ui/components/ui/textarea';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { normalizeNoteLines, type TextNoteCategory } from '../../contracts/note-slide-helpers';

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

const NOTE_CATEGORIES: readonly { id: TextNoteCategory; label: string }[] = [
  { id: 'PASTORAL_NOTE', label: 'Nota Pastoral' },
  { id: 'ANNOUNCEMENT', label: 'Aviso Geral' },
  { id: 'FREE_TEXT', label: 'Texto Livre' },
];

function LiturgyNoteFormContent({ noteToEdit, onClose, onSave }: Omit<LiturgyNoteModalProps, 'isOpen'>) {
  const title = useSignal(noteToEdit?.title ?? 'Anotação de Culto');
  const content = useSignal(noteToEdit ? noteToEdit.content.join('\n') : '');
  const category = useSignal<TextNoteCategory>(noteToEdit?.category ?? 'PASTORAL_NOTE');

  const lines = normalizeNoteLines(content.value);
  const canSave = title.value.trim().length > 0 && lines.some(line => line.length > 0);

  const handleSubmit = () => {
    if (!canSave) return;
    onSave({
      id: noteToEdit?.id ?? `item-note-${Date.now()}`,
      type: 'TEXT',
      title: title.value.trim(),
      content: lines,
      category: category.value,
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
          <Field label="Título da Anotação">
            <Input
              value={title.value}
              onChange={event => {
                title.value = event.target.value;
              }}
              placeholder="Ex: Avisos da Semana"
              autoFocus
            />
          </Field>

          <Field label="Conteúdo" hint="Linha em branco (Enter duplo) separa o texto em múltiplos slides.">
            <Textarea
              rows={6}
              value={content.value}
              onChange={event => {
                content.value = event.target.value;
              }}
              placeholder={'Sábado às 19h teremos ensaio geral.\n\nDomingo café da manhã às 09h.'}
            />
          </Field>

          <div className="flex items-center gap-2">
            <span className="text-caption text-muted-foreground">Categoria:</span>
            <SegmentedControl tone="recessed">
              {NOTE_CATEGORIES.map(option => (
                <SegmentedControlItem
                  key={option.id}
                  active={category.value === option.id}
                  onClick={() => {
                    category.value = option.id;
                  }}
                >
                  {option.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
        </div>
      </ModalBody>

      <ModalFooter>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancelar
        </Button>
        <Button size="sm" disabled={!canSave} onClick={handleSubmit}>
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
