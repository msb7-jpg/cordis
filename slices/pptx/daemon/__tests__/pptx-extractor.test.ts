import { describe, expect, it, beforeAll, afterAll } from 'bun:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { extractPptxFromBuffer } from '../pptx-extractor';
import { PptxRepository } from '../pptx-repository';

describe('PPTX Native Extractor & Repository (RF-21)', () => {
  let tempDir = '';
  let TEST_PPTX_JSON = '';
  let TEST_PPTX_FILES_DIR = '';

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-pptx-extract-'));
    TEST_PPTX_JSON = join(tempDir, 'pptx-decks.json');
    TEST_PPTX_FILES_DIR = join(tempDir, 'files');
  });

  afterAll(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('extracts slides from an in-memory .pptx OpenXML archive', () => {
    const slide1Xml = `<?xml version="1.0" encoding="UTF-8"?>
      <p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
        <p:cSld>
          <p:spTree>
            <p:sp>
              <p:txBody>
                <a:p><a:r><a:t>Sermão: A Graça Soberana</a:t></a:r></a:p>
                <a:p><a:r><a:t>Efésios 2:8-9</a:t></a:r></a:p>
              </p:txBody>
            </p:sp>
          </p:spTree>
        </p:cSld>
      </p:sld>`;

    const pptxBuffer = zipSync({
      'ppt/slides/slide1.xml': strToU8(slide1Xml),
    });

    const deck = extractPptxFromBuffer(pptxBuffer, 'Sermao_Domingo.pptx');
    expect(deck.title).toBe('Sermao_Domingo');
    expect(deck.slides.length).toBe(1);
    expect(deck.slides[0]?.textLines).toContain('Sermão: A Graça Soberana');
    expect(deck.slides[0]?.textLines).toContain('Efésios 2:8-9');
    expect(deck.slides[0]?.imageUrl).toBeUndefined();

    const repository = new PptxRepository(TEST_PPTX_JSON, TEST_PPTX_FILES_DIR);
    const saved = repository.savePresentation(deck, pptxBuffer);
    expect(saved.id).toBe(deck.id);
    expect(saved.filePath && existsSync(saved.filePath)).toBe(true);

    const loaded = repository.getById(saved.id);
    expect(loaded?.slides.length).toBe(1);
    expect(loaded?.slides[0]?.textLines).toContain('Efésios 2:8-9');
  });

  it('gerencia pastas isoladas em files/, move e exclui apresentações em lote', () => {
    const repository = new PptxRepository(TEST_PPTX_JSON, TEST_PPTX_FILES_DIR);
    expect(repository.createFolder('EBD')).toBe('EBD');
    expect(repository.listFolders()).toContain('EBD');

    const deckA = repository.savePresentation(
      {
        id: 'pptx-batch-a',
        title: 'Estudo A',
        filename: 'estudo_a.pdf',
        format: 'PDF',
        slides: [{ index: 0, title: 'Slide 1', textLines: ['Introdução'] }],
        createdAt: Date.now(),
      },
      new Uint8Array([10, 20, 30]),
    );
    const deckB = repository.savePresentation(
      {
        id: 'pptx-batch-b',
        title: 'Estudo B',
        filename: 'estudo_b.pdf',
        format: 'PDF',
        slides: [{ index: 0, title: 'Slide 1', textLines: ['Conclusão'] }],
        createdAt: Date.now(),
      },
      new Uint8Array([40, 50, 60]),
    );

    repository.movePresentations([deckA.id, deckB.id], 'EBD');
    const movedA = repository.getById(deckA.id);
    expect(movedA?.folder).toBe('EBD');
    expect(existsSync(join(TEST_PPTX_FILES_DIR, 'EBD', 'estudo_a.pdf'))).toBe(true);

    const renamedFolder = repository.renameFolder('EBD', 'EBD Adultos');
    expect(renamedFolder).toBe('EBD Adultos');
    expect(repository.listFolders()).toContain('EBD Adultos');
    expect(repository.getById(deckA.id)?.folder).toBe('EBD Adultos');

    const remaining = repository.deletePresentations([deckA.id, deckB.id]);
    expect(remaining.some(item => item.id === deckA.id || item.id === deckB.id)).toBe(false);
    expect(repository.deleteFolder('EBD Adultos')).toBe(true);
  });
});
