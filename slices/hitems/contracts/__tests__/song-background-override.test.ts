import { describe, expect, it } from 'bun:test';
import { resolveSongBackgroundOverride } from '../hitem-contracts';

describe('resolveSongBackgroundOverride', () => {
  const defaultBg = { type: 'video' as const, source: '/api/media/stream/default-loop', loop: true, muted: true };

  it('usa o fundo padrão da música quando não há override', () => {
    expect(resolveSongBackgroundOverride(undefined, undefined, defaultBg)).toEqual(defaultBg);
    expect(resolveSongBackgroundOverride('   ', undefined, defaultBg)).toEqual(defaultBg);
    expect(resolveSongBackgroundOverride(undefined, undefined, undefined)).toBeUndefined();
  });

  it('prioriza override de imagem explícito sobre o fundo padrão', () => {
    expect(resolveSongBackgroundOverride('/api/media/stream/media-azul', 'image', defaultBg)).toEqual({
      type: 'image',
      source: '/api/media/stream/media-azul',
    });
  });

  it('prioriza override de vídeo explícito ou por extensão com loop mudo', () => {
    expect(resolveSongBackgroundOverride('/api/media/stream/loop-vermelho', 'video', defaultBg)).toEqual({
      type: 'video',
      source: '/api/media/stream/loop-vermelho',
      loop: true,
      muted: true,
    });
    expect(resolveSongBackgroundOverride('https://cdn.local/fundo.mp4', undefined, defaultBg)).toEqual({
      type: 'video',
      source: 'https://cdn.local/fundo.mp4',
      loop: true,
      muted: true,
    });
  });

  it('reconhece cor hexadecimal com ou sem tipo explícito', () => {
    expect(resolveSongBackgroundOverride('#1E3A8A', undefined, defaultBg)).toEqual({
      type: 'color',
      source: '#1E3A8A',
    });
    expect(resolveSongBackgroundOverride('#DC2626', 'color', defaultBg)).toEqual({
      type: 'color',
      source: '#DC2626',
    });
  });
});
