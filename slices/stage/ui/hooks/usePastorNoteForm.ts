/**
 * @module slices/stage/ui/hooks/usePastorNoteForm
 * @description Hook de sincronização do formulário de recado pastoral com o estado do palco.
 */

import { useEffect, useRef } from 'react';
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
  noteError: string | null;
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
  const noteError = useSignal<string | null>(null);
  const isSending = useSignal(false);
  const inFlightRef = useRef(false);

  useEffect(() => {
    pastorNote.value = activeMessage?.message ?? '';
    if (activeMessage?.level) {
      level.value = activeMessage.level;
    }
  }, [activeMessage, pastorNote, level]);

  const sendMessage = async () => {
    const trimmed = pastorNote.value.trim();
    if (!trimmed) {
      noteError.value = 'Digite um recado para projetar no palco.';
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    isSending.value = true;
    noteError.value = null;
    try {
      await stageService.setPastorMessage(trimmed, level.value);
      toast.success('Recado enviado ao monitor de palco.');
    } catch (error) {
      toast.error('Falha ao atualizar recado do palco', {
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      inFlightRef.current = false;
      isSending.value = false;
    }
  };

  const clearMessage = async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    isSending.value = true;
    try {
      pastorNote.value = '';
      noteError.value = null;
      await stageService.setPastorMessage(null);
      toast.info('Recado do palco ocultado.');
    } catch (error) {
      toast.error('Falha ao ocultar recado', {
        description: error instanceof Error ? error.message : 'Tente novamente.',
      });
    } finally {
      inFlightRef.current = false;
      isSending.value = false;
    }
  };

  return {
    pastorNote: pastorNote.value,
    level: level.value,
    isSending: isSending.value,
    noteError: noteError.value,
    setPastorNote: (value: string) => {
      pastorNote.value = value;
      if (noteError.value && value.trim()) noteError.value = null;
    },
    setLevel: (value: PastorMessage['level']) => {
      level.value = value;
    },
    sendMessage,
    clearMessage,
  };
}
