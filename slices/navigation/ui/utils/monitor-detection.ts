/**
 * @module slices/navigation/ui/hooks/monitor-detection
 * @description Utilitários de detecção de monitores físicos (Tauri nativo e Window Management API).
 */

/**
 * Metadados de um monitor físico detectado para projeção HDMI ou retorno.
 */
export interface MonitorDeviceInfo {
  id: string;
  label: string;
  width: number;
  height: number;
  isPrimary: boolean;
  posX?: number;
  posY?: number;
}

interface ScreenDetailedLike {
  label?: string;
  width: number;
  height: number;
  left?: number;
  top?: number;
  isPrimary?: boolean;
}

interface WindowManagementDetails {
  screens: ScreenDetailedLike[];
}

/**
 * Verifica se a aplicação está rodando dentro do runtime nativo Tauri.
 *
 * @returns Verdadeiro quando `__TAURI_INTERNALS__` está presente na janela.
 */
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/**
 * Constrói um monitor primário de fallback a partir de `window.screen`.
 *
 * @returns Lista contendo apenas o monitor primário atual.
 */
export function buildPrimaryMonitorFallback(): MonitorDeviceInfo[] {
  const width = typeof window !== 'undefined' ? window.screen.width || 1920 : 1920;
  const height = typeof window !== 'undefined' ? window.screen.height || 1080 : 1080;
  return [
    {
      id: 'primary-display',
      label: `Monitor 1 (${width}×${height})`,
      width,
      height,
      isPrimary: true,
      posX: 0,
      posY: 0,
    },
  ];
}

function formatNativeMonitorLabel(name: string | null, idx: number): string {
  if (idx === 0) {
    return `Monitor 1 (${name || 'Principal'})`;
  }
  return `Saída ${idx + 1} (${name || 'HDMI'})`;
}

function formatBrowserScreenLabel(screenItem: ScreenDetailedLike, idx: number): string {
  if (screenItem.label) return screenItem.label;
  if (screenItem.isPrimary) return `Monitor ${idx + 1} (Principal)`;
  return `Saída ${idx + 1} (${screenItem.width}×${screenItem.height})`;
}

/**
 * Gera um identificador estável para um monitor nativo do Tauri.
 *
 * @param name - Nome reportado pelo SO (ou `null`).
 * @param idx - Índice na lista retornada por `availableMonitors()`.
 * @returns Identificador consistente para seleção e persistência.
 */
export function resolveTauriMonitorId(name: string | null, idx: number): string {
  return name || `display-${idx}`;
}

interface NativeMonitorEdidInfo {
  connector: string;
  friendlyName: string;
}

async function fetchTauriMonitorEdidNames(): Promise<NativeMonitorEdidInfo[]> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const result = await invoke<NativeMonitorEdidInfo[]>('list_monitor_names');
    return Array.isArray(result) ? result : [];
  } catch (error) {
    console.warn('[monitor-detection] Fallback sem nomes EDID nativos:', error);
    return [];
  }
}

function resolveFriendlyMonitorLabel(
  nativeName: string | null,
  idx: number,
  edidNames: NativeMonitorEdidInfo[],
): string {
  const normalizedName = (nativeName ?? '').toLowerCase();
  const matched = edidNames.find(
    entry =>
      entry.friendlyName.trim().length > 0 &&
      (normalizedName.includes(entry.connector.toLowerCase()) ||
        entry.connector.toLowerCase().includes(normalizedName)),
  );
  const displayName = matched?.friendlyName.trim() || nativeName;
  return formatNativeMonitorLabel(displayName, idx);
}

async function detectTauriMonitors(): Promise<MonitorDeviceInfo[]> {
  try {
    const { availableMonitors } = await import('@tauri-apps/api/window');
    const [nativeList, edidNames] = await Promise.all([availableMonitors(), fetchTauriMonitorEdidNames()]);
    if (nativeList.length === 0) {
      return buildPrimaryMonitorFallback();
    }
    return nativeList.map((monitorItem, idx) => ({
      id: resolveTauriMonitorId(monitorItem.name, idx),
      label: resolveFriendlyMonitorLabel(monitorItem.name, idx, edidNames),
      width: monitorItem.size.width,
      height: monitorItem.size.height,
      isPrimary: idx === 0,
      posX: monitorItem.position.x,
      posY: monitorItem.position.y,
    }));
  } catch (error) {
    console.error('[monitor-detection] Falha ao listar monitores Tauri:', error);
    return buildPrimaryMonitorFallback();
  }
}

async function hasWindowManagementPermission(requestPermission: boolean): Promise<boolean> {
  if (requestPermission) return true;
  if (!navigator.permissions?.query) return false;
  const perm = await navigator.permissions.query({
    name: 'window-management' as PermissionName,
  });
  return perm.state === 'granted';
}

function mapBrowserScreens(screens: ScreenDetailedLike[]): MonitorDeviceInfo[] {
  return screens.map((screenItem, idx) => ({
    id: `screen-${idx}-${screenItem.width}x${screenItem.height}`,
    label: formatBrowserScreenLabel(screenItem, idx),
    width: screenItem.width,
    height: screenItem.height,
    isPrimary: Boolean(screenItem.isPrimary ?? idx === 0),
    posX: screenItem.left ?? 0,
    posY: screenItem.top ?? 0,
  }));
}

async function detectBrowserMonitors(requestPermission: boolean): Promise<MonitorDeviceInfo[]> {
  if (typeof window === 'undefined') {
    return buildPrimaryMonitorFallback();
  }

  const winWithScreenApi = window as unknown as {
    getScreenDetails?: () => Promise<WindowManagementDetails>;
  };
  if (typeof winWithScreenApi.getScreenDetails !== 'function') {
    return buildPrimaryMonitorFallback();
  }

  try {
    const allowed = await hasWindowManagementPermission(requestPermission);
    if (!allowed) {
      return buildPrimaryMonitorFallback();
    }
    const details = await winWithScreenApi.getScreenDetails();
    if (!Array.isArray(details.screens) || details.screens.length === 0) {
      return buildPrimaryMonitorFallback();
    }
    return mapBrowserScreens(details.screens);
  } catch (error) {
    console.error('[monitor-detection] Falha ao consultar monitores do navegador:', error);
    return buildPrimaryMonitorFallback();
  }
}

/**
 * Consulta os monitores conectados via API nativa Tauri ou Window Management API do navegador.
 *
 * @param requestPermission - Quando verdadeiro, solicita permissão `window-management` em gesto do usuário.
 * @returns Lista de monitores detectados ou fallback primário.
 */
export async function detectAvailableMonitors(requestPermission = false): Promise<MonitorDeviceInfo[]> {
  if (isTauriRuntime()) {
    return detectTauriMonitors();
  }
  return detectBrowserMonitors(requestPermission);
}
