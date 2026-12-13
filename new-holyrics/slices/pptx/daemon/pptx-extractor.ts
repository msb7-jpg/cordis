/**
 * @module slices/pptx/daemon/pptx-extractor
 * @description Extrator nativo de arquivos PowerPoint (`.pptx`) e PDF sem dependência do Microsoft Office (RF-21).
 * Utiliza `fflate` para descompactação ZIP em memória e `fast-xml-parser` para leitura de `ppt/slides/slide*.xml`.
 */

import { unzipSync, strFromU8 } from 'fflate';
import { XMLParser } from 'fast-xml-parser';
import type { PptxPresentation, PptxSlide } from '../contracts/pptx-contracts';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  removeNSPrefix: true,
  trimValues: false,
});

type XmlNodeKind = 'text' | 'paragraph';

const XML_NODE_KINDS: Record<string, XmlNodeKind> = {
  t: 'text',
  p: 'paragraph',
};

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

function extractTextRuns(subNode: unknown): string {
  if (subNode === null || subNode === undefined) return '';
  if (typeof subNode === 'string' || typeof subNode === 'number') {
    return String(subNode);
  }
  if (Array.isArray(subNode)) {
    return subNode.map(extractTextRuns).join('');
  }
  if (typeof subNode !== 'object') return '';

  const record = subNode as Record<string, unknown>;
  let acc = '';
  for (const [key, val] of Object.entries(record)) {
    if (XML_NODE_KINDS[key] === 'text') {
      acc += extractTextNodeValue(val);
    } else if (!key.startsWith('@_')) {
      acc += extractTextRuns(val);
    }
  }
  return acc;
}

function extractTextNodeValue(val: unknown): string {
  if (typeof val === 'string' || typeof val === 'number') {
    return String(val);
  }
  if (Array.isArray(val)) {
    return val.map(extractTextRuns).join('');
  }
  if (val && typeof val === 'object' && '#text' in val) {
    return String((val as Record<string, unknown>)['#text'] ?? '');
  }
  return '';
}

function walkParagraphs(current: unknown, lines: string[]): void {
  if (!current || typeof current !== 'object') return;
  if (Array.isArray(current)) {
    for (const item of current) {
      walkParagraphs(item, lines);
    }
    return;
  }

  const record = current as Record<string, unknown>;
  for (const [key, val] of Object.entries(record)) {
    if (XML_NODE_KINDS[key] === 'paragraph') {
      const paragraphs = Array.isArray(val) ? val : [val];
      for (const para of paragraphs) {
        const textLine = extractTextRuns(para).trim();
        if (textLine.length > 0) {
          lines.push(textLine);
        }
      }
    } else if (!key.startsWith('@_')) {
      walkParagraphs(val, lines);
    }
  }
}

/**
 * Percorre recursivamente uma árvore XML parseada pelo `fast-xml-parser` coletando parágrafos (`p`) e nós de texto (`t`).
 *
 * @param node - Nó XML desserializado.
 * @returns Lista de linhas de texto extraídas na ordem do documento.
 */
function collectXmlParagraphLines(node: unknown): string[] {
  const lines: string[] = [];
  walkParagraphs(node, lines);
  return lines;
}

