/**
 * @module slices/liturgy/ui/__tests__/liturgy-live-matcher.test
 * @description Testes unitários do resolvedor compartilhado de item ao vivo do roteiro litúrgico.
 */

import { describe, expect, it } from 'bun:test';
import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { resolveItemNaturalKey, resolveLiveLiturgyItemId, resolveLiveNaturalKey } from '../utils/liturgy-live-matcher';

const SAMPLE_ITEMS: LiturgyItem[] = [
  { id: 'bible-1', type: 'BIBLE', title: 'Leitura: João 3:1-27', reference: 'João 3:1-27', version: 'ACF' },
  { id: 'bible-2', type: 'BIBLE', title: 'Leitura: João 3:1-27 (Cópia)', reference: 'João 3:1-27', version: 'ACF' },
  { id: 'song-1', type: 'SONG', title: 'Grandioso És Tu', songId: 'song-uuid-1' },
  { id: 'timer-1', type: 'COUNTDOWN', title: 'Contagem Regressiva (5 min)', targetDurationSeconds: 300 },
  { id: 'note-1', type: 'TEXT', title: 'Avisos', content: ['Linha 1'], category: 'ANNOUNCEMENT' },
];

function withLiveState(partial: Partial<ScreenState>): ScreenState {
  return { ...INITIAL_SCREEN_STATE, ...partial };
}

describe('resolveLiveLiturgyItemId', () => {
  it('retorna correspondência exata por activeItemId quando disponível', () => {
    const state = withLiveState({ mode: 'TEXT', activeItemId: 'note-1' });
    expect(resolveLiveLiturgyItemId(state, SAMPLE_ITEMS)).toBe('note-1');
  });

  it('prioriza preferredItemId quando há itens duplicados com a mesma referência bíblica', () => {
    const state = withLiveState({ mode: 'BIBLE', activeItemId: 'bible_João 3:1-27' });
    expect(resolveLiveLiturgyItemId(state, SAMPLE_ITEMS)).toBe('bible-1');
    expect(resolveLiveLiturgyItemId(state, SAMPLE_ITEMS, 'bible-2')).toBe('bible-2');
  });

  it('ignora preferredItemId quando ele não corresponde mais ao estado ao vivo', () => {
    const state = withLiveState({ mode: 'SONG', activeItemId: 'song-uuid-1' });
    expect(resolveLiveLiturgyItemId(state, SAMPLE_ITEMS, 'bible-2')).toBe('song-1');
  });

  it('identifica item COUNTDOWN ativo pelo id stage_countdown e título', () => {
    const state = withLiveState({
      mode: 'COUNTDOWN',
      activeItemId: 'stage_countdown',
      foreground: { ...INITIAL_SCREEN_STATE.foreground, title: 'Contagem Regressiva (5 min)' },
    });
    expect(resolveLiveLiturgyItemId(state, SAMPLE_ITEMS)).toBe('timer-1');
  });

  it('retorna null quando nenhum item do roteiro está ao vivo', () => {
    const state = withLiveState({ mode: 'EMPTY', activeItemId: null });
    expect(resolveLiveLiturgyItemId(state, SAMPLE_ITEMS)).toBeNull();
  });

  it('mantém chaves naturais compatíveis entre itens duplicados e estado ao vivo sem sobrescrever outro modo', () => {
    const bibleState = withLiveState({ mode: 'BIBLE', activeItemId: 'bible_João 3:1-27' });
    const countdownState = withLiveState({
      mode: 'COUNTDOWN',
      activeItemId: 'stage_countdown',
      foreground: { ...INITIAL_SCREEN_STATE.foreground, title: 'Contagem Regressiva (5 min)' },
    });
    const bibleCopy = SAMPLE_ITEMS[1]!;
    const timer = SAMPLE_ITEMS[3]!;
    const preferredByKey: Record<string, string> = {
      [resolveItemNaturalKey(bibleCopy)]: bibleCopy.id,
      [resolveItemNaturalKey(timer)]: timer.id,
    };
    const bibleKey = resolveLiveNaturalKey(bibleState)!;
    const countdownKey = resolveLiveNaturalKey(countdownState)!;
    expect(resolveLiveLiturgyItemId(bibleState, SAMPLE_ITEMS, preferredByKey[bibleKey])).toBe('bible-2');
    expect(resolveLiveLiturgyItemId(countdownState, SAMPLE_ITEMS, preferredByKey[countdownKey])).toBe('timer-1');
  });
});
