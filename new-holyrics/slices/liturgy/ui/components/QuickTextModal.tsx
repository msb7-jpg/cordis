/**
 * @module slices/liturgy/ui/components/QuickTextModal
 * @description Modal compacto de entrada rápida de texto livre de emergência (RF-22A).
 *
 * ## Responsabilidades:
 * - Digitar avisos urgentes ou notas pastorais (placas de carro, recados, oração).
 * - Lançar imediatamente na projeção ativa sem alterar o banco de músicas.
 * - Suporte a atalho Ctrl+Enter para envio instantâneo.
 */

import { useSignal } from '@preact/signals-react';
import { MessageSquareText, Send, X } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Textarea } from '@ui/components/ui/textarea';
import { useQuickTextMutation } from '../queries/liturgy-queries';

const ENTER_KEY = 'Enter' as const;
const ESCAPE_KEY = 'Escape' as const;

/**
 * Propriedades do modal de projeção rápida de texto livre.
 */
interface QuickTextModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Diálogo de texto avulso de emergência.
 *
 * @param props - Propriedades do diálogo.
 * @returns Elemento JSX do modal.
 */
export function QuickTextModal({ isOpen, onClose }: QuickTextModalProps) {
  const title = useSignal('Aviso Importante');
  const text = useSignal('');
  const category = useSignal<'ALERT' | 'ANNOUNCEMENT' | 'PASTORAL_NOTE'>('ALERT');

  const { mutate: sendQuickText, isPending } = useQuickTextMutation();

  if (!isOpen) return null;

  const handleSend = () => {
    if (!text.value.trim()) return;

    sendQuickText(
      {
        title: title.value.trim() || 'Aviso Rápido',
        text: text.value.trim(),
        category: category.value,
        broadcastOnly: false,
      },
      {
        onSuccess: () => {
          text.value = '';
          onClose();
        },
      },
    );
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key === ENTER_KEY) {
      event.preventDefault();
      handleSend();
    } else if (event.key === ESCAPE_KEY) {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div
        className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl flex flex-col gap-4 text-zinc-100"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-5 w-5 text-zinc-400" />
            <h3 className="text-sm font-semibold text-white">Projeção Rápida de Texto (Quick Text)</h3>
          </div>
          <button onClick={onClose} className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white transition">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3 text-xs">
          <div>
            <label className="text-[11px] font-medium text-zinc-400 mb-1 block">Título do Slide</label>
            <Input
              value={title.value}
              onChange={event => {
                title.value = event.target.value;
              }}
              placeholder="Ex: Veículo no Estacionamento"
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-zinc-400 mb-1 block">Conteúdo do Recado</label>
            <Textarea
              rows={4}
              value={text.value}
              onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => {
                text.value = event.target.value;
              }}
              placeholder="Digite o aviso que será exibido no telão imediatamente..."
              className="text-xs"
              autoFocus
            />
            <span className="text-[10px] text-zinc-500 mt-1 block">
              Dica: Linhas separadas formam parágrafos no slide. Pressione Ctrl+Enter para projetar.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-400">Tipo:</span>
            <div className="inline-flex rounded-lg bg-zinc-950/80 p-0.5 border border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  category.value = 'ALERT';
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                  category.value === 'ALERT'
                    ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                Urgência
              </button>
              <button
                type="button"
                onClick={() => {
                  category.value = 'ANNOUNCEMENT';
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                  category.value === 'ANNOUNCEMENT'
                    ? 'bg-zinc-800 text-zinc-200 ring-1 ring-zinc-600'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                Aviso Geral
              </button>
              <button
                type="button"
                onClick={() => {
                  category.value = 'PASTORAL_NOTE';
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                  category.value === 'PASTORAL_NOTE'
                    ? 'bg-zinc-800 text-zinc-200 ring-1 ring-zinc-600'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                Pastoral
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-800 pt-3">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={handleSend}
            disabled={!text.value.trim() || isPending}
            className="bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-white gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            Lançar no Telão
          </Button>
        </div>
      </div>
    </div>
  );
}
