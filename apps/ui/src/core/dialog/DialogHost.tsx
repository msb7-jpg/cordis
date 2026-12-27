/**
 * @module ui/core/dialog/DialogHost
 * @description Host global de modais de entrada de texto e confirmação do Design System Slate Pro Studio.
 */

import { useSyncExternalStore } from 'react';
import { useSignal } from '@preact/signals-react';
import { AlertTriangle, MessageSquareText, RefreshCw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { dialogStore, type ActiveConfirmRequest, type ActivePromptRequest } from './dialog-store';

function PromptDialogBody({ request }: { request: ActivePromptRequest }) {
  const draftValue = useSignal(request.defaultValue ?? '');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    dialogStore.submitPrompt(draftValue.value);
  };

  return (
    <form onSubmit={handleSubmit}>
      <ModalHeader
        icon={<MessageSquareText className="h-4 w-4" strokeWidth={1.75} />}
        title={request.title}
        onClose={() => dialogStore.dismissCurrent()}
      />
      <ModalBody padding="md">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="global-prompt-input">{request.label}</Label>
          <Input
            id="global-prompt-input"
            autoFocus
            value={draftValue.value}
            placeholder={request.placeholder}
            onChange={event => {
              draftValue.value = event.target.value;
            }}
            data-testid="dialog-prompt-input"
          />
        </div>
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="ghost" size="sm" onClick={() => dialogStore.dismissCurrent()}>
          {request.cancelLabel ?? 'Cancelar'}
        </Button>
        <Button
          type="submit"
          variant="default"
          size="sm"
          disabled={!draftValue.value.trim()}
          data-testid="dialog-prompt-confirm"
        >
          {request.confirmLabel ?? 'Confirmar'}
        </Button>
      </ModalFooter>
    </form>
  );
}

function ConfirmDialogBody({ request }: { request: ActiveConfirmRequest }) {
  const headerIcon =
    request.icon === 'refresh' ? (
      <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
    ) : (
      <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
    );

  return (
    <>
      <ModalHeader icon={headerIcon} title={request.title} onClose={() => dialogStore.dismissCurrent()} />
      <ModalBody padding="md">
        <p className="text-xs leading-relaxed text-foreground-soft">{request.description}</p>
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="ghost" size="sm" onClick={() => dialogStore.dismissCurrent()}>
          {request.cancelLabel ?? 'Cancelar'}
        </Button>
        <Button
          type="button"
          variant={request.destructive ? 'destructive' : 'default'}
          size="sm"
          autoFocus
          onClick={() => dialogStore.acceptConfirm()}
          data-testid="dialog-confirm-accept"
        >
          {request.confirmLabel ?? (request.destructive ? 'Excluir' : 'Confirmar')}
        </Button>
      </ModalFooter>
    </>
  );
}

/**
 * Renderiza o diálogo modal global ativo para prompts e confirmações disparados via `dialogStore`.
 *
 * @returns Modal global ou `null` quando não há solicitações pendentes.
 */
export function DialogHost() {
  const activeRequest = useSyncExternalStore(dialogStore.subscribe, dialogStore.getSnapshot);

  return (
    <Modal
      isOpen={activeRequest !== null}
      onClose={() => dialogStore.dismissCurrent()}
      size="sm"
      testId="global-dialog-modal"
    >
      {activeRequest?.kind === 'prompt' ? (
        <PromptDialogBody key={`${activeRequest.title}-${activeRequest.defaultValue ?? ''}`} request={activeRequest} />
      ) : activeRequest?.kind === 'confirm' ? (
        <ConfirmDialogBody request={activeRequest} />
      ) : null}
    </Modal>
  );
}
