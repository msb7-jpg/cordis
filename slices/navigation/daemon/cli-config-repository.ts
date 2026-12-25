/**
 * @module slices/navigation/daemon/cli-config-repository
 * @description Persistência JSON atômica e fail-closed para a configuração opt-in da CLI (`data/cli-config.json`).
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createLogger } from '@cordis/core/logger';
import { CliConfigSchema, DEFAULT_CLI_CONFIG, type CliConfig } from '../contracts/cli-contracts';

const logger = createLogger('cli-config-repository');

/**
 * Repositório de leitura e gravação atômica de `data/cli-config.json`.
 */
export class CliConfigRepository {
  private readonly configPath: string;
  private cachedConfig: CliConfig | null = null;

  /**
   * Inicializa o repositório com o caminho do arquivo de configuração da CLI.
   *
   * @param customConfigPath - Caminho absoluto opcional para `cli-config.json`.
   */
  constructor(customConfigPath?: string) {
    this.configPath = customConfigPath || resolve(process.cwd(), 'data/cli-config.json');
  }

  /**
   * Carrega a configuração da CLI do disco ou retorna o padrão seguro (`enabled: false`) em ausência/falha.
   *
   * @returns Configuração validada da CLI.
   */
  getConfig(): CliConfig {
    if (this.cachedConfig) {
      return this.cachedConfig;
    }

    if (!existsSync(this.configPath)) {
      this.cachedConfig = { ...DEFAULT_CLI_CONFIG };
      return this.cachedConfig;
    }

    try {
      const rawContent = readFileSync(this.configPath, 'utf-8');
      const parsed = CliConfigSchema.safeParse(JSON.parse(rawContent));
      if (!parsed.success) {
        logger.warn({ error: parsed.error.message, path: this.configPath }, 'cli-config.json inválido; usando padrão');
        this.cachedConfig = { ...DEFAULT_CLI_CONFIG };
        return this.cachedConfig;
      }
      this.cachedConfig = {
        ...parsed.data,
        enabled: parsed.data.autoStart ? parsed.data.enabled : false,
      };
      return this.cachedConfig;
    } catch (error: unknown) {
      logger.warn({ error, path: this.configPath }, 'Falha ao ler cli-config.json; usando padrão seguro');
      this.cachedConfig = { ...DEFAULT_CLI_CONFIG };
      return this.cachedConfig;
    }
  }

  /**
   * Persiste de forma atômica a configuração validada da CLI.
   *
   * @param nextConfig - Configuração a salvar.
   * @returns Configuração validada e persistida.
   */
  saveConfig(nextConfig: CliConfig): CliConfig {
    const validated = CliConfigSchema.parse(nextConfig);
    const parentDir = dirname(this.configPath);
    if (!existsSync(parentDir)) {
      mkdirSync(parentDir, { recursive: true });
    }
    const tempPath = `${this.configPath}.tmp`;
    writeFileSync(tempPath, JSON.stringify(validated, null, 2), 'utf-8');
    renameSync(tempPath, this.configPath);
    this.cachedConfig = validated;
    return validated;
  }

  /**
   * Mescla e persiste uma atualização parcial da configuração da CLI.
   *
   * @param partial - Campos a atualizar (`enabled` e/ou `autoStart`).
   * @returns Configuração completa validada e persistida.
   */
  updateConfig(partial: Partial<CliConfig>): CliConfig {
    return this.saveConfig({ ...this.getConfig(), ...partial });
  }
}
