/**
 * @module slices/navigation/daemon/settings-repository
 * @description Persistência JSONC atômica de `settings.json` com preservação de comentários via `jsonc-parser`.
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { applyEdits, modify, type FormattingOptions, type JSONPath } from 'jsonc-parser';
import { createLogger } from '@cordis/core/logger';
import { BroadcastSettingsSchema } from '../contracts/broadcast-contracts';
import { CliConfigSchema } from '../contracts/cli-contracts';
import { GlobalThemeConfigSchema, ProjectorDisplayConfigSchema } from '../contracts/projector-contracts';
import {
  DEFAULT_CORDIS_SETTINGS,
  parseSettingsJsonc,
  type CordisSettings,
  type CordisSettingsPatch,
} from '../contracts/settings-contracts';
import { buildCordisSettingsTemplate } from '../contracts/settings-template';

const logger = createLogger('settings-repository');
const FORMAT_OPTIONS: FormattingOptions = { tabSize: 2, insertSpaces: true, eol: '\n' };

/** Callback disparado sempre que `settings.json` é persistido. */
type SettingsChangeListener = (settings: CordisSettings) => void;

/** Caminhos legados opcionais lidos uma única vez caso `settings.json` ainda não exista. */
interface LegacySettingsPaths {
  broadcastSettingsPath?: string;
  projectorSettingsPath?: string;
  themeSettingsPath?: string;
  cliConfigPath?: string;
}

function readLegacyJson<TData>(
  filePath: string | undefined,
  parseSchema: (raw: unknown) => TData | null,
): TData | null {
  if (!filePath || !existsSync(filePath)) return null;
  try {
    return parseSchema(JSON.parse(readFileSync(filePath, 'utf-8')));
  } catch (error: unknown) {
    logger.warn({ error, filePath }, 'Falha ao ler arquivo legado durante migração para settings.json');
    return null;
  }
}

function cloneDefaultSettings(): CordisSettings {
  return structuredClone(DEFAULT_CORDIS_SETTINGS);
}

const STAGE_NESTED_KEYS: ReadonlySet<string> = new Set(['timer', 'alerts']);

function buildPatchEdits(patch: CordisSettingsPatch): Array<{ path: JSONPath; value: unknown }> {
  const entries: Array<{ path: JSONPath; value: unknown }> = [];
  const pushSection = (sectionKey: keyof CordisSettingsPatch, sectionValue: unknown) => {
    if (!sectionValue || typeof sectionValue !== 'object') return;
    for (const [key, value] of Object.entries(sectionValue as Record<string, unknown>)) {
      if (value === undefined) continue;
      if (sectionKey === 'stage' && STAGE_NESTED_KEYS.has(key) && value && typeof value === 'object') {
        for (const [subKey, subValue] of Object.entries(value as Record<string, unknown>)) {
          if (subValue !== undefined) entries.push({ path: [sectionKey, key, subKey], value: subValue });
        }
      } else {
        entries.push({ path: [sectionKey, key], value });
      }
    }
  };

  pushSection('topbar', patch.topbar);
  pushSection('theme', patch.theme);
  pushSection('projector', patch.projector);
  pushSection('broadcast', patch.broadcast);
  pushSection('cli', patch.cli);
  pushSection('bible', patch.bible);
  pushSection('liveStrip', patch.liveStrip);
  pushSection('stage', patch.stage);
  pushSection('media', patch.media);
  pushSection('performance', patch.performance);
  return entries;
}

/**
 * Repositório unificado de leitura e gravação atômica de `settings.json` (JSONC).
 */
export class SettingsRepository {
  private readonly settingsPath: string;
  private readonly legacyPaths: LegacySettingsPaths;
  private cachedSettings: CordisSettings | null = null;
  private listeners = new Set<SettingsChangeListener>();

  /**
   * Inicializa o repositório apontando para `settings.json` e caminhos legados opcionais para migração única.
   *
   * @param customSettingsPath - Caminho absoluto opcional para `settings.json`.
   * @param legacyPaths - Caminhos opcionais de arquivos anteriores (`broadcast`/`projector`/`theme`/`cli`).
   */
  constructor(customSettingsPath?: string, legacyPaths?: LegacySettingsPaths) {
    this.settingsPath = customSettingsPath || resolve(process.cwd(), 'settings.json');
    const baseDir = dirname(this.settingsPath);
    this.legacyPaths = legacyPaths ?? {
      broadcastSettingsPath: join(baseDir, 'broadcast-settings.json'),
      projectorSettingsPath: join(baseDir, 'projector-settings.json'),
      themeSettingsPath: join(baseDir, 'theme-settings.json'),
      cliConfigPath: join(baseDir, 'data', 'cli-config.json'),
    };
  }

