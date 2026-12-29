/**
 * @module slices/navigation/contracts/settings-contracts
 * @description Contratos Zod v4 do arquivo global `settings.json` (JSONC, estilo VS Code) e parser com `jsonc-parser`.
 */

import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
import { z } from 'zod';
import { BroadcastSettingsSchema, DEFAULT_BROADCAST_SETTINGS } from './broadcast-contracts';
import { CliConfigSchema, DEFAULT_CLI_CONFIG } from './cli-contracts';
import {
  DEFAULT_GLOBAL_THEME,
  DEFAULT_PROJECTOR_CONFIG,
  GlobalThemeConfigSchema,
  ProjectorDisplayConfigSchema,
} from './projector-contracts';

/** Limite máximo de atalhos simultâneos exibidos nos slots editáveis da barra superior. */
export const MAX_TOPBAR_SLOTS = 5;

/** Identificadores tipados das ferramentas fixáveis na barra superior. */
const TopBarToolIdSchema = z.enum([
  'bible',
  'automations',
  'stage',
  'timer',
  'alerts',
  'theme',
  'holyrics-import',
  'trash',
  'remote',
  'cli',
  'settings',
]);

/** Identificador de uma ferramenta fixável nos slots da barra superior. */
export type TopBarToolId = z.infer<typeof TopBarToolIdSchema>;

/** Atalhos padrão exibidos na barra superior no primeiro boot. */
export const DEFAULT_TOPBAR_SLOTS: TopBarToolId[] = ['bible', 'automations', 'stage'];

/** Configurações da barra superior do console do operador. */
const TopBarSettingsSchema = z.object({
  slots: z
    .array(TopBarToolIdSchema)
    .max(MAX_TOPBAR_SLOTS)
    .refine(items => new Set(items).size === items.length, { message: 'Os slots não podem conter itens duplicados.' })
    .default(DEFAULT_TOPBAR_SLOTS),
});

/** Preferências padrão da Bíblia Sagrada. */
const BibleSettingsSchema = z.object({
  defaultVersion: z.string().min(1).default('ACF'),
  defaultDualVersion: z.string().min(1).nullable().default(null),
});

/** Preferências padrão da faixa inferior de slides ao vivo (`LiveSlideStrip`). */
const LiveStripSettingsSchema = z.object({
  defaultMinimized: z.boolean().default(false),
  defaultZoomIndex: z.number().int().min(0).max(5).default(2),
});

/** Preferências padrão de cronômetro de palco. */
const StageTimerDefaultsSchema = z.object({
  durationSeconds: z.number().int().min(1).max(86400).default(1800),
  textBefore: z.string().default('Início em'),
  textAfter: z.string().default('Bem-vindos ao Culto'),
  zeroFill: z.boolean().default(true),
});

/** Preferências padrão de alertas lower-third. */
const StageAlertDefaultsSchema = z.object({
  style: z.enum(['classic', 'urgent', 'minimal']).default('classic'),
  position: z.enum(['bottom', 'top']).default('bottom'),
  durationSeconds: z.number().int().min(3).max(600).default(15),
});

/** Preferências padrão do monitor de palco, cronômetro e alertas. */
const StageSettingsSchema = z.object({
  uppercaseMode: z.boolean().default(false),
  timer: StageTimerDefaultsSchema.default({
    durationSeconds: 1800,
    textBefore: 'Início em',
    textAfter: 'Bem-vindos ao Culto',
    zeroFill: true,
  }),
  alerts: StageAlertDefaultsSchema.default({
    style: 'classic',
    position: 'bottom',
    durationSeconds: 15,
  }),
});

/** Preferências de segurança e reprodução de mídia. */
const MediaSettingsSchema = z.object({
  previewStartMuted: z.boolean().default(true),
});

/** Preferências do editor JSONC integrado (Monaco). */
const EditorSettingsSchema = z.object({
  fontSize: z.number().int().min(10).max(24).default(13),
  tabSize: z.number().int().min(2).max(8).default(2),
  autoFormatOnPaste: z.boolean().default(true),
  errorLens: z.boolean().default(true),
});

/** Preferências de desempenho e animações para hardware modesto. */
const PerformanceSettingsSchema = z.object({
  reduceMotionUi: z.boolean().default(false),
  disableProjectorTransitions: z.boolean().default(false),
});

