/**
 * @module slices/remote/ui/__tests__/remote-desktop-parity.test
 * @description Testes de contrato garantindo paridade 1:1 entre os payloads `PRESENT_ITEM` do Desktop e do Remoto Móvel.
 */

import { describe, expect, it, spyOn } from 'bun:test';
import type { ActionCommand } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { buildBiblePresentationSlides } from '@slices/bible/contracts/bible-slide-helpers';
import { bibleService } from '@slices/bible/ui/services/bible-service';
import type { Song } from '@slices/songs/contracts/song-contracts';
import { songsService } from '@slices/songs/ui/services/songs-service';
import { buildSongPresentCommand } from '@ui/operator/hooks/operator-projection-helpers';
import { projectRemoteLiturgyItem } from '../components/remote-liturgy-projector';

describe('Desktop ↔ Mobile Remote payload parity', () => {
  it('gera exatamente os mesmos slides de música (CAPA, secondaryContent e estrofes limpas)', async () => {
    const song: Song = {
      id: 'song-parity-1',
      title: 'Grandioso És Tu',
      artist: 'Hinário',
      sections: [
        { id: 'sec-1', index: 1, lines: ['Senhor meu Deus'] },
        { id: 'sec-2', index: 2, lines: ['Então minha alma canta'] },
      ],
    };
    const songSpy = spyOn(songsService, 'getById').mockResolvedValue(song);

    const desktopCommand = buildSongPresentCommand(song, 0);
    const mobileDispatched: ActionCommand[] = [];
    await projectRemoteLiturgyItem({ id: 'lit-song-1', type: 'SONG', title: song.title, songId: song.id }, cmd =>
      mobileDispatched.push(cmd),
    );
    songSpy.mockRestore();

    const mobileCommand = mobileDispatched[0];
    expect(desktopCommand?.type).toBe('PRESENT_ITEM');
    expect(mobileCommand?.type).toBe('PRESENT_ITEM');
    if (desktopCommand?.type === 'PRESENT_ITEM' && mobileCommand?.type === 'PRESENT_ITEM') {
      expect(mobileCommand.mode).toBe(desktopCommand.mode);
      expect(mobileCommand.itemId).toBe(desktopCommand.itemId);
      expect(mobileCommand.foreground.slides).toEqual(desktopCommand.foreground.slides);
    }
  });

  it('gera exatamente a mesma referência bíblica canônica (Livro C:V · Versão) com dualVersion', async () => {
    const lookup: BibleLookupResponse = {
      reference: 'João 3:1-2',
      book: 'João',
      chapter: 3,
      verseStart: 1,
      version: 'ACF',
      dualVersion: 'NVI',
      verses: [
        {
          id: '1',
          bibleId: 'ACF',
          bookNumber: 43,
          bookName: 'João',
          bookAbbrev: 'Jo',
          chapter: 3,
          verse: 1,
          text: 'E havia entre os fariseus...',
        },
      ],
      secondaryVerses: [
        {
          id: '2',
          bibleId: 'NVI',
          bookNumber: 43,
          bookName: 'João',
          bookAbbrev: 'Jo',
          chapter: 3,
          verse: 1,
          text: 'Havia entre os fariseus...',
        },
      ],
    };
    const bibleSpy = spyOn(bibleService, 'lookup').mockResolvedValue(lookup);

    const expectedSlides = buildBiblePresentationSlides(lookup);
    const mobileDispatched: ActionCommand[] = [];
    await projectRemoteLiturgyItem(
      {
        id: 'lit-bible-1',
        type: 'BIBLE',
        title: 'Leitura: João 3:1-2',
        reference: 'João 3:1-2',
        version: 'ACF',
        dualVersion: 'NVI',
      },
      cmd => mobileDispatched.push(cmd),
    );
    bibleSpy.mockRestore();

    const mobileCommand = mobileDispatched[0];
    expect(mobileCommand?.type).toBe('PRESENT_ITEM');
    if (mobileCommand?.type === 'PRESENT_ITEM') {
      expect(mobileCommand.foreground.reference).toBe('João 3:1 · ACF');
      expect(mobileCommand.foreground.slides).toEqual(expectedSlides);
    }
  });
});
