/**
 * @module slices/holyrics-import/contracts/holyrics-import-contracts
 * @description Contratos Zod v4 para análise, pré-visualização e aplicação de importações de configuração e dados do Holyrics.
 */

import { z } from 'zod';

/**
 * Status de compatibilidade de cada item encontrado na origem Holyrics.
 */
const ImportSupportStatusSchema = z.enum(['importable', 'partial', 'unsupported']);
/** Status de compatibilidade inferido do schema Zod. */
export type ImportSupportStatus = z.infer<typeof ImportSupportStatusSchema>;

/**
 * Categorias suportadas ou reportadas durante a importação do Holyrics.
 */
const ImportCategoryIdSchema = z.enum([
  'songs',
  'songHistory',
  'bibleVersions',
  'themes',
  'projectorDisplay',
  'mediaImages',
  'mediaVideos',
  'mediaAudio',
  'worshipBackgrounds',
  'announcements',
  'unsupported',
]);
/** Identificador da categoria de importação do Holyrics. */
export type ImportCategoryId = z.infer<typeof ImportCategoryIdSchema>;

/**
 * Tipo de origem escaneada pelo importador.
 */
const ImportSourceTypeSchema = z.enum(['hbac', 'zip', 'folder', 'files']);
/** Tipo de origem selecionada para análise. */
export type ImportSourceType = z.infer<typeof ImportSourceTypeSchema>;

/**
 * Pré-visualização individual de um item ou grupo encontrado no backup/pasta do Holyrics.
 */
const ImportItemPreviewSchema = z.object({
  id: z.string(),
  category: ImportCategoryIdSchema,
  status: ImportSupportStatusSchema,
  label: z.string(),
  sourcePath: z.string(),
  detail: z.string(),
  warning: z.string().optional(),
  selectedByDefault: z.boolean(),
  count: z.number().int().nonnegative().optional(),
});
/** Pré-visualização de um item encontrado na origem Holyrics. */
export type ImportItemPreview = z.infer<typeof ImportItemPreviewSchema>;

/**
 * Resumo agregado por categoria exibido na etapa de revisão do assistente.
 */
const ImportCategorySummarySchema = z.object({
  id: ImportCategoryIdSchema,
  title: z.string(),
  description: z.string(),
  status: ImportSupportStatusSchema,
  itemCount: z.number().int().nonnegative(),
  selectedCount: z.number().int().nonnegative(),
  unsupportedReason: z.string().optional(),
});
/** Resumo agregado por categoria exibido na etapa de revisão. */
export type ImportCategorySummary = z.infer<typeof ImportCategorySummarySchema>;

/**
 * Arquivo explicitamente não suportado encontrado na varredura, acompanhado do motivo.
 */
const UnsupportedFileEntrySchema = z.object({
  path: z.string(),
  reason: z.string(),
});
/** Registro de arquivo não suportado com motivo. */
export type UnsupportedFileEntry = z.infer<typeof UnsupportedFileEntrySchema>;

/**
 * Resultado completo da análise (scan) de um backup ou pasta do Holyrics.
 */
export const HolyricsScanResultSchema = z.object({
  scanId: z.string(),
  sourceName: z.string(),
  sourceType: ImportSourceTypeSchema,
  scannedAt: z.string(),
  totalFilesFound: z.number().int().nonnegative(),
  items: z.array(ImportItemPreviewSchema),
  categories: z.array(ImportCategorySummarySchema),
  warnings: z.array(z.string()),
  skippedUnsupportedFiles: z.array(UnsupportedFileEntrySchema),
});
/** Resultado completo retornado pela análise de origem do Holyrics. */
export type HolyricsScanResult = z.infer<typeof HolyricsScanResultSchema>;

/**
 * Corpo da requisição para escanear uma pasta local do Holyrics.
 */
export const HolyricsScanFolderRequestSchema = z.object({
  folderPath: z.string().min(1, 'Informe o caminho da pasta do Holyrics.'),
});

/**
 * Corpo da requisição para aplicar os itens selecionados de um scan prévio.
 */
export const HolyricsApplyRequestSchema = z.object({
  scanId: z.string().min(1),
  selectedItemIds: z.array(z.string()).min(1, 'Selecione pelo menos um item para importar.'),
  overwriteExisting: z.boolean().default(false),
});
/** Payload para aplicação dos itens selecionados. */
export type HolyricsApplyRequest = z.infer<typeof HolyricsApplyRequestSchema>;

/**
 * Registro de item importado com sucesso.
 */