function extractSlideImage(files: Record<string, Uint8Array>, slideNumber: number): string | undefined {
  const relsPath = `ppt/slides/_rels/slide${slideNumber}.xml.rels`;
  const relsBytes = files[relsPath];
  if (!relsBytes) return undefined;

  try {
    const relsXml = strFromU8(relsBytes);
    const parsedRels = xmlParser.parse(relsXml) as {
      Relationships?: {
        Relationship?: Array<{ Target?: string; Type?: string }> | { Target?: string; Type?: string };
      };
    };
    const relsRaw = parsedRels.Relationships?.Relationship;
    const relList = Array.isArray(relsRaw) ? relsRaw : relsRaw ? [relsRaw] : [];
    const imgRel = relList.find(rel => typeof rel.Target === 'string' && /\.(png|jpe?g|webp|gif)$/i.test(rel.Target));
    if (!imgRel?.Target) return undefined;

    const mediaPath = imgRel.Target.replace(/^\.\.\//, 'ppt/');
    const imgBytes = files[mediaPath];
    if (!imgBytes) return undefined;

    const ext = mediaPath.split('.').pop()?.toLowerCase() ?? 'png';
    const mime = IMAGE_MIME_BY_EXT[ext] ?? `image/${ext}`;
    return `data:${mime};base64,${Buffer.from(imgBytes).toString('base64')}`;
  } catch {
    return undefined;
  }
}

/**
 * Extrai todos os slides de um buffer `.pptx` em memória.
 *
 * @param zipBytes - Bytes do arquivo `.pptx`.
 * @param filename - Nome original do arquivo.
 * @returns Apresentação `PptxPresentation` estruturada.
 */
export function extractPptxFromBuffer(zipBytes: Uint8Array, filename = 'Apresentacao.pptx'): PptxPresentation {
  const files = unzipSync(zipBytes);

  const slideEntries: Array<{ slideNumber: number; path: string }> = [];
  for (const filePath of Object.keys(files)) {
    const match = filePath.match(/^ppt\/slides\/slide(\d+)\.xml$/i);
    const slideNumberStr = match?.[1];
    if (slideNumberStr) {
      slideEntries.push({
        slideNumber: parseInt(slideNumberStr, 10),
        path: filePath,
      });
    }
  }

  slideEntries.sort((first, second) => first.slideNumber - second.slideNumber);

  const slides: PptxSlide[] = slideEntries.map((entry, idx) => {
    const slideBytes = files[entry.path];
    const rawSlideXml = slideBytes ? strFromU8(slideBytes) : '';
    const parsedSlide = rawSlideXml ? xmlParser.parse(rawSlideXml) : {};
    const textLines = collectXmlParagraphLines(parsedSlide);
    const slideTitle = textLines[0] || `Slide ${idx + 1}`;
    const imageUrl = extractSlideImage(files, entry.slideNumber);

    return {
      index: idx,
      title: slideTitle,
      textLines: textLines.length > 0 ? textLines : [`Slide ${idx + 1}`],
      imageUrl,
    };
  });

  const cleanTitle = filename.replace(/\.(pptx|ppt|pdf)$/i, '');

  return {
    id: `pptx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle || 'Apresentação Pastoral',
    filename,
    format: 'PPTX',
    slides:
      slides.length > 0
        ? slides
        : [
            {
              index: 0,
              title: cleanTitle,
              textLines: [cleanTitle],
            },
          ],
    createdAt: Date.now(),
  };
}

/**
 * Extrai lâminas textuais de um documento PDF simples ou cria estrutura paginada para projeção.
 *
 * @param pdfBytes - Bytes do arquivo `.pdf`.
 * @param filename - Nome do arquivo PDF.
 * @returns Estrutura `PptxPresentation` com `format: 'PDF'`.
 */
export function extractPdfFromBuffer(pdfBytes: Uint8Array, filename = 'Esboco.pdf'): PptxPresentation {
  const rawText = new TextDecoder('latin1').decode(pdfBytes);
  const textMatches = Array.from(rawText.matchAll(/\(([^()]{3,120})\)\s*Tj/g)).flatMap(match =>
    match[1] ? [match[1].trim()] : [],
  );

  const cleanTitle = filename.replace(/\.pdf$/i, '');
  const slides: PptxSlide[] =
    textMatches.length > 0
      ? textMatches.map((line, idx) => ({
          index: idx,
          title: `${cleanTitle} - Pág. ${idx + 1}`,
          textLines: [line],
        }))
      : [
          {
            index: 0,
            title: cleanTitle,
            textLines: [cleanTitle],
          },
        ];

  return {
    id: `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle,
    filename,
    format: 'PDF',
    slides,
    createdAt: Date.now(),
  };
}
