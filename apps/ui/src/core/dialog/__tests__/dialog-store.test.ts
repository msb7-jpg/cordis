import { describe, expect, it } from 'bun:test';
import { confirmDialog, dialogStore, promptDialog } from '../dialog-store';

describe('dialogStore', () => {
  it('resolves promptDialog on submitPrompt and returns null on dismiss', async () => {
    const submittedPromise = promptDialog({
      title: 'Novo Fluxo',
      label: 'Nome',
      defaultValue: 'Culto',
    });

    expect(dialogStore.isOpen()).toBe(true);
    expect(dialogStore.getSnapshot()?.kind).toBe('prompt');
    dialogStore.submitPrompt('Domingo à Noite');
    expect(await submittedPromise).toBe('Domingo à Noite');
    expect(dialogStore.isOpen()).toBe(false);

    const dismissedPromise = promptDialog({ title: 'Renomear', label: 'Nome' });
    dialogStore.dismissCurrent();
    expect(await dismissedPromise).toBeNull();
  });

  it('resolves confirmDialog on acceptConfirm and returns false on dismiss', async () => {
    const acceptedPromise = confirmDialog({
      title: 'Excluir Pasta',
      description: 'Confirmar exclusão?',
      destructive: true,
    });
    expect(dialogStore.getSnapshot()?.kind).toBe('confirm');
    dialogStore.acceptConfirm();
    expect(await acceptedPromise).toBe(true);

    const rejectedPromise = confirmDialog({ title: 'Excluir', description: 'Confirmar?' });
    dialogStore.dismissCurrent();
    expect(await rejectedPromise).toBe(false);
  });

  it('cancels previous pending dialog when opening a new one', async () => {
    const first = promptDialog({ title: 'Primeiro', label: 'A' });
    const second = confirmDialog({ title: 'Segundo', description: 'B' });

    expect(await first).toBeNull();
    dialogStore.acceptConfirm();
    expect(await second).toBe(true);
  });
});
