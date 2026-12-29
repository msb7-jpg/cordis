/**
 * @module slices/automation/daemon/lumikit-client
 * @description Cliente HTTP REST nativo para o WebRemote do Lumikit SHOW (cenas, ícones RLE e blackout).
 *
 * ## Responsabilidades:
 * - Decodificar respostas em `windows-1252` conforme o WebRemote do Lumikit SHOW.
 * - Consultar status geral, estado de blackout e cenas (nome, cor RGB/hex e ícones RLE) por página.
 * - Disparar troca de cena (`edmx_change_scene/<página>/<cena>`) e blackout (`main_set_blackout_on`/`off`).
 *
 * ## Comunicação e Fronteiras:
 * - Consumido pelo DAG runner (`dag-runner.ts`) e pelas rotas REST `/api/automation/lumikit/*`.
 */

import { createLogger } from '@cordis/core';
import type { LumikitColor, LumikitConnectionConfig, LumikitScene } from '../contracts/lumikit-contracts';
import { fetchLumikitJson, fetchSceneIconsMap, type LumikitRawEnvelope } from './lumikit-http';

const logger = createLogger('lumikit-client');

const LUMIKIT_REPLY = { ERROR: 'ERROR', EXCEPTION: 'EXCEPTION', TRUE: 'true' } as const;

/** Snapshot do estado de conexão atual do cliente Lumikit SHOW. */
interface LumikitClientStatus {
  connected: boolean;
  host: string;
  port: number;
  showName?: string;
  locked?: boolean;
  blackout?: boolean;
  lastError?: string;
}

/** Referência da cena ativa no Lumikit SHOW. */
interface LumikitActiveScene {
  activePage: number;
  activeScene: number;
}

/** Resultado de um teste pontual de conexão com o WebRemote do Lumikit SHOW. */
interface LumikitConnectionTestResult {
  ok: boolean;
  showName?: string;
  locked?: boolean;
  blackout?: boolean;
  sceneCount?: number;
  namedSceneCount?: number;
  activeScene?: LumikitActiveScene;
  error?: string;
}

/** Payload de cenas, ícones RLE e blackout de uma página do Lumikit SHOW. */
interface LumikitScenesPayload {
  page: number;
  scenes: LumikitScene[];
  activeScene: LumikitActiveScene | null;
  blackout: boolean | null;
}

interface LumikitRawColor {
  r?: number | string;
  g?: number | string;
  b?: number | string;
}

interface LumikitRawScene {
  name?: string;
  color?: LumikitRawColor;
}

interface LumikitRawStatus {
  showname?: string;
  locked?: string;
  blackout?: string;
  activeScene?: { activePage?: string; activeScene?: string };
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function parseColorChannel(raw: number | string | undefined): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return clampByte(raw);
  if (typeof raw === 'string') {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) return clampByte(parsed);
  }
  return null;
}

function countSceneStats(rawScenes: LumikitRawScene[]): { sceneCount?: number; namedSceneCount?: number } {
  if (rawScenes.length === 0 || isLumikitErrorReply(rawScenes[0])) return {};
  return {
    sceneCount: rawScenes.length,
    namedSceneCount: rawScenes.filter(item => typeof item?.name === 'string' && item.name.trim().length > 0).length,
  };
}

/**
 * Converte cor RGB do Lumikit SHOW para string hexadecimal `#rrggbb`.
 *
 * @param color - Objeto RGB retornado pelo WebRemote.
 * @returns Cor em formato hexadecimal minúsculo.
 */
export function lumikitRgbToHex(color: LumikitColor): string {
  const red = clampByte(color.r).toString(16).padStart(2, '0');
  const green = clampByte(color.g).toString(16).padStart(2, '0');
  const blue = clampByte(color.b).toString(16).padStart(2, '0');
  return `#${red}${green}${blue}`;
}

/**
 * Calcula cor de texto de contraste (`#000` ou `#fff`) usando a fórmula do Lumikit SHOW RC.
 *
 * @param color - Objeto RGB retornado pelo WebRemote.
 * @returns `#000` para fundos claros ou `#fff` para fundos escuros.
 */
export function lumikitContrastText(color: LumikitColor): string {
  const luminance = Math.round((0.114 * color.r + 0.587 * color.g + 0.299 * color.b) * 0.75);
  return luminance > 127 ? '#000' : '#fff';
}

const isLumikitFlagTrue = (value: unknown): boolean => value === LUMIKIT_REPLY.TRUE;
const isLumikitErrorReply = (value: unknown): boolean =>
  value === LUMIKIT_REPLY.ERROR || value === LUMIKIT_REPLY.EXCEPTION;

