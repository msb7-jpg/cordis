import { describe, expect, it, afterAll } from 'bun:test'
import { existsSync, rmSync, unlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { zipSync, strToU8 } from 'fflate'
import { extractPptxFromBuffer } from '../pptx-extractor'
import { PptxRepository } from '../pptx-repository'

const TEST_PPTX_JSON = resolve(import.meta.dir, 'test-pptx-decks.json')
const TEST_PPTX_FILES_DIR = resolve(import.meta.dir, 'test-pptx-files')

describe('PPTX Native Extractor & Repository (RF-21)', () => {
  afterAll(() => {
    if (existsSync(TEST_PPTX_JSON)) {
      unlinkSync(TEST_PPTX_JSON)
    }
    if (existsSync(TEST_PPTX_FILES_DIR)) {
      rmSync(TEST_PPTX_FILES_DIR, { recursive: true, force: true })
    }
  })

  it('extracts slides and speaker notes from an in-memory .pptx OpenXML archive', () => {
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
      </p:sld>`

    const notes1Xml = `<?xml version="1.0" encoding="UTF-8"?>
      <p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
        <p:cSld>
          <p:spTree>
            <p:sp>
              <p:txBody>
                <a:p><a:r><a:t>Lembrar de citar a reforma protestante.</a:t></a:r></a:p>
              </p:txBody>
            </p:sp>
          </p:spTree>
        </p:cSld>
      </p:notes>`

    const pptxBuffer = zipSync({
      'ppt/slides/slide1.xml': strToU8(slide1Xml),
      'ppt/notesSlides/notesSlide1.xml': strToU8(notes1Xml),
    })

    const deck = extractPptxFromBuffer(pptxBuffer, 'Sermao_Domingo.pptx')
    expect(deck.title).toBe('Sermao_Domingo')
    expect(deck.slides.length).toBe(1)
    expect(deck.slides[0]?.textLines).toContain('Sermão: A Graça Soberana')
    expect(deck.slides[0]?.textLines).toContain('Efésios 2:8-9')
    expect(deck.slides[0]?.speakerNotes).toContain('Lembrar de citar a reforma protestante.')

    const repository = new PptxRepository(TEST_PPTX_JSON, TEST_PPTX_FILES_DIR)
    const saved = repository.savePresentation(deck, pptxBuffer)
    expect(saved.id).toBe(deck.id)
    expect(saved.filePath && existsSync(saved.filePath)).toBe(true)

    const loaded = repository.getById(saved.id)
    expect(loaded?.slides.length).toBe(1)
    expect(loaded?.slides[0]?.speakerNotes).toContain('reforma protestante')
  })

  it('gerencia pastas isoladas em files/, move e exclui apresentações em lote', () => {
    const repository = new PptxRepository(TEST_PPTX_JSON, TEST_PPTX_FILES_DIR)
    expect(repository.createFolder('EBD')).toBe('EBD')
    expect(repository.listFolders()).toContain('EBD')

    const deckA = repository.savePresentation(
      {
        id: 'pptx-batch-a',
        title: 'Estudo A',
        filename: 'estudo_a.pdf',
        format: 'PDF',
        slides: [{ index: 0, title: 'Slide 1', textLines: ['Introdução'], speakerNotes: '' }],
        createdAt: Date.now(),
      },
      new Uint8Array([10, 20, 30]),
    )
    const deckB = repository.savePresentation(
      {
        id: 'pptx-batch-b',
        title: 'Estudo B',
        filename: 'estudo_b.pdf',
        format: 'PDF',
        slides: [{ index: 0, title: 'Slide 1', textLines: ['Conclusão'], speakerNotes: '' }],
        createdAt: Date.now(),
      },
      new Uint8Array([40, 50, 60]),
    )

    repository.movePresentations([deckA.id, deckB.id], 'EBD')
    const movedA = repository.getById(deckA.id)
    expect(movedA?.folder).toBe('EBD')
    expect(existsSync(join(TEST_PPTX_FILES_DIR, 'EBD', 'estudo_a.pdf'))).toBe(true)

    const renamedFolder = repository.renameFolder('EBD', 'EBD Adultos')
    expect(renamedFolder).toBe('EBD Adultos')
    expect(repository.listFolders()).toContain('EBD Adultos')
    expect(repository.getById(deckA.id)?.folder).toBe('EBD Adultos')

    const remaining = repository.deletePresentations([deckA.id, deckB.id])
    expect(remaining.some((item) => item.id === deckA.id || item.id === deckB.id)).toBe(false)
    expect(repository.deleteFolder('EBD Adultos')).toBe(true)
  })
})

