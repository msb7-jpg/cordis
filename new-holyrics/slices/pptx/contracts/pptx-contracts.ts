/**
 * @module slices/pptx/contracts/pptx-contracts
 * @description Contratos Zod v4 para Ingestão e Renderização Fiel de Apresentações PowerPoint (`.pptx`) e PDF (`.pdf`) (RF-21).
 */

import { z } from 'zod';

/**
 * Motor utilizado para gerar as imagens das lâminas de uma apresentação.
 */
const PptxRenderEngineSchema = z.enum(['powerpoint_com', 'libreoffice_pdf', 'pdfjs_client', 'text_fallback']);

/** Tipo inferido do motor de renderização de apresentações. */
export type PptxRenderEngine = z.infer<typeof PptxRenderEngineSchema>;

/**
 * Capacidades de renderização PPTX/PDF detectadas no host do daemon.
 */
export const PptxRenderCapabilitiesSchema = z.object({
  powerpointAvailable: z.boolean(),
  libreofficeAvailable: z.boolean(),
  pdfRasterizer: z.enum(['mutool', 'pdftoppm', 'gs', 'none']),
  preferredEngine: PptxRenderEngineSchema,
});

/** Tipo inferido das capacidades de renderização do daemon. */
export type PptxRenderCapabilities = z.infer<typeof PptxRenderCapabilitiesSchema>;

/**
 * Representa uma lâmina (slide) extraída de uma apresentação PPTX ou PDF.
 */
const PptxSlideSchema = z.object({
  index: z.number().int().min(0),
  title: z.string(),
  textLines: z.array(z.string()),
  imageUrl: z.string().optional(),
});

/** Tipo inferido de uma lâmina (slide) PPTX ou PDF. */
export type PptxSlide = z.infer<typeof PptxSlideSchema>;

/**
 * Apresentação completa (deck de slides) persistida no LumenLite.
 */
export const PptxPresentationSchema = z.object({
  id: z.string(),
  title: z.string(),
  filename: z.string(),
  folder: z.string().optional(),
  filePath: z.string().optional(),
  format: z.enum(['PPTX', 'PDF']).default('PPTX'),
  renderEngine: PptxRenderEngineSchema.optional(),
  renderWarning: z.string().optional(),
  renderedAt: z.number().optional(),
  slides: z.array(PptxSlideSchema),
  createdAt: z.number(),
});

/** Tipo inferido de uma apresentação completa (deck de slides). */
export type PptxPresentation = z.infer<typeof PptxPresentationSchema>;