function parseActiveScene(raw?: { activePage?: string; activeScene?: string }): LumikitActiveScene | null {
  if (!raw) return null;
  const activePage = Number.parseInt(String(raw.activePage ?? ''), 10);
  const activeScene = Number.parseInt(String(raw.activeScene ?? ''), 10);
  if (Number.isNaN(activePage) || Number.isNaN(activeScene)) return null;
  return { activePage, activeScene };
}

function normalizeRawColor(raw?: LumikitRawColor): LumikitColor | undefined {
  if (!raw) return undefined;
  const red = parseColorChannel(raw.r);
  const green = parseColorChannel(raw.g);
  const blue = parseColorChannel(raw.b);
  if (red === null || green === null || blue === null) return undefined;
  return { r: red, g: green, b: blue };
}

function assertLumikitActionEnvelope(envelope: LumikitRawEnvelope, actionLabel: string): unknown {
  const first = envelope.data?.[0];
  if (isLumikitErrorReply(first)) {
    throw new Error(`Lumikit retornou ${String(first)} ao ${actionLabel}.`);
  }
  if (
    first &&
    typeof first === 'object' &&
    'locked' in first &&
    isLumikitFlagTrue((first as { locked?: unknown }).locked)
  ) {
    throw new Error('Show bloqueado por senha no Lumikit SHOW.');
  }
  return envelope.data ?? ['OK'];
}

/**
 * Cliente HTTP REST para consulta e acionamento de cenas, ícones e blackout do Lumikit SHOW WebRemote.
 */
export class LumikitClient {
  private config: LumikitConnectionConfig;
  private connected = false;
  private showName: string | undefined;
  private locked: boolean | undefined;
  private blackout: boolean | undefined;
  private lastError: string | undefined;

  /**
   * Inicializa o cliente Lumikit com host e porta do WebRemote.
   *
   * @param config - Parâmetros de conexão HTTP do Lumikit SHOW.
   */
  constructor(config: LumikitConnectionConfig) {
    this.config = config;
  }

  /**
   * Atualiza os parâmetros de conexão e reinicia o estado em cache.
   *
   * @param nextConfig - Nova configuração de host e porta.
   */
  public reconfigure(nextConfig: LumikitConnectionConfig): void {
    this.config = nextConfig;
    this.connected = false;
    this.showName = undefined;
    this.locked = undefined;
    this.blackout = undefined;
    this.lastError = undefined;
  }

  /**
   * Retorna o último snapshot conhecido de conexão com o Lumikit SHOW.
   *
   * @returns Snapshot atual do cliente.
   */
  public getStatus(): LumikitClientStatus {
    return {
      connected: this.connected,
      host: this.config.host,
      port: this.config.port,
      showName: this.showName,
      locked: this.locked,
      blackout: this.blackout,
      lastError: this.lastError,
    };
  }

  /**
   * Atualiza o estado de conexão consultando `GET /services/show_get_status`.
   *
   * @param timeoutMs - Tempo limite da requisição em ms.
   * @returns Status atualizado do cliente.
   */
  public async refreshStatus(timeoutMs = 1500): Promise<LumikitClientStatus> {
    const result = await LumikitClient.testConnection(this.config, timeoutMs);
    this.connected = result.ok;
    this.showName = result.showName;
    this.locked = result.locked;
    this.blackout = result.blackout;
    this.lastError = result.error;
    return this.getStatus();
  }

  /**
   * Lista as 16 cenas (nome, cor RGB/hex, ícone RLE e flag ativa) e blackout de uma página.
   *
   * @param page - Índice base-0 da página.
   * @param timeoutMs - Tempo limite da requisição em ms.
   * @returns Cenas normalizadas, cena ativa e estado de blackout.
   */
  public async getScenes(page = 0, timeoutMs = 1500): Promise<LumikitScenesPayload> {
    const safePage = Math.max(0, Math.min(99, Math.trunc(page)));
    try {
      const [scenesEnvelope, activeEnvelope, blackoutEnvelope] = await Promise.all([
        fetchLumikitJson(this.config, `/services/edmx_get_scenes_status/${safePage}`, timeoutMs),
        fetchLumikitJson(this.config, '/services/edmx_get_active_scene', timeoutMs).catch(() => null),
        fetchLumikitJson(this.config, '/services/main_is_blackout_on', timeoutMs).catch(() => null),
      ]);
      const rawItems = Array.isArray(scenesEnvelope.data) ? (scenesEnvelope.data as LumikitRawScene[]) : [];
      if (rawItems.length === 1 && isLumikitErrorReply(rawItems[0])) {
        throw new Error('Lumikit retornou ERROR ao consultar cenas.');
      }
      const activeScene = parseActiveScene(
        activeEnvelope?.data?.[0] as { activePage?: string; activeScene?: string } | undefined,
      );
      const blackoutRaw = blackoutEnvelope?.data?.[0] as { blackout?: string } | undefined;
      const blackout = blackoutRaw ? isLumikitFlagTrue(blackoutRaw.blackout) : null;
      const iconMap = await fetchSceneIconsMap(this.config, safePage, rawItems.length, timeoutMs);
      const scenes: LumikitScene[] = rawItems.map((item, index) => {
        const color = normalizeRawColor(item?.color);
        return {
          page: safePage,
          scene: index,
          name: typeof item?.name === 'string' ? item.name.trim() : '',
          color,
          hexColor: color ? lumikitRgbToHex(color) : undefined,
          textColor: color ? lumikitContrastText(color) : undefined,
          iconRle: iconMap.get(index),
          active: activeScene !== null && activeScene.activePage === safePage && activeScene.activeScene === index,
        };
      });
      this.connected = true;
      this.blackout = blackout ?? this.blackout;
      this.lastError = undefined;
      return { page: safePage, scenes, activeScene, blackout };
    } catch (error: unknown) {
      this.connected = false;
      this.lastError = error instanceof Error ? error.message : 'Falha ao consultar cenas do Lumikit';
      logger.debug({ error: this.lastError, page: safePage }, 'Lumikit inacessível ao listar cenas');
      throw error;
    }
  }

