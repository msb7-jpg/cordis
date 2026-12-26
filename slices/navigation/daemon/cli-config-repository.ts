/**
 * @module slices/navigation/daemon/cli-config-repository
 * @description Fachada fail-closed sobre `SettingsRepository` para a configuração opt-in da CLI (`settings.json` → `cli`).
 */

import { dirname, join } from 'node:path';
import { CliConfigSchema, type CliConfig } from '../contracts/cli-contracts';
import { SettingsRepository } from './settings-repository';

/**
 * Repositório da seção `cli` apoiado exclusivamente em `settings.json`.
 */
export class CliConfigRepository {
  private readonly settingsRepo: SettingsRepository;
  private runtimeEnabled: boolean | null = null;

  /**
   * Inicializa a fachada usando o `SettingsRepository` compartilhado (ou criando um local para testes).
   *
   * @param customConfigPath - Caminho opcional usado para derivar `settings.json` em testes isolados.
   * @param sharedSettingsRepo - Instância unificada de `SettingsRepository`.
   */
  constructor(customConfigPath?: string, sharedSettingsRepo?: SettingsRepository) {
    if (sharedSettingsRepo) {
      this.settingsRepo = sharedSettingsRepo;
    } else {
      const baseDir = customConfigPath ? dirname(customConfigPath) : process.cwd();
      this.settingsRepo = new SettingsRepository(join(baseDir, 'settings.json'));
    }

    this.settingsRepo.subscribe(updated => {
      this.runtimeEnabled = updated.cli.enabled;
    });
  }

  /**
   * Carrega a configuração da CLI respeitando o invariante fail-closed no boot (`enabled` inicializa com `autoStart`).
   *
   * @returns Configuração validada da CLI.
   */
  getConfig(): CliConfig {
    const persisted = this.settingsRepo.getSettings().cli;
    if (this.runtimeEnabled === null) {
      this.runtimeEnabled = persisted.autoStart;
    }
    return {
      enabled: this.runtimeEnabled,
      autoStart: persisted.autoStart,
    };
  }

  /**
   * Valida e persiste a seção `cli` dentro de `settings.json` (preservando comentários).
   *
   * @param nextConfig - Configuração a salvar.
   * @returns Configuração validada e persistida.
   */
  saveConfig(nextConfig: CliConfig): CliConfig {
    const validated = CliConfigSchema.parse(nextConfig);
    this.runtimeEnabled = validated.enabled;
    this.settingsRepo.updateSettings({ cli: validated });
    return validated;
  }

  /**
   * Mescla e persiste uma atualização parcial da seção `cli`.
   *
   * @param partial - Campos a atualizar (`enabled` e/ou `autoStart`).
   * @returns Configuração completa validada e persistida.
   */
  updateConfig(partial: Partial<CliConfig>): CliConfig {
    return this.saveConfig({ ...this.getConfig(), ...partial });
  }
}