/** Esquema raiz unificado do arquivo global `settings.json` (JSONC). */
export const CordisSettingsSchema = z.object({
  version: z.literal(1).default(1),
  topbar: TopBarSettingsSchema.default({ slots: DEFAULT_TOPBAR_SLOTS }),
  theme: GlobalThemeConfigSchema.default(DEFAULT_GLOBAL_THEME),
  projector: ProjectorDisplayConfigSchema.default(DEFAULT_PROJECTOR_CONFIG),
  broadcast: BroadcastSettingsSchema.default(DEFAULT_BROADCAST_SETTINGS),
  cli: CliConfigSchema.default(DEFAULT_CLI_CONFIG),
  bible: BibleSettingsSchema.default({ defaultVersion: 'ACF', defaultDualVersion: null }),
  liveStrip: LiveStripSettingsSchema.default({ defaultMinimized: false, defaultZoomIndex: 2 }),
  stage: StageSettingsSchema.default({
    uppercaseMode: false,
    timer: { durationSeconds: 1800, textBefore: 'Início em', textAfter: 'Bem-vindos ao Culto', zeroFill: true },
    alerts: { style: 'classic', position: 'bottom', durationSeconds: 15 },
  }),
  media: MediaSettingsSchema.default({ previewStartMuted: true }),
  editor: EditorSettingsSchema.default({ fontSize: 13, tabSize: 2, autoFormatOnPaste: true, errorLens: true }),
  performance: PerformanceSettingsSchema.default({ reduceMotionUi: false, disableProjectorTransitions: false }),
});

/** Configuração global validada do Cordis. */
export type CordisSettings = z.infer<typeof CordisSettingsSchema>;

/** Esquema de atualização parcial aceito por `POST /api/settings`. */
export const CordisSettingsPatchSchema = z.object({
  topbar: TopBarSettingsSchema.partial().optional(),
  theme: GlobalThemeConfigSchema.partial().optional(),
  projector: ProjectorDisplayConfigSchema.partial().optional(),
  broadcast: BroadcastSettingsSchema.partial().optional(),
  cli: CliConfigSchema.partial().optional(),
  bible: BibleSettingsSchema.partial().optional(),
  liveStrip: LiveStripSettingsSchema.partial().optional(),
  stage: z
    .object({
      uppercaseMode: z.boolean().optional(),
      timer: StageTimerDefaultsSchema.partial().optional(),
      alerts: StageAlertDefaultsSchema.partial().optional(),
    })
    .optional(),
  media: MediaSettingsSchema.partial().optional(),
  editor: EditorSettingsSchema.partial().optional(),
  performance: PerformanceSettingsSchema.partial().optional(),
});

/** Payload parcial de atualização de configurações globais. */
export type CordisSettingsPatch = z.infer<typeof CordisSettingsPatchSchema>;

/** Payload textual JSONC enviado para `POST /api/settings/raw`. */
export const RawSettingsPayloadSchema = z.object({
  content: z.string(),
});

/** Configuração global padrão utilizada em ausência ou falha de leitura de `settings.json`. */
export const DEFAULT_CORDIS_SETTINGS: CordisSettings = {
  version: 1,
  topbar: { slots: [...DEFAULT_TOPBAR_SLOTS] },
  theme: DEFAULT_GLOBAL_THEME,
  projector: DEFAULT_PROJECTOR_CONFIG,
  broadcast: DEFAULT_BROADCAST_SETTINGS,
  cli: DEFAULT_CLI_CONFIG,
  bible: { defaultVersion: 'ACF', defaultDualVersion: null },
  liveStrip: { defaultMinimized: false, defaultZoomIndex: 2 },
  stage: {
    uppercaseMode: false,
    timer: { durationSeconds: 1800, textBefore: 'Início em', textAfter: 'Bem-vindos ao Culto', zeroFill: true },
    alerts: { style: 'classic', position: 'bottom', durationSeconds: 15 },
  },
  media: { previewStartMuted: true },
  editor: { fontSize: 13, tabSize: 2, autoFormatOnPaste: true, errorLens: true },
  performance: { reduceMotionUi: false, disableProjectorTransitions: false },
};

/** Resultado estruturado do parsing e validação Zod de um arquivo JSONC. */
type JsoncParseResult<TData> = { ok: true; data: TData } | { ok: false; error: string; offset?: number };

function parseJsoncWithSchema<TData>(rawText: string, schema: z.ZodType<TData>): JsoncParseResult<TData> {
  const errors: ParseError[] = [];
  const parsedValue: unknown = parse(rawText, errors, {
    allowTrailingComma: true,
    allowEmptyContent: false,
    disallowComments: false,
  });

  const firstParseError = errors[0];
  if (firstParseError) {
    return {
      ok: false,
      error: `Erro de sintaxe JSONC: ${printParseErrorCode(firstParseError.error)}`,
      offset: firstParseError.offset,
    };
  }

  const result = schema.safeParse(parsedValue);
  if (!result.success) {
    const issue = result.error.issues[0];
    const pathLabel = issue?.path.length ? `${issue.path.join('.')}: ` : '';
    return {
      ok: false,
      error: `${pathLabel}${issue?.message ?? 'Configuração inválida.'}`,
    };
  }

  return { ok: true, data: result.data };
}

/**
 * Faz parse JSONC e valida `settings.json` usando `CordisSettingsSchema`.
 *
 * @param rawText - Conteúdo bruto de `settings.json`.
 * @returns Resultado validado ou erro descritivo.
 */
export function parseSettingsJsonc(rawText: string): JsoncParseResult<CordisSettings> {
  return parseJsoncWithSchema(rawText, CordisSettingsSchema);
}
