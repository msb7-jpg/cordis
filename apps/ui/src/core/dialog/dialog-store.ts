/**
 * @module ui/core/dialog/dialog-store
 * @description Store singleton baseada em Promise para substituir diálogos nativos (`window.prompt` e `window.confirm`).
 */

/** Opções para exibir um diálogo de entrada de texto. */
interface PromptDialogOptions {
  title: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

/** Ícone exibido no cabeçalho do diálogo de confirmação global. */
export type ConfirmDialogIcon = 'alert' | 'refresh';

/** Opções para exibir um diálogo de confirmação. */
interface ConfirmDialogOptions {
  title: string;
  description: string;
  icon?: ConfirmDialogIcon;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

/** Solicitação ativa de diálogo de texto com resolvedor de Promise. */
export interface ActivePromptRequest extends PromptDialogOptions {
  kind: 'prompt';
  resolve: (value: string | null) => void;
}

/** Solicitação ativa de confirmação com resolvedor de Promise. */
export interface ActiveConfirmRequest extends ConfirmDialogOptions {
  kind: 'confirm';
  resolve: (confirmed: boolean) => void;
}

/** União discriminada da solicitação ativa na fila de diálogos globais. */
type ActiveDialogRequest = ActivePromptRequest | ActiveConfirmRequest;

type DialogListener = () => void;

class DialogStore {
  private current: ActiveDialogRequest | null = null;
  private listeners = new Set<DialogListener>();

  /**
   * Retorna a solicitação de diálogo atualmente visível.
   *
   * @returns Solicitação ativa ou `null`.
   */
  public getSnapshot = (): ActiveDialogRequest | null => this.current;

  /**
   * Indica se existe um diálogo global aberto no momento.
   *
   * @returns Verdadeiro quando há prompt ou confirmação visível.
   */
  public isOpen = (): boolean => this.current !== null;

  /**
   * Inscreve um listener reativo para uso via `useSyncExternalStore`.
   *
   * @param listener - Callback disparado em mudanças de estado.
   * @returns Função para cancelar a inscrição.
   */
  public subscribe = (listener: DialogListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /**
   * Abre um diálogo de texto, cancelando qualquer solicitação anterior pendente.
   *
   * @param options - Textos e valor inicial do prompt.
   * @returns Texto confirmado ou `null` se cancelado.
   */
  public openPrompt(options: PromptDialogOptions): Promise<string | null> {
    this.dismissCurrent();
    return new Promise<string | null>(resolve => {
      this.current = { kind: 'prompt', ...options, resolve };
      this.notify();
    });
  }

  /**
   * Abre um diálogo de confirmação, cancelando qualquer solicitação anterior pendente.
   *
   * @param options - Título, descrição e estilo da confirmação.
   * @returns `true` quando confirmado ou `false` quando cancelado.
   */
  public openConfirm(options: ConfirmDialogOptions): Promise<boolean> {
    this.dismissCurrent();
    return new Promise<boolean>(resolve => {
      this.current = { kind: 'confirm', ...options, resolve };
      this.notify();
    });
  }

  /**
   * Resolve um prompt ativo com o texto digitado e fecha o diálogo.
   *
   * @param value - Texto enviado pelo operador.
   */
  public submitPrompt(value: string): void {
    const active = this.current;
    if (!active || active.kind !== 'prompt') return;
    this.current = null;
    this.notify();
    active.resolve(value);
  }

  /**
   * Resolve uma confirmação ativa como aceita e fecha o diálogo.
   */
  public acceptConfirm(): void {
    const active = this.current;
    if (!active || active.kind !== 'confirm') return;
    this.current = null;
    this.notify();
    active.resolve(true);
  }

  /**
   * Cancela a solicitação ativa (prompt retorna `null`, confirmação retorna `false`).
   */
  public dismissCurrent(): void {
    const active = this.current;
    if (!active) return;
    this.current = null;
    this.notify();
    if (active.kind === 'prompt') active.resolve(null);
    else active.resolve(false);
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}

export const dialogStore = new DialogStore();

/**
 * Solicita uma entrada de texto ao operador por meio do modal do Design System.
 *
 * @param options - Configuração de título, rótulo e valor inicial.
 * @returns Valor digitado ou `null` quando cancelado.
 */
export function promptDialog(options: PromptDialogOptions): Promise<string | null> {
  return dialogStore.openPrompt(options);
}

/**
 * Solicita confirmação ao operador por meio do modal do Design System.
 *
 * @param options - Configuração de título, descrição e ação destrutiva.
 * @returns `true` se confirmado ou `false` se cancelado.
 */
export function confirmDialog(options: ConfirmDialogOptions): Promise<boolean> {
  return dialogStore.openConfirm(options);
}
