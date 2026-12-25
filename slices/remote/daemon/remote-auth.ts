/**
 * @module slices/remote/daemon/remote-auth
 * @description Gerenciador de descoberta de IP LAN, tokens temporários, configurações do servidor remoto e autorização RBAC (RF-26A, RF-26B).
 */

import { networkInterfaces } from 'node:os';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { ActionCommand } from '@cordis/core';
import { createLogger } from '@cordis/core/logger';
import {
  RemoteServerConfigSchema,
  type RemoteAuthorizationResult,
  type RemotePairingInfo,
  type RemoteRole,
  type RemoteServerConfig,
} from '../contracts/remote-contracts';

const logger = createLogger('remote-auth');
const PREACHER_ALLOWED_COMMANDS: ReadonlySet<ActionCommand['type']> = new Set(['NAV_NEXT', 'NAV_PREV', 'NAV_GOTO']);

const HOST_PRESET = {
  AUTO: 'auto',
  ALL_INTERFACES: '0.0.0.0',
} as const;

function isPrivateLanIpv4(address: string): boolean {
  if (address.startsWith('192.168.') || address.startsWith('10.')) return true;
  const match = address.match(/^172\.(\d+)\./);
  if (match) {
    const secondOctet = Number(match[1]);
    return secondOctet >= 16 && secondOctet <= 31;
  }
  return false;
}

/**
 * Lista todas as interfaces IPv4 não-internas da máquina, priorizando IPs LAN válidos e evitando APIPA (`169.254.*`).
 *
 * @returns Lista de interfaces disponíveis com rótulo legível e endereço.
 */
function listAvailableNetworkHosts(): Array<{ label: string; address: string }> {
  const hosts: Array<{ label: string; address: string }> = [];
  try {
    const nets = networkInterfaces();
    for (const interfaceName of Object.keys(nets)) {
      const entries = nets[interfaceName];
      if (!entries) continue;
      for (const netInfo of entries) {
        if (netInfo.family === 'IPv4' && !netInfo.internal) {
          hosts.push({
            label: `${interfaceName} (${netInfo.address})`,
            address: netInfo.address,
          });
        }
      }
    }
  } catch {
    // Fallback silencioso
  }

  hosts.sort((firstHost, secondHost) => {
    const firstIsApipa = firstHost.address.startsWith('169.254.');
    const secondIsApipa = secondHost.address.startsWith('169.254.');
    if (firstIsApipa !== secondIsApipa) return firstIsApipa ? 1 : -1;
    const firstIsLan = isPrivateLanIpv4(firstHost.address);
    const secondIsLan = isPrivateLanIpv4(secondHost.address);
    if (firstIsLan !== secondIsLan) return firstIsLan ? -1 : 1;
    return 0;
  });

  return [
    { label: 'Automático (LAN)', address: HOST_PRESET.AUTO },
    ...hosts,
    { label: 'Todas as Interfaces (0.0.0.0)', address: HOST_PRESET.ALL_INTERFACES },
  ];
}

/**
 * Detecta o endereço IPv4 principal da máquina na rede local (LAN) evitando faixas APIPA (`169.254.x.x`).
 *
 * @returns Endereço IPv4 local (ex: '192.168.1.15') ou 'localhost' como fallback.
 */
function detectLocalLanIp(): string {
  const hosts = listAvailableNetworkHosts().filter(
    host => host.address !== HOST_PRESET.AUTO && host.address !== HOST_PRESET.ALL_INTERFACES,
  );
  const nonApipa = hosts.find(host => !host.address.startsWith('169.254.'));
  if (nonApipa) return nonApipa.address;
  if (hosts[0]) return hosts[0].address;
  return 'localhost';
}

/**
 * Gerenciador de autenticação, configuração de rede e autorização RBAC para `/remote/preacher` e `/remote/operator`.
 */
export class RemoteAuthManager {
  private preacherToken: string;
  private operatorToken: string;
  private readonly port: number;
  private readonly uiPort: number;
  private readonly configPath: string;
  private config: RemoteServerConfig;

  /**
   * Inicializa o gerenciador de autenticação remota com portas e caminho de configuração opcionais.
   *
   * @param port - Porta HTTP do daemon.
   * @param uiPort - Porta HTTP da interface web.
   * @param customConfigPath - Caminho opcional para o arquivo de configuração persistido.
   */
  constructor(port = 4040, uiPort = 3000, customConfigPath?: string) {
    this.port = port;
    this.uiPort = uiPort;
    this.configPath = customConfigPath || resolve(process.cwd(), 'data/remote-config.json');
    this.preacherToken = this.generateShortToken('prc');
    this.operatorToken = this.generateShortToken('opr');
    this.config = this.loadConfig();
  }

