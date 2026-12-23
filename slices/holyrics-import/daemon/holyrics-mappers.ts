/**
 * @module slices/holyrics-import/daemon/holyrics-mappers
 * @description Conversores seguros entre objetos legados do Holyrics (Settings, Theme, Music, Announcement) e contratos do Cordis.
 */

import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LegacyHolyricsSong } from '@slices/songs/contracts/song-contracts';
import { isJavaObject, type JavaObject } from './java-serialization';

/**
 * Resultado parcial extraído de `set.hly`.
 */
export interface MappedSettingsPatch {
  projectorPatch: Partial<ProjectorDisplayConfig>;
  mappedFields: string[];
  unmappedFields: string[];
}

/**
 * Resultado parcial extraído de `themes.hly` ou `*.thf`.
 */
export interface MappedThemePatch {
  themeName: string;
  projectorPatch: Partial<ProjectorDisplayConfig>;
  backgroundColorHex: string | null;
  warnings: string[];
}

/**
 * Aviso/anúncio legível extraído de `announcement.hly`.
 */
export interface MappedAnnouncement {
  title: string;
  text: string;
}

const JAVA_CLASS = {
  COLOR: 'java.awt.Color',
  FONT: 'java.awt.Font',
} as const;

const UNSUPPORTED_SETTINGS_KEYS = [
  'WEB_SERVICE_IP_LAST_NETWORK_NAME',
  'PASSWORD_REMOTE_CONTROL_BIBLE',
  'PASSWORD_REMOTE_CONTROL_HOLYRICS',
  'PASSWORD_REMOTE_CONTROL_MEDIA_HOLYRICS',
  'PASSWORD_REMOTE_UPDATE',
  'CHAT_USERNAME',
  'CHAT_NOTIFICATION',
  'LAST_DIR',
  'PRINT_LAST_DIR',
  'VLC_UTILS_LAST_DIR_MEDIA',
  'VLC_UTILS_LAST_DIR_PLAYLIST',
  'FIRST_OPEN',
  'FIRST_OPEN_2_0_0',
  'SHOW_UPDATE_NEWS',
  'SHOW_UPDATE_2_0_0_FEEDBACK',
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function javaColorToHex(rawColor: unknown): string | null {
  if (!isJavaObject(rawColor) || !rawColor.$class.endsWith(JAVA_CLASS.COLOR)) return null;
  const argb = typeof rawColor.fields.value === 'number' ? rawColor.fields.value : null;
  if (argb === null) return null;
  const red = (argb >> 16) & 0xff;
  const green = (argb >> 8) & 0xff;
  const blue = argb & 0xff;
  return `#${red.toString(16).padStart(2, '0')}${green.toString(16).padStart(2, '0')}${blue.toString(16).padStart(2, '0')}`.toUpperCase();
}

function readJavaFontName(rawFont: unknown): string | null {
  if (!isJavaObject(rawFont) || !rawFont.$class.endsWith(JAVA_CLASS.FONT)) return null;
  const name = rawFont.fields.name;
  return typeof name === 'string' && name.trim().length > 0 ? name.trim() : null;
}

function readStringField(fields: Record<string, unknown>, key: string): string {
  const val = fields[key];
  return typeof val === 'string' ? val : '';
}

function readNumberField(fields: Record<string, unknown>, key: string): number | null {
  const val = fields[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

/**
 * Converte um objeto Java `com.limagiran.holyrics.model.Music` em `LegacyHolyricsSong`.
 *
 * @param rawObj - Objeto desserializado do banco `database.db`.
 * @returns Estrutura `LegacyHolyricsSong` ou `null` se inválida.
 */
export function mapJavaMusicToLegacySong(rawObj: unknown): LegacyHolyricsSong | null {
  if (!isJavaObject(rawObj) || !rawObj.fields.title || !rawObj.fields.lyrics) return null;
  const title = readStringField(rawObj.fields, 'title').trim();
  const lyrics = readStringField(rawObj.fields, 'lyrics');
  if (!title || !lyrics.trim()) return null;

  const rawOrder = rawObj.fields.order;
  const order = Array.isArray(rawOrder)
    ? rawOrder
        .map(item =>
          isJavaObject(item) ? readNumberField(item.fields, 'value') : typeof item === 'number' ? item : null,
        )
        .filter((num): num is number => num !== null)
    : [];

  return {
    id: readNumberField(rawObj.fields, 'id') ?? undefined,
    title,
    artist: readStringField(rawObj.fields, 'artist'),
    lyrics,
    formatting: readStringField(rawObj.fields, 'formatting'),
    order,
    note: readStringField(rawObj.fields, 'note'),
    language: readStringField(rawObj.fields, 'language') || 'pt-BR',
  };
}

function collectUnmappedKeys(rawMap: unknown, output: string[]): void {
  if (!rawMap || typeof rawMap !== 'object') return;
  for (const key of Object.keys(rawMap as Record<string, unknown>)) {
    if (UNSUPPORTED_SETTINGS_KEYS.includes(key)) output.push(key);
  }
}

/**
 * Converte configurações compatíveis de `set.hly` (`Settings`) em patch para o Cordis.
 *
 * @param rawObj - Objeto `Settings` desserializado de `set.hly`.
 * @returns Patch de configurações compatíveis e listas de campos mapeados/ignorados.
 */
export function mapJavaSettingsToPatch(rawObj: unknown): MappedSettingsPatch {
  const projectorPatch: Partial<ProjectorDisplayConfig> = {};
  const mappedFields: string[] = [];
  const unmappedFields: string[] = [];

  if (!isJavaObject(rawObj)) {
    return { projectorPatch, mappedFields, unmappedFields: ['Formato de set.hly não reconhecido'] };
  }

  const mapInt = rawObj.fields.mapI as Record<string, unknown> | undefined;
  if (mapInt && typeof mapInt === 'object') {
    const fadeDuration = readNumberField(mapInt, 'FADE_IN_OUT_DURATION');
    if (fadeDuration !== null) {
      projectorPatch.videoCrossfadeDurationMs = clamp(Math.round(fadeDuration), 50, 1000);
      mappedFields.push(`Transição de vídeo (${projectorPatch.videoCrossfadeDurationMs}ms)`);
    }
    const bibleFontSize = readNumberField(mapInt, 'BIBLE_FONT_SIZE');
    if (bibleFontSize !== null) mappedFields.push(`Tamanho de fonte bíblica legado (${bibleFontSize})`);
  }

  collectUnmappedKeys(rawObj.fields.mapS, unmappedFields);
  collectUnmappedKeys(rawObj.fields.mapB, unmappedFields);
  return { projectorPatch, mappedFields, unmappedFields };
}

function resolveThemeAlignment(fields: Record<string, unknown>): ProjectorDisplayConfig['alignment'] | undefined {
  const alignH = readNumberField(fields, 'textAlign');
  const alignV = readNumberField(fields, 'textAlignV');
  if (alignH === null && alignV === null) return undefined;
  return {
    horizontal: alignH === -1 ? 'left' : alignH === 1 ? 'right' : 'center',
    vertical: alignV === -1 ? 'top' : alignV === 1 ? 'bottom' : 'center',
  };
}

function resolveThemeSafeMargin(rawMargins: unknown): number | undefined {
  if (!Array.isArray(rawMargins) || rawMargins.length < 2) return undefined;
  const numericMargins = rawMargins.filter((entry): entry is number => typeof entry === 'number');
  if (numericMargins.length === 0) return undefined;
  const avgPercent = (numericMargins.reduce((sum, item) => sum + item, 0) / numericMargins.length) * 100;
  return clamp(Math.round(avgPercent), 0, 30);
}

function extractThemeBackground(bgObj: unknown, warnings: string[]): string | null {
  if (!isJavaObject(bgObj)) return null;
  const bgHex = javaColorToHex(bgObj.fields.color);
  if (bgHex) return bgHex;
  if (bgObj.$class.includes('Video') || bgObj.$class.includes('Image')) {
    warnings.push('Fundo de imagem/vídeo do tema será importado pela seção de Mídias/Fundos.');
  }
  return null;
}

/**
 * Converte um objeto Java `com.limagiran.holyrics.model.theme.Theme` para patch de tema/projetor do Cordis.
 *
 * @param rawObj - Objeto `Theme` desserializado de `themes.hly` ou `*.thf`.
 * @param fallbackName - Nome base exibido caso o tema não possua identificação.
 * @returns Patch mapeado ou `null` se inválido.
 */
export function mapJavaThemeToPatch(rawObj: unknown, fallbackName = 'Tema Holyrics'): MappedThemePatch | null {
  if (!isJavaObject(rawObj)) return null;
  const fields = rawObj.fields;
  const projectorPatch: Partial<ProjectorDisplayConfig> = {};
  const warnings: string[] = [];

  const fontName = Array.isArray(fields.fonts) ? readJavaFontName(fields.fonts[0]) : null;
  if (fontName) projectorPatch.fontFamily = fontName;

  const fontColor = javaColorToHex(fields.fontColor);
  if (fontColor) projectorPatch.textColor = fontColor;

  const sizeValue = readNumberField(fields, 'size');
  if (sizeValue !== null) projectorPatch.fontSizeScale = clamp(Number((sizeValue / 0.1).toFixed(2)), 0.5, 2.0);

  const alignment = resolveThemeAlignment(fields);
  if (alignment) projectorPatch.alignment = alignment;

  const safeMargin = resolveThemeSafeMargin(fields.margin);
  if (safeMargin !== undefined) projectorPatch.safeAreaMarginPercent = safeMargin;

  const backgroundColorHex = extractThemeBackground(fields.background, warnings);
  const brightness = readNumberField(fields, 'brightnessThickness');
  if (brightness !== null && brightness > 0) {
    warnings.push('Efeito de brilho legado do Swing não possui equivalente direto.');
  }

  const rawId = readNumberField(fields, 'id');
  const themeName = rawId ? `${fallbackName} #${String(rawId).slice(-4)}` : fallbackName;
  return { themeName, projectorPatch, backgroundColorHex, warnings };
}

/**
 * Extrai avisos legíveis de uma lista desserializada de `announcement.hly`.
 *
 * @param rawObj - Lista ou objeto único desserializado de `announcement.hly`.
 * @returns Lista de avisos com título e texto não vazio.
 */
export function mapJavaAnnouncements(rawObj: unknown): MappedAnnouncement[] {
  const list = Array.isArray(rawObj) ? rawObj : [rawObj];
  const results: MappedAnnouncement[] = [];

  for (const item of list) {
    if (!isJavaObject(item)) continue;
    const javaItem: JavaObject = item;
    const title = readStringField(javaItem.fields, 'title').trim() || 'Aviso importado';
    const text = readStringField(javaItem.fields, 'text').trim();
    if (text.length > 0) {
      results.push({ title, text });
    }
  }

  return results;
}

/**
 * Aplica uma cor hexadecimal de fundo ao `GlobalThemeConfig` atual.
 *
 * @param currentTheme - Configuração atual do Tema Global.
 * @param hexColor - Cor hexadecimal de fundo extraída do Holyrics.
 * @returns Novo objeto `GlobalThemeConfig` atualizado.
 */
export function applyThemeBackgroundHex(currentTheme: GlobalThemeConfig, hexColor: string): GlobalThemeConfig {
  return {
    ...currentTheme,
    defaultBackground: {
      type: 'color',
      source: hexColor,
      muted: true,
      loop: false,
    },
  };
}

/**
 * Faz parse seguro de um arquivo Java `.properties` (`config.properties`).
 *
 * @param content - Texto bruto do arquivo `.properties`.
 * @returns Mapa chave-valor extraído.
 */
export function parseJavaProperties(content: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('!')) continue;
    const eqIndex = line.indexOf('=');
    const colonIndex = line.indexOf(':');
    const sepIndex = eqIndex === -1 ? colonIndex : colonIndex === -1 ? eqIndex : Math.min(eqIndex, colonIndex);
    if (sepIndex <= 0) continue;
    const key = line.slice(0, sepIndex).trim();
    const value = line.slice(sepIndex + 1).trim();
    if (key) map[key] = value;
  }
  return map;
}
