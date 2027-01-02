import { describe, expect, it } from 'bun:test';
import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import {
  clampLiveStripZoomIndex,
  LIVE_STRIP_ZOOM_WIDTHS,
  resolveLiveSlideBadgeLabel,
  resolveStripLiveSlides,
  shouldShowLiveSlideStrip,
} from '../utils/live-slide-strip-helpers';

describe('live-slide-strip-helpers', () => {
  it('labels song cover as CAPA and subsequent stanzas starting from 1', () => {
    expect(resolveLiveSlideBadgeLabel({ content: ['Título'], reference: 'CAPA' }, 0, true)).toBe('CAPA');
    expect(resolveLiveSlideBadgeLabel({ content: ['Verso 1'] }, 1, true)).toBe('1');
    expect(resolveLiveSlideBadgeLabel({ content: ['Verso 2'] }, 2, true)).toBe('2');
  });

  it('labels slides 1-based when there is no cover slide', () => {
    expect(resolveLiveSlideBadgeLabel({ content: ['Slide A'] }, 0, false)).toBe('1');
    expect(resolveLiveSlideBadgeLabel({ content: ['Slide B'] }, 1, false)).toBe('2');
  });

  it('returns empty list when mode is EMPTY', () => {
    expect(resolveStripLiveSlides(INITIAL_SCREEN_STATE)).toEqual([]);
  });

  it('returns foreground slides for SONG/PPTX modes and synthesizes MEDIA preview', () => {
    const songState: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'SONG',
      foreground: {
        title: 'Hino',
        content: ['Capa'],
        slides: [{ content: ['Capa'], reference: 'CAPA' }, { content: ['Linha 1'] }],
        slideIndex: 0,
        totalSlides: 2,
      },
    };
    expect(resolveStripLiveSlides(songState).length).toBe(2);

    const mediaState: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'MEDIA',
      background: { type: 'image', source: '/api/media/stream/img-1' },
      foreground: { title: 'Banner', content: [], slides: [], slideIndex: 0, totalSlides: 0 },
    };
    expect(resolveStripLiveSlides(mediaState)).toEqual([
      { content: ['Banner'], imageUrl: '/api/media/stream/img-1', reference: 'MEDIA' },
    ]);

    const countdownState: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'COUNTDOWN',
      foreground: { title: 'Início em breve', content: [], slides: [], slideIndex: 0, totalSlides: 0 },
    };
    expect(resolveStripLiveSlides(countdownState)).toEqual([{ content: ['Início em breve'], reference: 'COUNTDOWN' }]);
  });

  it('exibe LiveSlideStrip apenas para modos baseados em slides', () => {
    expect(shouldShowLiveSlideStrip('SONG')).toBe(true);
    expect(shouldShowLiveSlideStrip('BIBLE')).toBe(true);
    expect(shouldShowLiveSlideStrip('PPTX')).toBe(true);
    expect(shouldShowLiveSlideStrip('TEXT')).toBe(true);
    expect(shouldShowLiveSlideStrip('EMPTY')).toBe(false);
    expect(shouldShowLiveSlideStrip('MEDIA')).toBe(false);
    expect(shouldShowLiveSlideStrip('COUNTDOWN')).toBe(false);
  });

  it('clamps zoom index within valid preset bounds', () => {
    expect(clampLiveStripZoomIndex(-5)).toBe(0);
    expect(clampLiveStripZoomIndex(1.6)).toBe(2);
    expect(clampLiveStripZoomIndex(99)).toBe(LIVE_STRIP_ZOOM_WIDTHS.length - 1);
  });
});
