/**
 * @module slices/navigation/daemon/display-repository
 * @description Repositório atômico para configurações de Broadcast, Projetor/Calibração (FEAT-010) e Tema Global (FEAT-013).
 */

import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createLogger } from '@cordis/core';
import { BroadcastSettingsSchema, type BroadcastSettings } from '../contracts/broadcast-contracts';
import {
  DEFAULT_GLOBAL_THEME,
  DEFAULT_PROJECTOR_CONFIG,
  GlobalThemeConfigSchema,
  ProjectorDisplayConfigSchema,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../contracts/projector-contracts';

const logger = createLogger('display-repo');

export const DEFAULT_BROADCAST_SETTINGS: BroadcastSettings = {
  lowerThirdStyle: 'classic',
  textAlignment: 'center',
  fontFamily: 'Inter',
  fontSize: 48,
  backgroundOpacity: 0.7,
};

/**
 * Snapshot combinado da configuração do projetor e do Tema Global.
 */
interface DisplayConfigSnapshot {
  projectorConfig: ProjectorDisplayConfig;
  globalTheme: GlobalThemeConfig;
}

/**
 * Callback notificado quando configurações de projeção ou tema global são persistidas.
 */
type DisplayConfigListener = (snapshot: DisplayConfigSnapshot) => void;

/**
 * Repositório para configurações persistentes de exibição, calibração de projetor e tema global.
 */
export class DisplayRepository {
  private readonly broadcastSettingsPath: string;
  private readonly projectorSettingsPath: string;
  private readonly themeSettingsPath: string;

  private broadcastSettings: BroadcastSettings;
  private projectorConfig: ProjectorDisplayConfig;
  private globalTheme: GlobalThemeConfig;
  private listeners = new Set<DisplayConfigListener>();

  /**
   * Inicializa o repositório de configurações de exibição, derivando caminhos irmãos ao arquivo base.
   *
   * @param customConfigPath - Caminho opcional para `broadcast-settings.json` (usado para derivar arquivos irmãos em testes).
   */
  constructor(customConfigPath?: string) {
    this.broadcastSettingsPath = customConfigPath ?? join(process.cwd(), 'broadcast-settings.json');
    const baseDir = dirname(this.broadcastSettingsPath);
    this.projectorSettingsPath = join(baseDir, 'projector-settings.json');
    this.themeSettingsPath = join(baseDir, 'theme-settings.json');

    this.broadcastSettings = this.loadBroadcastSettings();
    this.projectorConfig = this.loadProjectorConfig();
    this.globalTheme = this.loadGlobalTheme();
  }

  /**
   * Escreve um objeto JSON atomicamente no disco (`.tmp` para rename).
   *
   * @param targetPath - Caminho final do arquivo JSON.
   * @param data - Conteúdo validado a serializar.
   */
  private writeJsonAtomic(targetPath: string, data: unknown): void {
    const parentDir = dirname(targetPath);
    if (!existsSync(parentDir)) {
      mkdirSync(parentDir, { recursive: true });
    }
    const tempPath = `${targetPath}.tmp`;
    try {
      writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
      renameSync(tempPath, targetPath);
    } catch (error) {
      if (existsSync(tempPath)) {
        unlinkSync(tempPath);
      }
      throw error;
    }
  }

  /**
   * Carrega as configurações de broadcast do disco ou retorna os padrões.
   *
   * @returns As configurações de broadcast carregadas ou padrão.
   */
  public loadBroadcastSettings(): BroadcastSettings {
    if (!existsSync(this.broadcastSettingsPath)) {
      return { ...DEFAULT_BROADCAST_SETTINGS };
    }

    try {
      const rawContent = readFileSync(this.broadcastSettingsPath, 'utf-8');
      return BroadcastSettingsSchema.parse(JSON.parse(rawContent));
    } catch (error) {
      logger.error(
        { error, path: this.broadcastSettingsPath },
        'Falha ao carregar broadcast-settings.json. Usando padrões.',
      );
      return { ...DEFAULT_BROADCAST_SETTINGS };
    }
  }

  /**
   * Salva as configurações de broadcast de forma atômica no disco.
   *
   * @param settings - O objeto de configurações a ser salvo.
   */
  public saveBroadcastSettings(settings: BroadcastSettings): void {
    const validated = BroadcastSettingsSchema.parse(settings);
    this.writeJsonAtomic(this.broadcastSettingsPath, validated);
    this.broadcastSettings = validated;
    this.notifyListeners();
    logger.info({ path: this.broadcastSettingsPath }, 'broadcast-settings.json salvo com sucesso.');
  }

  /**
   * Retorna as configurações de broadcast atualmente em memória.
   *
   * @returns As configurações de broadcast.
   */
  public getBroadcastSettings(): BroadcastSettings {
    return this.broadcastSettings;
  }

  /**
   * Carrega as configurações de saída e calibração física do projetor do disco.
   *
   * @returns Configuração validada do projetor ou padrão.
   */
  public loadProjectorConfig(): ProjectorDisplayConfig {
    if (!existsSync(this.projectorSettingsPath)) {
      return { ...DEFAULT_PROJECTOR_CONFIG };
    }
    try {
      const rawContent = readFileSync(this.projectorSettingsPath, 'utf-8');
      return ProjectorDisplayConfigSchema.parse(JSON.parse(rawContent));
    } catch (error) {
      logger.error(
        { error, path: this.projectorSettingsPath },
        'Falha ao carregar projector-settings.json. Usando padrões.',
      );
      return { ...DEFAULT_PROJECTOR_CONFIG };
    }
  }

  /**
   * Valida, persiste atomicamente e transmite alterações da configuração do projetor.
   *
   * @param input - Novo objeto de configuração do projetor.
   * @returns Configuração validada e salva.
   */
  public saveProjectorConfig(input: unknown): ProjectorDisplayConfig {
    const validated = ProjectorDisplayConfigSchema.parse(input);
    this.writeJsonAtomic(this.projectorSettingsPath, validated);
    this.projectorConfig = validated;
    logger.info({ path: this.projectorSettingsPath }, 'projector-settings.json salvo com sucesso.');
    this.notifyListeners();
    return validated;
  }

  /**
   * Retorna as configurações de saída e calibração física em memória.
   *
   * @returns Configuração atual do projetor.
   */
  public getProjectorConfig(): ProjectorDisplayConfig {
    return this.projectorConfig;
  }

  /**
   * Carrega as configurações do Tema Global de projeção do disco.
   *
   * @returns Tema global validado ou padrão.
   */
  public loadGlobalTheme(): GlobalThemeConfig {
    if (!existsSync(this.themeSettingsPath)) {
      return { ...DEFAULT_GLOBAL_THEME };
    }
    try {
      const rawContent = readFileSync(this.themeSettingsPath, 'utf-8');
      return GlobalThemeConfigSchema.parse(JSON.parse(rawContent));
    } catch (error) {
      logger.error({ error, path: this.themeSettingsPath }, 'Falha ao carregar theme-settings.json. Usando padrões.');
      return { ...DEFAULT_GLOBAL_THEME };
    }
  }

  /**
   * Valida, persiste atomicamente e transmite alterações do Tema Global de projeção.
   *
   * @param input - Novo objeto do Tema Global.
   * @returns Tema Global validado e salvo.
   */
  public saveGlobalTheme(input: unknown): GlobalThemeConfig {
    const validated = GlobalThemeConfigSchema.parse(input);
    this.writeJsonAtomic(this.themeSettingsPath, validated);
    this.globalTheme = validated;
    logger.info({ path: this.themeSettingsPath }, 'theme-settings.json salvo com sucesso.');
    this.notifyListeners();
    return validated;
  }

  /**
   * Retorna o Tema Global de projeção atualmente em memória.
   *
   * @returns Tema Global atual.
   */
  public getGlobalTheme(): GlobalThemeConfig {
    return this.globalTheme;
  }

  /**
   * Inscreve um ouvinte para alterações em configurações de projetor ou Tema Global.
   *
   * @param listener - Callback disparado ao salvar alterações.
   * @returns Função para cancelar a inscrição.
   */
  public subscribe(listener: DisplayConfigListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    const snapshot: DisplayConfigSnapshot = {
      projectorConfig: this.projectorConfig,
      globalTheme: this.globalTheme,
    };
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}
