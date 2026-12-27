/**
 * @module slices/navigation/daemon/display-repository
 * @description Fachada reativa sobre `SettingsRepository` para Broadcast, Projetor/Calibração e Tema Global.
 */

import { dirname, join } from 'node:path';
import { createLogger } from '@cordis/core';
import {
  BroadcastSettingsSchema,
  DEFAULT_BROADCAST_SETTINGS,
  type BroadcastSettings,
} from '../contracts/broadcast-contracts';
import {
  GlobalThemeConfigSchema,
  ProjectorDisplayConfigSchema,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../contracts/projector-contracts';
import { SettingsRepository } from './settings-repository';

export { DEFAULT_BROADCAST_SETTINGS };

const logger = createLogger('display-repo');

/** Snapshot combinado das configurações de projetor, Tema Global e Legendas ao Vivo. */
interface DisplayConfigSnapshot {
  projectorConfig: ProjectorDisplayConfig;
  globalTheme: GlobalThemeConfig;
  broadcastSettings: BroadcastSettings;
}

/** Callback notificado quando configurações de projeção ou tema global são persistidas. */
type DisplayConfigListener = (snapshot: DisplayConfigSnapshot) => void;

/**
 * Repositório de exibição, calibração de projetor e tema global apoiado exclusivamente em `settings.json`.
 */
export class DisplayRepository {
  private readonly settingsRepo: SettingsRepository;
  private listeners = new Set<DisplayConfigListener>();

  /**
   * Inicializa a fachada usando o `SettingsRepository` compartilhado (ou criando um local no diretório informado).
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

    this.settingsRepo.subscribe(() => {
      this.notifyListeners();
    });
  }

  /**
   * Retorna as configurações de broadcast atuais.
   *
   * @returns Configurações validadas de broadcast.
   */
  public loadBroadcastSettings(): BroadcastSettings {
    return this.settingsRepo.getSettings().broadcast;
  }

  /**
   * Salva as configurações de broadcast dentro de `settings.json` (preservando comentários).
   *
   * @param settings - Novo objeto de configurações de broadcast.
   * @returns Configurações validadas e salvas.
   */
  public saveBroadcastSettings(settings: unknown): BroadcastSettings {
    const validated = BroadcastSettingsSchema.parse(settings);
    const saved = this.settingsRepo.updateSettings({ broadcast: validated });
    logger.info('Seção broadcast atualizada em settings.json');
    return saved.broadcast;
  }

  /**
   * Retorna as configurações de broadcast atualmente em memória.
   *
   * @returns Configurações de broadcast.
   */
  public getBroadcastSettings(): BroadcastSettings {
    return this.settingsRepo.getSettings().broadcast;
  }

  /**
   * Valida e persiste alterações do projetor em `settings.json`.
   *
   * @param input - Novo objeto de configuração do projetor.
   * @returns Configuração validada e salva.
   */
  public saveProjectorConfig(input: unknown): ProjectorDisplayConfig {
    const validated = ProjectorDisplayConfigSchema.parse(input);
    const saved = this.settingsRepo.updateSettings({ projector: validated });
    logger.info('Seção projector atualizada em settings.json');
    return saved.projector;
  }

  /**
   * Retorna as configurações de saída e calibração física em memória.
   *
   * @returns Configuração atual do projetor.
   */
  public getProjectorConfig(): ProjectorDisplayConfig {
    return this.settingsRepo.getSettings().projector;
  }

  /**
   * Valida e persiste alterações do Tema Global em `settings.json`.
   *
   * @param input - Novo objeto do Tema Global.
   * @returns Tema Global validado e salvo.
   */
  public saveGlobalTheme(input: unknown): GlobalThemeConfig {
    const validated = GlobalThemeConfigSchema.parse(input);
    const saved = this.settingsRepo.updateSettings({ theme: validated });
    logger.info('Seção theme atualizada em settings.json');
    return saved.theme;
  }

  /**
   * Retorna o Tema Global de projeção atualmente em memória.
   *
   * @returns Tema Global atual.
   */
  public getGlobalTheme(): GlobalThemeConfig {
    return this.settingsRepo.getSettings().theme;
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
    const current = this.settingsRepo.getSettings();
    const snapshot: DisplayConfigSnapshot = {
      projectorConfig: current.projector,
      globalTheme: current.theme,
      broadcastSettings: current.broadcast,
    };
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}