  /**
   * Aciona uma cena específica na grade principal (`GET /services/edmx_change_scene/<página>/<cena>`).
   *
   * @param page - Índice base-0 da página.
   * @param scene - Índice da cena na página (0–15).
   * @param timeoutMs - Tempo limite da requisição em ms.
   * @returns Resposta confirmada do Lumikit.
   */
  public async changeScene(page: number, scene: number, timeoutMs = 1000): Promise<{ ok: true; response: unknown }> {
    const safePage = Math.max(0, Math.min(99, Math.trunc(page)));
    const safeScene = Math.max(0, Math.min(15, Math.trunc(scene)));
    const envelope = await fetchLumikitJson(
      this.config,
      `/services/edmx_change_scene/${safePage}/${safeScene}`,
      timeoutMs,
    );
    const response = assertLumikitActionEnvelope(envelope, `acionar página ${safePage}, cena ${safeScene}`);
    this.connected = true;
    this.lastError = undefined;
    return { ok: true, response };
  }

  /**
   * Ativa ou desativa o blackout global (`main_set_blackout_on` / `main_set_blackout_off`).
   *
   * @param enabled - Verdadeiro para ativar blackout; falso para desativar.
   * @param timeoutMs - Tempo limite da requisição em ms.
   * @returns Confirmação e novo estado do blackout.
   */
  public async setBlackout(
    enabled: boolean,
    timeoutMs = 1000,
  ): Promise<{ ok: true; blackout: boolean; response: unknown }> {
    const path = enabled ? '/services/main_set_blackout_on' : '/services/main_set_blackout_off';
    const envelope = await fetchLumikitJson(this.config, path, timeoutMs);
    const response = assertLumikitActionEnvelope(envelope, enabled ? 'ativar blackout' : 'desativar blackout');
    this.connected = true;
    this.blackout = enabled;
    this.lastError = undefined;
    return { ok: true, blackout: enabled, response };
  }

  /**
   * Executa um teste isolado de conexão contra um servidor Lumikit SHOW WebRemote.
   *
   * @param config - Parâmetros de conexão a validar.
   * @param timeoutMs - Tempo limite do teste em ms.
   * @returns Resultado indicando sucesso e status do show ou erro.
   */
  public static async testConnection(
    config: LumikitConnectionConfig,
    timeoutMs = 2000,
  ): Promise<LumikitConnectionTestResult> {
    try {
      const [envelope, scenesEnvelope] = await Promise.all([
        fetchLumikitJson(config, '/services/show_get_status', timeoutMs),
        fetchLumikitJson(config, '/services/edmx_get_scenes_status/0', timeoutMs).catch(() => null),
      ]);
      const raw = envelope.data?.[0] as LumikitRawStatus | undefined;
      if (!raw || typeof raw !== 'object') {
        return { ok: false, error: 'Resposta inesperada do Lumikit SHOW.' };
      }
      const rawScenes = Array.isArray(scenesEnvelope?.data) ? (scenesEnvelope.data as LumikitRawScene[]) : [];
      const { sceneCount, namedSceneCount } = countSceneStats(rawScenes);
      return {
        ok: true,
        showName: typeof raw.showname === 'string' ? raw.showname : '',
        locked: isLumikitFlagTrue(raw.locked),
        blackout: raw.blackout !== undefined ? isLumikitFlagTrue(raw.blackout) : undefined,
        sceneCount,
        namedSceneCount,
        activeScene: parseActiveScene(raw.activeScene) ?? undefined,
      };
    } catch (error: unknown) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : `Lumikit inacessível em ${config.host}:${config.port}`,
      };
    }
  }
}