const AppliedItemEntrySchema = z.object({
  itemId: z.string(),
  category: ImportCategoryIdSchema,
  label: z.string(),
  count: z.number().int().nonnegative(),
});

/**
 * Registro de item ignorado durante a aplicação.
 */
const SkippedItemEntrySchema = z.object({
  itemId: z.string(),
  category: ImportCategoryIdSchema,
  label: z.string(),
  reason: z.string(),
});

/**
 * Registro de falha ocorrida ao importar um item específico.
 */
const ErrorItemEntrySchema = z.object({
  itemId: z.string(),
  category: ImportCategoryIdSchema,
  label: z.string(),
  error: z.string(),
});

/**
 * Relatório final retornado após aplicar os itens selecionados do Holyrics.
 */
export const HolyricsApplyResultSchema = z.object({
  imported: z.array(AppliedItemEntrySchema),
  skipped: z.array(SkippedItemEntrySchema),
  errors: z.array(ErrorItemEntrySchema),
  totals: z.object({
    importedItems: z.number().int().nonnegative(),
    importedRecords: z.number().int().nonnegative(),
    skippedItems: z.number().int().nonnegative(),
    errorItems: z.number().int().nonnegative(),
  }),
});
/** Relatório final após aplicação da importação. */
export type HolyricsApplyResult = z.infer<typeof HolyricsApplyResultSchema>;

/**
 * Instalação local do Holyrics detectada automaticamente no host.
 */
const DetectedHolyricsInstallSchema = z.object({
  path: z.string(),
  parentConfigPath: z.string().optional(),
  markers: z.array(z.string()),
  hasDatabase: z.boolean(),
  hasSettings: z.boolean(),
  hasThemes: z.boolean(),
  hasHistory: z.boolean(),
});
/** Instalação local do Holyrics detectada automaticamente no host. */
export type DetectedHolyricsInstall = z.infer<typeof DetectedHolyricsInstallSchema>;

/**
 * Resposta da detecção automática de instalações do Holyrics no host.
 */
export const HolyricsDetectResponseSchema = z.object({
  installs: z.array(DetectedHolyricsInstallSchema),
});
/** Resposta da detecção automática de instalações do Holyrics no host. */
export type HolyricsDetectResponse = z.infer<typeof HolyricsDetectResponseSchema>;

/**
 * Metadados canônicos em português para exibição das categorias na UI.
 */
export const IMPORT_CATEGORY_META: Record<
  ImportCategoryId,
  { title: string; description: string; defaultStatus: ImportSupportStatus }
> = {
  songs: {
    title: 'Músicas & Letras',
    description: 'Letras do banco database.db e arquivos .muf, .txt ou .json',
    defaultStatus: 'importable',
  },
  songHistory: {
    title: 'Histórico de Músicas',
    description: 'Registros de execuções em history.json',
    defaultStatus: 'importable',
  },
  bibleVersions: {
    title: 'Versões da Bíblia (.bib)',
    description: 'Traduções bíblicas compatíveis com o extrator .bib',
    defaultStatus: 'importable',
  },
  themes: {
    title: 'Temas & Aparência',
    description: 'Cores, fonte, alinhamento e margens de themes.hly / .thf',
    defaultStatus: 'partial',
  },
  projectorDisplay: {
    title: 'Configurações de Projeção',
    description: 'Preferências compatíveis de set.hly e config.properties',
    defaultStatus: 'partial',
  },
  mediaImages: {
    title: 'Imagens',
    description: 'Arquivos de media/image/ copiados para assets/media/images/',
    defaultStatus: 'importable',
  },
  mediaVideos: {
    title: 'Vídeos',
    description: 'Arquivos de media/video/ copiados para assets/media/videos/',
    defaultStatus: 'importable',
  },
  mediaAudio: {
    title: 'Áudios',
    description: 'Arquivos de media/audio/ copiados para assets/media/audios/',
    defaultStatus: 'importable',
  },
  worshipBackgrounds: {
    title: 'Fundos de Louvor',
    description: 'Vídeos de fundo em videos/ copiados para backgrounds/worship/',
    defaultStatus: 'importable',
  },
  announcements: {
    title: 'Avisos & Textos Rápidos',
    description: 'Anúncios legíveis extraídos de announcement.hly',
    defaultStatus: 'partial',
  },
  unsupported: {
    title: 'Não Suportados / Ignorados',
    description: 'Caches, credenciais, escalas de membros e recursos legados do Swing/VLC',
    defaultStatus: 'unsupported',
  },
};
