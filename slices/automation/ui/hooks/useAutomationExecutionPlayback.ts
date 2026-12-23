/**
 * @module slices/automation/ui/hooks/useAutomationExecutionPlayback
 * @description Sequenciador visual passo a passo (estilo n8n / Power Automate) com delay intencional de 500ms por nó.
 */

import { useCallback, useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ExecutionTraceStep } from '../../contracts/automation-contracts';

const STEP_DELAY_MS = 500;
const AUTO_CLEAR_AFTER_MS = 6000;

/**
 * Estado visual de execução injetado em cada nó do canvas ReactFlow durante a simulação.
 */
export interface NodeExecutionState {
  status: 'running' | 'success' | 'error' | 'skipped';
  summary?: string;
  durationMs?: number;
}

/**
 * Controla a reprodução sequencial animada dos passos retornados por `POST /api/automation/test-trigger`.
 *
 * @returns Estado visual por nó/aresta e controles de iniciar, parar e limpar a simulação.
 */
export function useAutomationExecutionPlayback() {
  const isPlaying = useSignal(false);
  const hasPlaybackState = useSignal(false);
  const nodeStatuses = useSignal<Record<string, NodeExecutionState>>({});
  const activeEdgeIds = useSignal<string[]>([]);
  const completedEdges = useSignal<Record<string, 'success' | 'error'>>({});
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) clearTimeout(timer);
    timersRef.current = [];
  }, []);

  const clearPlayback = useCallback(() => {
    clearTimers();
    isPlaying.value = false;
    hasPlaybackState.value = false;
    nodeStatuses.value = {};
    activeEdgeIds.value = [];
    completedEdges.value = {};
  }, [clearTimers, isPlaying, hasPlaybackState, nodeStatuses, activeEdgeIds, completedEdges]);

  const stopPlayback = useCallback(() => {
    clearTimers();
    isPlaying.value = false;
  }, [clearTimers, isPlaying]);

  useEffect(() => clearTimers, [clearTimers]);

  const startPlayback = useCallback(
    (steps: ExecutionTraceStep[]) => {
      clearPlayback();
      if (steps.length === 0) return;

      isPlaying.value = true;
      hasPlaybackState.value = true;

      steps.forEach((step, index) => {
        const startAt = index * STEP_DELAY_MS;
        const finishAt = startAt + Math.round(STEP_DELAY_MS * 0.72);

        timersRef.current.push(
          setTimeout(() => {
            activeEdgeIds.value = step.viaEdgeId ? [step.viaEdgeId] : [];
            nodeStatuses.value = {
              ...nodeStatuses.value,
              [step.nodeId]: { status: 'running', summary: 'Executando...' },
            };
          }, startAt),
        );

        timersRef.current.push(
          setTimeout(() => {
            activeEdgeIds.value = [];
            if (step.viaEdgeId) {
              completedEdges.value = {
                ...completedEdges.value,
                [step.viaEdgeId]: step.status === 'error' ? 'error' : 'success',
              };
            }
            nodeStatuses.value = {
              ...nodeStatuses.value,
              [step.nodeId]: { status: step.status, summary: step.summary, durationMs: step.durationMs },
            };
          }, finishAt),
        );
      });

      const totalMs = steps.length * STEP_DELAY_MS;
      timersRef.current.push(
        setTimeout(() => {
          isPlaying.value = false;
        }, totalMs),
      );
      timersRef.current.push(
        setTimeout(() => {
          clearPlayback();
        }, totalMs + AUTO_CLEAR_AFTER_MS),
      );
    },
    [clearPlayback, isPlaying, hasPlaybackState, activeEdgeIds, completedEdges, nodeStatuses],
  );

  return {
    isPlaying: isPlaying.value,
    hasPlaybackState: hasPlaybackState.value,
    nodeStatuses: nodeStatuses.value,
    activeEdgeIds: activeEdgeIds.value,
    completedEdges: completedEdges.value,
    startPlayback,
    stopPlayback,
    clearPlayback,
  };
}
