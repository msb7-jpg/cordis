/**
 * @module slices/navigation/ui/__tests__/preview-ambient-glow.test
 * @description Testes de regressão da aura ambiente (`PreviewAmbientGlow`) garantindo paridade com `blackout`, `showWallpaper` (F3) e `clearBg`.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import { MotionProvider, setSkipAnimations } from '@ui/components/ui/motion/MotionProvider';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { DEFAULT_GLOBAL_THEME, type GlobalThemeConfig } from '../../contracts/projector-contracts';
import { PreviewAmbientGlow } from '../components/projector/PreviewAmbientGlow';
import { resolveAmbientGlowState } from '../utils/ambient-glow-resolver';

const THEME_WITH_WALLPAPER: GlobalThemeConfig = {
  ...DEFAULT_GLOBAL_THEME,
  wallpaper: {
    type: 'image',
    source: 'https://cdn.example.com/wallpaper-sunset.jpg',
    loop: true,
    muted: true,
  },
};

function makeState(overrides?: Partial<ScreenState>): ScreenState {
  return {
    ...INITIAL_SCREEN_STATE,
    mode: 'SONG',
    background: {
      type: 'image',
      source: 'https://cdn.example.com/song-red-bg.jpg',
      loop: true,
      muted: true,
    },
    outputControl: {
      ...INITIAL_SCREEN_STATE.outputControl,
    },
    ...overrides,
  };
}

describe('resolveAmbientGlowState', () => {
  it('usa o wallpaper global quando showWallpaper (F3) está ativo em vez do fundo da música', () => {
    const state = makeState({
      outputControl: { ...INITIAL_SCREEN_STATE.outputControl, showWallpaper: true },
    });

    const glow = resolveAmbientGlowState(state, state, THEME_WITH_WALLPAPER);

    expect(glow.imageUrl).toBe('https://cdn.example.com/wallpaper-sunset.jpg');
    expect(glow.glowKey).toBe('img:https://cdn.example.com/wallpaper-sunset.jpg');
  });

  it('ignora foreground.imageUrl (ex.: slide PPTX) quando showWallpaper (F3) está ativo', () => {
    const state = makeState({
      mode: 'PPTX',
      foreground: {
        ...INITIAL_SCREEN_STATE.foreground,
        imageUrl: 'https://cdn.example.com/pptx-slide-1.png',
      },
      outputControl: { ...INITIAL_SCREEN_STATE.outputControl, showWallpaper: true },
    });

    const glow = resolveAmbientGlowState(state, state, THEME_WITH_WALLPAPER);

    expect(glow.imageUrl).toBe('https://cdn.example.com/wallpaper-sunset.jpg');
  });

  it('prioriza blackout sobre showWallpaper deixando a aura neutra', () => {
    const state = makeState({
      outputControl: { ...INITIAL_SCREEN_STATE.outputControl, blackout: true, showWallpaper: true },
    });

    const glow = resolveAmbientGlowState(state, state, THEME_WITH_WALLPAPER);

    expect(glow.imageUrl).toBeNull();
    expect(glow.fallbackTone).toBe('elevated');
  });

  it('desliga o glow do fundo quando clearBg está ativo sem imagem de foreground', () => {
    const state = makeState({
      outputControl: { ...INITIAL_SCREEN_STATE.outputControl, clearBg: true },
    });

    const glow = resolveAmbientGlowState(state, state, THEME_WITH_WALLPAPER);

    expect(glow.imageUrl).toBeNull();
    expect(glow.fallbackTone).toBe('elevated');
  });

  it('usa fallback de cor/vídeo quando o wallpaper ativo não é imagem', () => {
    const themeWithVideoWallpaper: GlobalThemeConfig = {
      ...DEFAULT_GLOBAL_THEME,
      wallpaper: {
        type: 'video',
        source: 'https://cdn.example.com/wallpaper.mp4',
        loop: true,
        muted: true,
      },
    };
    const state = makeState({
      outputControl: { ...INITIAL_SCREEN_STATE.outputControl, showWallpaper: true },
    });

    const glow = resolveAmbientGlowState(state, state, themeWithVideoWallpaper);

    expect(glow.imageUrl).toBeNull();
    expect(glow.fallbackTone).toBe('positive');
  });

  it('mantém a imagem do fundo da música quando showWallpaper está desligado', () => {
    const state = makeState();

    const glow = resolveAmbientGlowState(state, state, THEME_WITH_WALLPAPER);

    expect(glow.imageUrl).toBe('https://cdn.example.com/song-red-bg.jpg');
  });

  it('exibe o glow do wallpaper global em modo EMPTY mesmo sem pressionar F3', () => {
    const state = makeState({
      mode: 'EMPTY',
      background: { type: 'color', source: '#000000', loop: true, muted: true },
    });

    const glow = resolveAmbientGlowState(state, state, THEME_WITH_WALLPAPER);

    expect(glow.imageUrl).toBe('https://cdn.example.com/wallpaper-sunset.jpg');
    expect(glow.glowKey).toBe('img:https://cdn.example.com/wallpaper-sunset.jpg');
  });
});

describe('PreviewAmbientGlow', () => {
  afterEach(() => {
    setSkipAnimations(false);
  });

  it('renderiza a imagem do wallpaper ao vivo quando showWallpaper está ativo', async () => {
    setSkipAnimations(true);
    const state = makeState({
      outputControl: { ...INITIAL_SCREEN_STATE.outputControl, showWallpaper: true },
    });

    await renderInHappyDom(
      <MotionProvider>
        <PreviewAmbientGlow state={state} globalTheme={THEME_WITH_WALLPAPER} />
      </MotionProvider>,
      ({ container }) => {
        const img = container.querySelector('[data-testid="preview-ambient-glow"] img');
        expect(img?.getAttribute('src')).toBe('https://cdn.example.com/wallpaper-sunset.jpg');
      },
    );
  });
});
