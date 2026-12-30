/**
 * @module slices/media/ui/__tests__/media-unified-rows.test
 * @description Testes happy/edge para agrupamento de pastas e arquivos em linhas unificadas de 2 colunas.
 */

import { describe, expect, it } from 'bun:test';
import type { MediaItem } from '../../contracts/media-contracts';
import { buildUnifiedMediaRows } from '../components/media-unified-rows';

const makeItem = (id: string): MediaItem => ({
  id,
  name: `${id}.jpg`,
  type: 'IMAGE',
  path: `/tmp/${id}.jpg`,
  sizeBytes: 100,
  mimeType: 'image/jpeg',
  scope: 'MEDIA',
  tags: [],
});

describe('buildUnifiedMediaRows', () => {
  it('retorna matriz vazia quando não há pastas nem mídias (edge)', () => {
    expect(buildUnifiedMediaRows([], [])).toEqual([]);
  });

  it('empacota pastas antes das mídias sem deixar linha incompleta intermediária (happy)', () => {
    const rows = buildUnifiedMediaRows(['folder-a'], [makeItem('img-1'), makeItem('img-2')]);
    expect(rows.length).toBe(2);
    expect(rows[0]?.map(cell => cell.kind)).toEqual(['folder', 'media']);
    expect(rows[1]?.map(cell => cell.kind)).toEqual(['media']);
  });
});
