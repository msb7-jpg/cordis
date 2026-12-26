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
  'settings',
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

/**
 * Gera o JSON Schema Draft 2020-12 de `settings.json` diretamente de `CordisSettingsSchema`
 * com metadados descritivos e restrição `uniqueItems` para autocomplete e validação no editor.
 *
 * @returns Objeto JSON Schema pronto para consumo por editores (ex.: Monaco).
 */
export function buildCordisSettingsJsonSchema(): Record<string, unknown> {
  const schema = z.toJSONSchema(CordisSettingsSchema, { unrepresentable: 'any' }) as Record<string, unknown>;
  const properties = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
  const versionProp = properties.version;
  const topbarProp = properties.topbar;
  const topbarProps = (topbarProp?.properties ?? {}) as Record<string, Record<string, unknown>>;
  const slotsProp = topbarProps.slots;

  if (versionProp) {
    versionProp.description = 'Versão do formato do arquivo settings.json.';
  }
  if (topbarProp) {
    topbarProp.description = 'Configurações da barra superior do console do operador.';
  }
  if (slotsProp) {
    slotsProp.description = `Atalhos fixados na barra superior (máximo ${MAX_TOPBAR_SLOTS}, sem duplicados).`;
    slotsProp.uniqueItems = true;
  }

  return {
    title: 'Cordis Settings (settings.json)',
    description: 'Preferências globais do console Cordis validadas pelo daemon.',
    ...schema,
  };
}