  private migrateLegacySeed(): CordisSettings {
    const seed = cloneDefaultSettings();
    const legacyBroadcast = readLegacyJson(this.legacyPaths.broadcastSettingsPath, raw => {
      const parsed = BroadcastSettingsSchema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    });
    const legacyProjector = readLegacyJson(this.legacyPaths.projectorSettingsPath, raw => {
      const parsed = ProjectorDisplayConfigSchema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    });
    const legacyTheme = readLegacyJson(this.legacyPaths.themeSettingsPath, raw => {
      const parsed = GlobalThemeConfigSchema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    });
    const legacyCli = readLegacyJson(this.legacyPaths.cliConfigPath, raw => {
      const parsed = CliConfigSchema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    });

    if (legacyBroadcast) seed.broadcast = legacyBroadcast;
    if (legacyProjector) seed.projector = legacyProjector;
    if (legacyTheme) seed.theme = legacyTheme;
    if (legacyCli) seed.cli = legacyCli;
    return seed;
  }

  private writeRawAtomic(rawText: string): void {
    const parentDir = dirname(this.settingsPath);
    if (!existsSync(parentDir)) {
      mkdirSync(parentDir, { recursive: true });
    }
    const tempPath = `${this.settingsPath}.tmp`;
    writeFileSync(tempPath, rawText, 'utf-8');
    renameSync(tempPath, this.settingsPath);
  }

  private hasAnyLegacyFile(): boolean {
    return [
      this.legacyPaths.broadcastSettingsPath,
      this.legacyPaths.projectorSettingsPath,
      this.legacyPaths.themeSettingsPath,
      this.legacyPaths.cliConfigPath,
    ].some(path => Boolean(path && existsSync(path)));
  }

  /**
   * Obtém o texto JSONC bruto de `settings.json` (ou o template comentado inicial).
   *
   * @returns Conteúdo textual JSONC.
   */
  getRawText(): string {
    if (existsSync(this.settingsPath)) {
      return readFileSync(this.settingsPath, 'utf-8');
    }
    return buildCordisSettingsTemplate(this.migrateLegacySeed());
  }

  /**
   * Carrega e valida `settings.json` (JSONC). Quando ausente, migra arquivos legados uma única vez se existirem.
   *
   * @returns Configurações globais validadas.
   */
  getSettings(): CordisSettings {
    if (this.cachedSettings) {
      return this.cachedSettings;
    }

    if (!existsSync(this.settingsPath)) {
      const migrated = this.migrateLegacySeed();
      if (this.hasAnyLegacyFile()) {
        const template = buildCordisSettingsTemplate(migrated);
        this.writeRawAtomic(template);
        logger.info({ path: this.settingsPath }, 'Configurações legadas migradas para settings.json (JSONC)');
      }
      this.cachedSettings = migrated;
      return this.cachedSettings;
    }

    try {
      const rawContent = readFileSync(this.settingsPath, 'utf-8');
      const parsed = parseSettingsJsonc(rawContent);
      if (!parsed.ok) {
        logger.warn({ error: parsed.error, path: this.settingsPath }, 'settings.json inválido; usando padrão seguro');
        this.cachedSettings = cloneDefaultSettings();
        return this.cachedSettings;
      }
      this.cachedSettings = parsed.data;
      return this.cachedSettings;
    } catch (error: unknown) {
      logger.warn({ error, path: this.settingsPath }, 'Falha ao ler settings.json; usando padrão seguro');
      this.cachedSettings = cloneDefaultSettings();
      return this.cachedSettings;
    }
  }

  /**
   * Valida e persiste atomicamente o texto JSONC bruto enviado pelo editor.
   *
   * @param rawText - Conteúdo JSONC a validar e salvar.
   * @returns Configurações globais validadas.
   */
  saveRawText(rawText: string): CordisSettings {
    const parsed = parseSettingsJsonc(rawText);
    if (!parsed.ok) {
      throw new Error(parsed.error);
    }
    const normalizedText = rawText.endsWith('\n') ? rawText : `${rawText}\n`;
    this.writeRawAtomic(normalizedText);
    this.cachedSettings = parsed.data;
    this.notifyListeners(parsed.data);
    return parsed.data;
  }

  /**
   * Aplica atualização parcial em `settings.json` usando `jsonc-parser` para preservar comentários `//`.
   *
   * @param patch - Campos globais a atualizar.
   * @returns Configurações completas após merge e persistência.
   */
  updateSettings(patch: CordisSettingsPatch): CordisSettings {
    let rawText = this.getRawText();
    const currentParsed = parseSettingsJsonc(rawText);
    if (!currentParsed.ok) {
      rawText = buildCordisSettingsTemplate(this.getSettings());
    }

    const editsToApply = buildPatchEdits(patch);
    for (const entry of editsToApply) {
      const edits = modify(rawText, entry.path, entry.value, { formattingOptions: FORMAT_OPTIONS });
      rawText = applyEdits(rawText, edits);
    }

    return this.saveRawText(rawText);
  }

  /**
   * Inscreve um ouvinte notificado sempre que `settings.json` é alterado.
   *
   * @param listener - Callback disparado após persistência.
   * @returns Função para cancelar a inscrição.
   */
  subscribe(listener: SettingsChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(settings: CordisSettings): void {
    for (const listener of this.listeners) {
      listener(settings);
    }
  }
}