  private loadConfig(): RemoteServerConfig {
    try {
      if (existsSync(this.configPath)) {
        const raw = JSON.parse(readFileSync(this.configPath, 'utf-8'));
        const parsed = RemoteServerConfigSchema.safeParse(raw);
        if (parsed.success) {
          return {
            ...parsed.data,
            enabled: parsed.data.autoStart,
          };
        }
        logger.warn(
          { error: parsed.error.message, path: this.configPath },
          'remote-config.json inválido; usando padrão',
        );
      }
    } catch (error: unknown) {
      logger.warn({ error, path: this.configPath }, 'Falha ao ler remote-config.json; usando padrão');
    }
    return { enabled: true, autoStart: true, selectedHost: HOST_PRESET.AUTO };
  }

  private saveConfig(next: RemoteServerConfig): void {
    try {
      const dir = dirname(this.configPath);
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      const tempPath = `${this.configPath}.tmp`;
      writeFileSync(tempPath, JSON.stringify(next, null, 2), 'utf-8');
      renameSync(tempPath, this.configPath);
    } catch (error: unknown) {
      logger.warn({ error, path: this.configPath }, 'Falha ao salvar remote-config.json');
    }
  }

  /**
   * Retorna uma cópia da configuração atual do servidor remoto.
   *
   * @returns Configuração persistente ativa.
   */
  getConfig(): RemoteServerConfig {
    return { ...this.config };
  }

  /**
   * Atualiza parcialmente a configuração do servidor remoto e persiste em disco.
   *
   * @param partial - Campos de configuração a atualizar.
   * @returns Metadados de pareamento atualizados.
   */
  updateConfig(partial: Partial<RemoteServerConfig>): RemotePairingInfo {
    this.config = RemoteServerConfigSchema.parse({
      ...this.config,
      ...partial,
    });
    this.saveConfig(this.config);
    return this.getPairingInfo();
  }

  /**
   * Rotaciona os tokens de acesso de pregador e operador.
   *
   * @returns Novos metadados de pareamento com tokens regenerados.
   */
  rotateTokens(): RemotePairingInfo {
    this.preacherToken = this.generateShortToken('prc');
    this.operatorToken = this.generateShortToken('opr');
    return this.getPairingInfo();
  }

  /**
   * Retorna os metadados de pareamento, interfaces disponíveis e URLs completas.
   *
   * @returns Objeto `RemotePairingInfo` pronto para exibição de QR Codes.
   */
  getPairingInfo(): RemotePairingInfo {
    const autoIp = detectLocalLanIp();
    const lanIp =
      this.config.selectedHost &&
      this.config.selectedHost !== HOST_PRESET.AUTO &&
      this.config.selectedHost !== HOST_PRESET.ALL_INTERFACES
        ? this.config.selectedHost
        : autoIp;
    const baseUiUrl = `http://${lanIp}:${this.uiPort}`;
    return {
      lanIp,
      port: this.port,
      preacherToken: this.preacherToken,
      operatorToken: this.operatorToken,
      preacherUrl: `${baseUiUrl}/remote/preacher?token=${this.preacherToken}`,
      operatorUrl: `${baseUiUrl}/remote/operator?token=${this.operatorToken}`,
      stageUrl: `${baseUiUrl}/stage`,
      broadcastUrl: `http://${lanIp}:3002`,
      availableHosts: listAvailableNetworkHosts(),
      config: this.getConfig(),
    };
  }

  /**
   * Verifica se um token é válido e qual papel ele representa.
   *
   * @param token - Token recebido na query ou corpo da requisição.
   * @returns Resultado da validação contendo papel e status do servidor.
   */
  verifyToken(token: string | null | undefined): {
    valid: boolean;
    role: RemoteRole | null;
    enabled: boolean;
    reason?: string;
  } {
    if (!this.config.enabled) {
      return {
        valid: false,
        role: null,
        enabled: false,
        reason: 'Servidor de controle remoto desativado na cabine',
      };
    }
    if (!token) {
      return {
        valid: false,
        role: null,
        enabled: true,
        reason: 'Token de acesso ausente',
      };
    }
    if (token === this.operatorToken) {
      return { valid: true, role: 'operator', enabled: true };
    }
    if (token === this.preacherToken) {
      return { valid: true, role: 'preacher', enabled: true };
    }
    return {
      valid: false,
      role: null,
      enabled: true,
      reason: 'Token de acesso inválido ou expirado',
    };
  }

  /**
   * Verifica se um token possui permissão para executar determinado comando na FSM.
   *
   * @param token - Token de autorização informado pelo cliente móvel.
   * @param command - Comando da FSM solicitado.
   * @returns Resultado da autorização RBAC.
   */
  authorizeCommand(token: string | null | undefined, command: ActionCommand): RemoteAuthorizationResult {
    const verification = this.verifyToken(token);
    if (!verification.valid || !verification.role) {
      return {
        authorized: false,
        role: null,
        reason: verification.reason,
      };
    }

    if (verification.role === 'preacher' && !PREACHER_ALLOWED_COMMANDS.has(command.type)) {
      return {
        authorized: false,
        role: 'preacher',
        reason: `Comando "${command.type}" não permitido para o papel pregador`,
      };
    }

    return {
      authorized: true,
      role: verification.role,
    };
  }

  private generateShortToken(prefix: string): string {
    const randomPart = Math.random().toString(36).substring(2, 8);
    return `${prefix}_${randomPart}`;
  }
}
