/**
 * @module slices/navigation/daemon/settings-repository
 * @description Persistência JSON atômica do arquivo global `settings.json` (estilo VS Code) na raiz de `CORDIS_DATA_DIR`.
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createLogger } from '@cordis/core/logger';
import {
  CordisSettingsSchema,
  DEFAULT_CORDIS_SETTINGS,
  type CordisSettings,
  type CordisSettingsPatch,
} from '../contracts/settings-contracts';

const logger = createLogger('settings-repository');

function cloneDefaults(): CordisSettings {
  return {
    version: 1,
    topbar: {
      slots: [...DEFAULT_CORDIS_SETTINGS.topbar.slots],
    },
  };
}

/**
 * Repositório de leitura e gravação atômica de `settings.json`.
 */
export class SettingsRepository {
  private readonly settingsPath: string;
  private cachedSettings: CordisSettings | null = null;

  /**
   * Inicializa o repositório com o caminho absoluto de `settings.json`.
   *
   * @param customSettingsPath - Caminho absoluto opcional para `settings.json`.
   */
  constructor(customSettingsPath?: string) {
    this.settingsPath = customSettingsPath || resolve(process.cwd(), 'settings.json');
  }

  /**
   * Carrega e valida `settings.json` ou retorna o padrão seguro em ausência/corrupção.
   *
   * @returns Configurações globais validadas.
   */
  getSettings(): CordisSettings {
    if (this.cachedSettings) {
      return this.cachedSettings;
    }

    if (!existsSync(this.settingsPath)) {
      this.cachedSettings = cloneDefaults();
      return this.cachedSettings;
    }

    try {
      const rawContent = readFileSync(this.settingsPath, 'utf-8');
      const parsed = CordisSettingsSchema.safeParse(JSON.parse(rawContent));
      if (!parsed.success) {
        logger.warn(
          { error: parsed.error.message, path: this.settingsPath },
          'settings.json inválido; usando padrão seguro',
        );
        this.cachedSettings = cloneDefaults();
        return this.cachedSettings;
      }
      this.cachedSettings = parsed.data;
      return this.cachedSettings;
    } catch (error: unknown) {
      logger.warn({ error, path: this.settingsPath }, 'Falha ao ler settings.json; usando padrão seguro');
      this.cachedSettings = cloneDefaults();
      return this.cachedSettings;
    }
  }

  /**
   * Valida e persiste atomicamente o objeto completo de configurações globais.
   *
   * @param nextSettings - Configurações completas a salvar.
   * @returns Configurações validadas e persistidas.
   */
  saveSettings(nextSettings: CordisSettings): CordisSettings {
    const validated = CordisSettingsSchema.parse(nextSettings);
    const parentDir = dirname(this.settingsPath);
    if (!existsSync(parentDir)) {
      mkdirSync(parentDir, { recursive: true });
    }
    const tempPath = `${this.settingsPath}.tmp`;
    writeFileSync(tempPath, JSON.stringify(validated, null, 2), 'utf-8');
    renameSync(tempPath, this.settingsPath);
    this.cachedSettings = validated;
    return validated;
  }

  /**
   * Aplica atualização parcial validada sobre as configurações globais atuais.
   *
   * @param patch - Subconjunto tipado de configurações a atualizar.
   * @returns Configurações completas após merge e persistência.
   */
  updateSettings(patch: CordisSettingsPatch): CordisSettings {
    const current = this.getSettings();
    const merged: CordisSettings = {
      version: 1,
      topbar: {
        slots: patch.topbar?.slots ?? current.topbar.slots,
      },
    };
    return this.saveSettings(merged);
  }
}
