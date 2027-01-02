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
 * Apresentação completa (deck de slides) persistida no Cordis.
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

/** Status de progresso da fila serializada de renderização PPTX/PDF. */
const PptxRenderStatusSchema = z.enum(['idle', 'rendering', 'completed', 'failed']);

/** Payload em tempo real emitido via WebSocket (`PPTX_RENDER_PROGRESS`). */
export const PptxRenderProgressSchema = z.object({
  status: PptxRenderStatusSchema,
  activeDeckId: z.string().nullable(),
  activeDeckTitle: z.string().nullable(),
  currentSlide: z.number().int().min(0),
  totalSlides: z.number().int().min(0),
  completedDecks: z.number().int().min(0),
  totalDecks: z.number().int().min(0),
  queueRemaining: z.number().int().min(0),
  queuedDeckIds: z.array(z.string()),
  error: z.string().optional(),
});

/** Tipo inferido do evento de progresso de renderização PPTX/PDF. */
export type PptxRenderProgress = z.infer<typeof PptxRenderProgressSchema>;

/** Modo de re-renderização em lote de apresentações PPTX/PDF. */
export const PptxRerenderBatchRequestSchema = z.object({
  mode: z.enum(['pending', 'all']).default('pending'),
});

/** Tipo inferido da requisição de re-renderização em lote. */
export type PptxRerenderBatchRequest = z.infer<typeof PptxRerenderBatchRequestSchema>;
