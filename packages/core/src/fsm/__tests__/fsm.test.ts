import { describe, it, expect } from 'bun:test';
import { INITIAL_SCREEN_STATE } from '../screen-state';
import { fsmReducer } from '../fsm-reducer';
import { FsmEngine } from '../fsm-engine';

describe('FSM Reducer', () => {
  it('inicializa no estado EMPTY', () => {
    expect(INITIAL_SCREEN_STATE.mode).toBe('EMPTY');
    expect(INITIAL_SCREEN_STATE.outputControl.blackout).toBe(false);
  });

  it('alterna o modo blackout corretamente via TOGGLE_OUTPUT_CONTROL', () => {
    const s1 = fsmReducer(INITIAL_SCREEN_STATE, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' });
    expect(s1.outputControl.blackout).toBe(true);

    const s2 = fsmReducer(s1, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' });
    expect(s2.outputControl.blackout).toBe(false);
  });

  it('navega entre slides dentro dos limites', () => {
    const presenting = fsmReducer(INITIAL_SCREEN_STATE, {
      type: 'PRESENT_ITEM',
      itemId: 'hino-1',
      mode: 'SONG',
      foreground: {
        title: 'Porque Ele Vive',
        content: ['Deus enviou Seu Filho amado', 'Para morrer em meu lugar'],
        slideIndex: 0,
        totalSlides: 2,
      },
    });

    expect(presenting.foreground.slideIndex).toBe(0);

    const next = fsmReducer(presenting, { type: 'NAV_NEXT' });
    expect(next.foreground.slideIndex).toBe(1);

    // Não deve ultrapassar totalSlides - 1
    const beyond = fsmReducer(next, { type: 'NAV_NEXT' });
    expect(beyond.foreground.slideIndex).toBe(1);

    const prev = fsmReducer(beyond, { type: 'NAV_PREV' });
    expect(prev.foreground.slideIndex).toBe(0);

    // Não deve ficar negativo
    const beforeFirst = fsmReducer(prev, { type: 'NAV_PREV' });
    expect(beforeFirst.foreground.slideIndex).toBe(0);
    expect(beforeFirst).toBe(prev);
  });

  it('protege NAV_GOTO e PRESENT_ITEM contra índices negativos, fora do limite, NaN e Infinity', () => {
    const presenting = fsmReducer(INITIAL_SCREEN_STATE, {
      type: 'PRESENT_ITEM',
      itemId: 'hino-edge',
      mode: 'SONG',
      foreground: {
        title: 'Hino Edge',
        content: ['L1'],
        slides: [{ content: ['L1'] }, { content: ['L2'] }, { content: ['L3'] }],
        slideIndex: 999,
        totalSlides: 3,
      },
    });
    expect(presenting.foreground.slideIndex).toBe(2);
    expect(presenting.foreground.content).toEqual(['L3']);

    expect(fsmReducer(presenting, { type: 'NAV_GOTO', slideIndex: -10 }).foreground.slideIndex).toBe(0);
    expect(fsmReducer(presenting, { type: 'NAV_GOTO', slideIndex: 99999 }).foreground.slideIndex).toBe(2);
    expect(fsmReducer(presenting, { type: 'NAV_GOTO', slideIndex: Number.NaN }).foreground.slideIndex).toBe(2);
    expect(
      fsmReducer(presenting, { type: 'NAV_GOTO', slideIndex: Number.POSITIVE_INFINITY }).foreground.slideIndex,
    ).toBe(2);
  });

  it('ignora navegação quando totalSlides é 0', () => {
    expect(fsmReducer(INITIAL_SCREEN_STATE, { type: 'NAV_NEXT' })).toBe(INITIAL_SCREEN_STATE);
    expect(fsmReducer(INITIAL_SCREEN_STATE, { type: 'NAV_PREV' })).toBe(INITIAL_SCREEN_STATE);
    expect(fsmReducer(INITIAL_SCREEN_STATE, { type: 'NAV_GOTO', slideIndex: 5 })).toBe(INITIAL_SCREEN_STATE);
  });

  it('limpa texto e slides de foreground quando PRESENT_ITEM possui mode MEDIA', () => {
    // Projeta uma música anteriormente
    const stateWithSong = fsmReducer(INITIAL_SCREEN_STATE, {
      type: 'PRESENT_ITEM',
      itemId: 'song-1',
      mode: 'SONG',
      foreground: {
        title: 'Música 1',
        content: ['Linha 1', 'Linha 2'],
        slides: [{ content: ['Linha 1'] }, { content: ['Linha 2'] }],
        slideIndex: 0,
        totalSlides: 2,
      },
    });

    // Agora projeta uma mídia em tela cheia
    const stateWithMedia = fsmReducer(stateWithSong, {
      type: 'PRESENT_ITEM',
      itemId: 'media-video-1',
      mode: 'MEDIA',
      background: {
        type: 'video',
        source: '/api/media/stream/video-1',
        loop: true,
        muted: true,
      },
      foreground: {
        title: 'Vídeo Institucional',
        content: ['Texto que deve ser descartado'],
        slides: [{ content: ['Slide ignorado'] }],
        slideIndex: 0,
        totalSlides: 1,
      },
    });

    expect(stateWithMedia.mode).toBe('MEDIA');
    expect(stateWithMedia.activeItemId).toBe('media-video-1');
    expect(stateWithMedia.foreground.content).toEqual([]);
    expect(stateWithMedia.foreground.slides).toEqual([]);
    expect(stateWithMedia.foreground.totalSlides).toBe(0);
    expect(stateWithMedia.foreground.title).toBe('Vídeo Institucional');
    expect(stateWithMedia.background?.type).toBe('video');
    expect(stateWithMedia.background?.source).toBe('/api/media/stream/video-1');

    // Ao voltar para música sem background explícito, restaura worshipBackground (exclusividade de stream principal)
    const backToSong = fsmReducer(stateWithMedia, {
      type: 'PRESENT_ITEM',
      itemId: 'song-2',
      mode: 'SONG',
      foreground: {
        title: 'Música 2',
        content: ['Santo, Santo'],
        slides: [{ content: ['Santo, Santo'] }],
        slideIndex: 0,
        totalSlides: 1,
      },
    });
    expect(backToSong.mode).toBe('SONG');
    expect(backToSong.background).toEqual(INITIAL_SCREEN_STATE.worshipBackground);
  });

  it('alterna showWallpaper e limpa automaticamente ao projetar novo item', () => {
    const withWallpaper = fsmReducer(INITIAL_SCREEN_STATE, {
      type: 'TOGGLE_OUTPUT_CONTROL',
      target: 'showWallpaper',
    });
    expect(withWallpaper.outputControl.showWallpaper).toBe(true);

    const presented = fsmReducer(withWallpaper, {
      type: 'PRESENT_ITEM',
      itemId: 'song-wp',
      mode: 'SONG',
      foreground: {
        title: 'Música',
        content: ['Glória'],
        slides: [{ content: ['Glória'] }],
        slideIndex: 0,
        totalSlides: 1,
      },
    });
    expect(presented.outputControl.showWallpaper).toBe(false);
  });
});

describe('FsmEngine & ReturnStack', () => {
  it('permite interrupção e retorno ao estado anterior', () => {
    const engine = new FsmEngine();

    engine.dispatch({
      type: 'PRESENT_ITEM',
      itemId: 'hino-principal',
      mode: 'SONG',
      foreground: {
        title: 'Hino Principal',
        content: ['Linha 1'],
        slideIndex: 0,
        totalSlides: 1,
      },
    });

    expect(engine.getState().activeItemId).toBe('hino-principal');

    // Interrupção: Leitura de versículo espontâneo
    engine.interrupt({
      type: 'PRESENT_ITEM',
      itemId: 'versiculo-rapido',
      mode: 'BIBLE',
      foreground: {
        title: 'João 3:16',
        content: ['Porque Deus amou o mundo...'],
        slideIndex: 0,
        totalSlides: 1,
      },
    });

    expect(engine.getState().activeItemId).toBe('versiculo-rapido');

    // Retorno da interrupção
    engine.returnFromInterrupt();
    expect(engine.getState().activeItemId).toBe('hino-principal');

    // Edge case: retorno extra com pilha vazia não quebra nem corrompe o estado
    engine.returnFromInterrupt();
    expect(engine.getState().activeItemId).toBe('hino-principal');
  });
});
