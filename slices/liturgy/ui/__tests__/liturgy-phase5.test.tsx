/**
 * @module slices/liturgy/ui/__tests__/liturgy-phase5.test
 * @description Testes unitários da Fase 5: detecção de duplicatas, parsing de `dualVersion` e menu de contexto.
 */

import { describe, expect, it, mock } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { LiturgyContextMenu } from '../components/schedule/LiturgyContextMenu';
import type { LiturgyMenuActions } from '../types/liturgy-context-menu-types';
import { parseDroppedCordisItem } from '../utils/liturgy-drop-parser';
import { findDuplicateLiturgyItem } from '../utils/liturgy-duplicate-guard';

const NOOP = () => undefined;

const SAMPLE_ACTIONS: LiturgyMenuActions = {
  onClose: NOOP,
  onProjectItem: NOOP,
  onEditNote: NOOP,
  onDuplicateItem: NOOP,
  onMoveItemUp: NOOP,
  onMoveItemDown: NOOP,
  onDeleteItem: NOOP,
  onAddSelectedSong: NOOP,
  onAddSelectedBible: NOOP,
  onOpenBibleExplorer: NOOP,
  onOpenQuickText: NOOP,
  onAddCountdown: NOOP,
  onAddNote: NOOP,
  onAddMediaTab: NOOP,
  onAddFileTab: NOOP,
};

const SONG_ITEM: LiturgyItem = { id: 's1', type: 'SONG', title: 'Diante da Cruz', songId: 'song-10' };
const BIBLE_ACF: LiturgyItem = {
  id: 'b1',
  type: 'BIBLE',
  title: 'Leitura: João 3:16',
  reference: 'João 3:16',
  version: 'ACF',
};
const BIBLE_DUAL: LiturgyItem = {
  id: 'b2',
  type: 'BIBLE',
  title: 'Leitura: João 3:16',
  reference: 'João 3:16',
  version: 'ACF',
  dualVersion: 'NVI',
};
const MEDIA_ITEM: LiturgyItem = {
  id: 'm1',
  type: 'MEDIA',
  title: 'Loop',
  mediaSrc: '/api/media/stream/m1',
  mediaType: 'VIDEO',
};
const PPTX_ITEM: LiturgyItem = { id: 'p1', type: 'PPTX', title: 'Avisos', fileSrc: '/api/pptx/p1' };
const TEXT_ITEM: LiturgyItem = { id: 't1', type: 'TEXT', title: 'Nota', category: 'PASTORAL_NOTE', content: ['Olá'] };
const COUNTDOWN_ITEM: LiturgyItem = { id: 'c1', type: 'COUNTDOWN', title: '5 min', targetDurationSeconds: 300 };

describe('findDuplicateLiturgyItem', () => {
  const existing: LiturgyItem[] = [SONG_ITEM, BIBLE_ACF, BIBLE_DUAL, MEDIA_ITEM, PPTX_ITEM, TEXT_ITEM, COUNTDOWN_ITEM];

  it('detecta duplicatas por chave natural de SONG, BIBLE, MEDIA e PPTX', () => {
    expect(findDuplicateLiturgyItem(existing, { ...SONG_ITEM, id: 'other' })?.id).toBe('s1');
    expect(findDuplicateLiturgyItem(existing, { ...BIBLE_ACF, id: 'other', reference: ' joão 3:16 ' })?.id).toBe('b1');
    expect(findDuplicateLiturgyItem(existing, { ...BIBLE_DUAL, id: 'other' })?.id).toBe('b2');
    expect(findDuplicateLiturgyItem(existing, { ...MEDIA_ITEM, id: 'other' })?.id).toBe('m1');
    expect(findDuplicateLiturgyItem(existing, { ...PPTX_ITEM, id: 'other' })?.id).toBe('p1');
  });

  it('diferencia versões bíblicas/dualVersion e não marca TEXT ou COUNTDOWN como duplicatas', () => {
    expect(
      findDuplicateLiturgyItem(existing, {
        ...BIBLE_ACF,
        id: 'other',
        dualVersion: 'ARA',
      }),
    ).toBeNull();
    expect(findDuplicateLiturgyItem(existing, { ...BIBLE_ACF, id: 'other', version: 'NVI' })).toBeNull();
    expect(findDuplicateLiturgyItem(existing, { ...TEXT_ITEM, id: 'other' })).toBeNull();
    expect(findDuplicateLiturgyItem(existing, { ...COUNTDOWN_ITEM, id: 'other' })).toBeNull();
  });
});

describe('parseDroppedCordisItem', () => {
  it('preserva dualVersion quando preenchido e descarta string vazia', () => {
    const withDual = parseDroppedCordisItem(
      JSON.stringify({ type: 'BIBLE', reference: 'Jó 3:1-4', version: 'ACF', dualVersion: ' NVI ' }),
    );
    expect(withDual?.type).toBe('BIBLE');
    if (withDual?.type === 'BIBLE') {
      expect(withDual.dualVersion).toBe('NVI');
    }

    const emptyDual = parseDroppedCordisItem(
      JSON.stringify({ type: 'BIBLE', reference: 'Jó 3:1-4', version: 'ACF', dualVersion: '   ' }),
    );
    expect(emptyDual?.type).toBe('BIBLE');
    if (emptyDual?.type === 'BIBLE') {
      expect(emptyDual.dualVersion).toBeUndefined();
    }
  });
});

describe('LiturgyContextMenu', () => {
  it('oculta Adicionar ao Roteiro quando clicado sobre um item existente', async () => {
    await renderInHappyDom(
      <LiturgyContextMenu target={{ posX: 100, posY: 100, targetItem: SONG_ITEM }} actions={SAMPLE_ACTIONS} />,
      ({ container }) => {
        expect(container.textContent).toContain('Diante da Cruz');
        expect(container.textContent).toContain('Duplicar no Roteiro');
        expect(container.textContent).not.toContain('Adicionar ao Roteiro');
      },
    );
  });

  it('exibe Adicionar ao Roteiro quando clicado na área vazia', async () => {
    await renderInHappyDom(
      <LiturgyContextMenu target={{ posX: 100, posY: 100, targetItem: null }} actions={SAMPLE_ACTIONS} />,
      ({ container }) => {
        expect(container.textContent).toContain('Adicionar ao Roteiro');
        expect(container.textContent).not.toContain('Duplicar no Roteiro');
      },
    );
  });

  it('aciona Duplicar no Roteiro e fecha o menu ao clicar no item via DOM real', async () => {
    const onDuplicateItem = mock(() => undefined);
    const onClose = mock(() => undefined);
    const actions: LiturgyMenuActions = { ...SAMPLE_ACTIONS, onDuplicateItem, onClose };

    await renderInHappyDom(
      <LiturgyContextMenu target={{ posX: 100, posY: 100, targetItem: SONG_ITEM }} actions={actions} />,
      ({ container, click }) => {
        const buttons = Array.from(container.querySelectorAll('button'));
        const duplicateButton = buttons.find(button => button.textContent?.includes('Duplicar no Roteiro'));
        expect(duplicateButton?.textContent).toContain('Duplicar no Roteiro');

        click(duplicateButton!);
        expect(onDuplicateItem).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledTimes(1);
      },
    );
  });
});
