/**
 * @module slices/navigation/contracts/settings-contracts
 * @description Contratos Zod v4 do arquivo global de configurações (`settings.json`), estilo VS Code.
 */

import { z } from 'zod';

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
  'monitors',
  'holyrics-import',
  'trash',
  'remote',
  'cli',
]);

/** Identificador de uma ferramenta fixável nos slots da barra superior. */
export type TopBarToolId = z.infer<typeof TopBarToolIdSchema>;

/** Atalhos padrão exibidos na barra superior no primeiro boot. */
export const DEFAULT_TOPBAR_SLOTS: TopBarToolId[] = ['bible', 'automations', 'stage'];

/** Esquema das configurações da barra superior dentro do `settings.json` global. */
const TopBarSettingsSchema = z.object({
  slots: z
    .array(TopBarToolIdSchema)
    .max(MAX_TOPBAR_SLOTS)
    .refine(items => new Set(items).size === items.length, { message: 'Os slots não podem conter itens duplicados.' })
    .default(DEFAULT_TOPBAR_SLOTS),
});

/** Esquema raiz do arquivo global `settings.json` (extensível para futuras preferências). */
export const CordisSettingsSchema = z.object({
  version: z.literal(1).default(1),
  topbar: TopBarSettingsSchema.default({ slots: DEFAULT_TOPBAR_SLOTS }),
});

/** Configuração global validada do Cordis. */
export type CordisSettings = z.infer<typeof CordisSettingsSchema>;

/** Esquema de atualização parcial aceito por `POST /api/settings`. */
export const CordisSettingsPatchSchema = z.object({
  topbar: z
    .object({
      slots: TopBarSettingsSchema.shape.slots.optional(),
    })
    .optional(),
});

/** Payload parcial de atualização de configurações globais. */
export type CordisSettingsPatch = z.infer<typeof CordisSettingsPatchSchema>;

/** Configuração global padrão utilizada em ausência ou falha de leitura de `settings.json`. */
export const DEFAULT_CORDIS_SETTINGS: CordisSettings = {
  version: 1,
  topbar: {
    slots: [...DEFAULT_TOPBAR_SLOTS],
  },
};
