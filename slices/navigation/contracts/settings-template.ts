/**
 * @module slices/navigation/contracts/settings-template
 * @description Template comentado estilo VS Code e gerador JSON Schema Draft 2020-12 para `settings.json` (JSONC).
 */

import { z } from 'zod';
import {
  CordisSettingsSchema,
  DEFAULT_CORDIS_SETTINGS,
  MAX_TOPBAR_SLOTS,
  type CordisSettings,
} from './settings-contracts';

const SECTION_DESCRIPTIONS: Record<string, string> = {
  version: 'Versão do formato do arquivo settings.json.',
  topbar: 'Atalhos fixados na barra superior do console do operador.',
  theme: 'Tema global de projeção (fundo padrão, fundo bíblico e tipografia).',
  projector: 'Saída HDMI, resolução, proporção, safe-area e calibração física do projetor.',
  broadcast: 'Aparência do lower-third para OBS Studio (/broadcast).',
  cli: 'Controle de acesso opt-in da CLI local (cordis-cli).',
  bible: 'Tradução padrão e segunda tradução opcional para projeção bíblica.',
  liveStrip: 'Estado e zoom iniciais da faixa inferior de slides ao vivo.',
  stage: 'Preferências padrão do monitor de palco, cronômetro e alertas.',
  media: 'Regras de segurança para pré-visualização de vídeos e áudios.',
  editor: 'Preferências do editor JSONC integrado (Monaco).',
};

/**
 * Gera o JSON Schema Draft 2020-12 de `settings.json` diretamente de `CordisSettingsSchema`
 * com descrições ricas e `uniqueItems` para autocomplete e validação no Monaco.
 *
 * @returns Objeto JSON Schema pronto para consumo pelo editor.
 */
export function buildCordisSettingsJsonSchema(): Record<string, unknown> {
  const schema = z.toJSONSchema(CordisSettingsSchema, { unrepresentable: 'any' }) as Record<string, unknown>;
  const properties = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;

  for (const [key, description] of Object.entries(SECTION_DESCRIPTIONS)) {
    const prop = properties[key];
    if (prop) {
      prop.description = description;
    }
  }

  const topbarProps = (properties.topbar?.properties ?? {}) as Record<string, Record<string, unknown>>;
  if (topbarProps.slots) {
    topbarProps.slots.description = `Atalhos fixados na barra superior (máximo ${MAX_TOPBAR_SLOTS}, sem duplicados).`;
    topbarProps.slots.uniqueItems = true;
  }

  return {
    ...schema,
    title: 'Cordis Settings (settings.json)',
    description: 'Configurações globais unificadas do Cordis em formato JSONC (aceita comentários //).',
    required: [],
  };
}

function commentBlock(label: string, value: unknown): string {
  const jsonLines = JSON.stringify(value, null, 2).split('\n');
  const first = jsonLines[0] ?? '{}';
  const rest = jsonLines.slice(1);
  return [`  // "${label}": ${first}`, ...rest.map(line => `  // ${line}`)].join('\n');
}

/**
 * Monta o template inicial comentado (estilo VS Code) de `settings.json` com seções ativas e exemplos comentados.
 *
 * @param seed - Valores iniciais migrados ou padrão para popular as seções ativas.
 * @returns Texto JSONC pronto para gravação no primeiro boot ou restauração de padrão.
 */
export function buildCordisSettingsTemplate(seed: CordisSettings = DEFAULT_CORDIS_SETTINGS): string {
  const active = {
    version: seed.version,
    topbar: seed.topbar,
    theme: seed.theme,
    bible: seed.bible,
    editor: seed.editor,
  };

  const activeJsonLines = JSON.stringify(active, null, 2).split('\n');
  const bodyWithoutClosing = activeJsonLines.slice(0, -1);
  const lastActiveIndex = bodyWithoutClosing.length - 1;
  if (lastActiveIndex >= 0 && bodyWithoutClosing[lastActiveIndex] !== undefined) {
    bodyWithoutClosing[lastActiveIndex] = `${bodyWithoutClosing[lastActiveIndex]},`;
  }

  const commentedSections = [
    '',
    '  // ── Projetor HDMI & Calibração ─────────────────────────────────────────',
    commentBlock('projector', seed.projector),
    '',
    '  // ── Broadcast / OBS Lower-Third ────────────────────────────────────────',
    commentBlock('broadcast', seed.broadcast),
    '',
    '  // ── CLI Local (opt-in) ─────────────────────────────────────────────────',
    commentBlock('cli', seed.cli),
    '',
    '  // ── Faixa de Slides ao Vivo ────────────────────────────────────────────',
    commentBlock('liveStrip', seed.liveStrip),
    '',
    '  // ── Monitor de Palco, Cronômetro & Alertas ─────────────────────────────',
    commentBlock('stage', seed.stage),
    '',
    '  // ── Segurança de Mídia ─────────────────────────────────────────────────',
    commentBlock('media', seed.media),
    '}',
  ];

  return `${[
    '// Configurações globais do Cordis (formato JSONC — comentários // permitidos).',
    '// Use Ctrl+Space para sugestões, Alt+Shift+F para formatar e Ctrl+S para salvar.',
    ...bodyWithoutClosing,
    ...commentedSections,
    '',
  ].join('\n')}`;
}
