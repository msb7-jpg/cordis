/**
 * @module slices/stage/ui/hooks/usePastorNoteForm
 * @description Hook de sincronização do formulário de recado pastoral com o estado do palco.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { toast } from '@ui/components/ui/sonner';
import type { PastorMessage } from '../../contracts/stage-contracts';
import { stageService } from '../services/stage-service';

/**
 * Estado e ações do formulário de recado exclusivo ao pastor no púlpito.
 */
interface PastorNoteFormState {
  pastorNote: string;
  level: PastorMessage['level'];
  isSending: boolean;
  setPastorNote: (value: string) => void;
  setLevel: (value: PastorMessage['level']) => void;
  sendMessage: () => Promise<void>;
  clearMessage: () => Promise<void>;
}

/**
 * Gerencia estado local e envio de recados exclusivos para o monitor do pastor.
 *
 * @param activeMessage - Mensagem pastoral atualmente ativa no estado do palco.
 * @returns Estado e handlers do formulário de recado pastoral.
 */
export function usePastorNoteForm(activeMessage: PastorMessage | null): PastorNoteFormState {
  const pastorNote = useSignal(activeMessage?.message ?? '');
  const level = useSignal<PastorMessage['level']>(activeMessage?.level ?? 'warning');
  const isSending = useSignal(false);

  useEffect(() => {
    pastorNote.value = activeMessage?.message ?? '';
    if (activeMessage?.level) {
      level.value = activeMessage.level;
    }
  }, [activeMessage, pastorNote, level]);

  const sendMessage = async () => {
    const trimmed = pastorNote.value.trim();
    if (!trimmed) {
      toast.warning('Digite um recado para projetar no palco.');
      return;
    }
    isSending.value = true;
    try {
      await stageService.setPastorMessage(trimmed, level.value);
      toast.success('Recado enviado ao monitor de palco.');
    } catch (error) {
      toast.error('Falha ao atualizar recado do palco', {
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      isSending.value = false;
    }
  };

  const clearMessage = async () => {
    isSending.value = true;
    try {
      pastorNote.value = '';
      await stageService.setPastorMessage(null);
      toast.info('Recado do palco ocultado.');
    } catch (error) {
      toast.error('Falha ao ocultar recado', {
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      isSending.value = false;
    }
  };

  return {
    pastorNote: pastorNote.value,
    level: level.value,
    isSending: isSending.value,
    setPastorNote: (value: string) => {
      pastorNote.value = value;
    },
    setLevel: (value: PastorMessage['level']) => {
      level.value = value;
    },
    sendMessage,
    clearMessage,
  };
}
