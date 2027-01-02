/**
 * @module slices/pptx/daemon/__tests__/pptx-extractor-edge.test
 * @description Casos de borda e erro para extração OpenXML/PDF (ordenação numérica >10 slides, slides vazios, acentos e buffer corrompido).
 */

import { describe, expect, it } from 'bun:test';
import { strToU8, zipSync } from 'fflate';
import { extractPdfFromBuffer, extractPptxFromBuffer } from '../pptx-extractor';

function buildSlideXml(lines: string[]): Uint8Array {
  const paragraphs = lines.map(line => `<a:p><a:r><a:t>${line}</a:t></a:r></a:p>`).join('');
  return strToU8(
    `<?xml version="1.0" encoding="UTF-8"?>
      <p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
        <p:cSld><p:spTree><p:sp><p:txBody>${paragraphs}</p:txBody></p:sp></p:spTree></p:cSld>
      </p:sld>`,
  );
}

describe('PPTX Extractor — Edge & Sad Cases', () => {
  it('ordena slides numericamente quando há mais de 10 slides (slide2 antes de slide10)', () => {
    const archive: Record<string, Uint8Array> = {};
    for (let num = 1; num <= 12; num++) {
      archive[`ppt/slides/slide${num}.xml`] = buildSlideXml([`Conteúdo ${num}`]);
    }
    const deck = extractPptxFromBuffer(zipSync(archive), 'Culto_12_Slides.pptx');

    expect(deck.slides.length).toBe(12);
    expect(deck.slides[0]?.textLines).toEqual(['Conteúdo 1']);
    expect(deck.slides[1]?.textLines).toEqual(['Conteúdo 2']);
    expect(deck.slides[9]?.textLines).toEqual(['Conteúdo 10']);
    expect(deck.slides[11]?.textLines).toEqual(['Conteúdo 12']);
    expect(deck.slides.map(slide => slide.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('lida com slide sem texto (ex.: apenas imagem de fundo) sem quebrar', () => {
    const emptySlideXml = strToU8(
      `<?xml version="1.0" encoding="UTF-8"?>
        <p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
          <p:cSld><p:spTree/></p:cSld>
        </p:sld>`,
    );
    const deck = extractPptxFromBuffer(zipSync({ 'ppt/slides/slide1.xml': emptySlideXml }), 'SomenteImagem.pptx');

    expect(deck.slides.length).toBe(1);
    expect(deck.slides[0]?.title).toContain('Slide 1');
    expect(deck.slides[0]?.imageUrl).toBeUndefined();
  });

  it('preserva nomes de arquivo com acentos, espaços e parênteses', () => {
    const deck = extractPptxFromBuffer(
      zipSync({ 'ppt/slides/slide1.xml': buildSlideXml(['Ação de Graças']) }),
      'Culto - Ação de Graças (13.12).pptx',
    );

    expect(deck.title).toBe('Culto - Ação de Graças (13.12)');
    expect(deck.filename).toBe('Culto - Ação de Graças (13.12).pptx');
    expect(deck.format).toBe('PPTX');
  });

  it('lança erro explícito ao receber um buffer .pptx corrompido/truncado', () => {
    const corrupted = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0xff, 0xfe]);
    expect(() => extractPptxFromBuffer(corrupted, 'Quebrado.pptx')).toThrow();
  });

  it('cria metadado seguro para arquivo .pdf mesmo sem rasterização prévia no servidor', () => {
    const deck = extractPdfFromBuffer(new Uint8Array([0x25, 0x50, 0x44, 0x46]), 'Estudo Bíblico (01).pdf');
    expect(deck.format).toBe('PDF');
    expect(deck.title).toBe('Estudo Bíblico (01)');
    expect(deck.slides.length).toBeGreaterThanOrEqual(1);
  });
});
