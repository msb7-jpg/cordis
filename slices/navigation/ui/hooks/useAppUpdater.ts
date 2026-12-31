/**
 * @module slices/navigation/ui/hooks/useAppUpdater
 * @description Controlador do Tauri Updater para verificar, baixar e instalar atualizações do Cordis via GitHub Releases.
 */

import { useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import type { DownloadEvent, Update } from '@tauri-apps/plugin-updater';
import { formatUnknownError, reportClientLog } from '@ui/core/platform/client-log';

/**
 * Estado do fluxo de verificação e instalação de atualização desktop.
 */
export type AppUpdaterStatus = 'idle' | 'checking' | 'available' | 'up-to-date' | 'downloading' | 'error';

const UPDATER_EVENT = {
  STARTED: 'Started',
  PROGRESS: 'Progress',
  FINISHED: 'Finished',
} as const;

interface TauriInternalsWindow {
  __TAURI_INTERNALS__?: {
    invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
  };
}

/**
 * Verifica se a aplicação está rodando dentro da casca desktop Tauri v2.
 *
 * @returns Verdadeiro quando o bridge interno do Tauri está presente.
 */
export function isTauriDesktopRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as unknown as TauriInternalsWindow).__TAURI_INTERNALS__);
}

async function prepareDaemonForUpdate(): Promise<void> {
  const internals = (window as unknown as TauriInternalsWindow).__TAURI_INTERNALS__;
  if (internals?.invoke) {
    await internals.invoke('prepare_app_update');
  }
}

/**
 * Operações mínimas de um pacote `Update` necessárias para baixar e instalar uma atualização.
 */
interface UpdatePackageActions {
  /** Baixa o pacote de atualização emitindo eventos de progresso. */
  download: (onEvent?: (event: DownloadEvent) => void) => Promise<void>;
  /** Executa o instalador do pacote previamente baixado. */
  install: () => Promise<void>;
}

/**
 * Baixa a atualização enquanto o daemon local permanece ativo, encerra o daemon
 * apenas após o download concluir e então aciona a instalação.
 *
 * @param update - Pacote retornado por `check()` do Tauri Updater.
 * @param onEvent - Callback de progresso do download.
 * @param prepareDaemon - Função que solicita o encerramento síncrono do daemon local.
 */
export async function runUpdateInstallSequence(
  update: UpdatePackageActions,
  onEvent: (event: DownloadEvent) => void,
  prepareDaemon: () => Promise<void>,
): Promise<void> {
  await update.download(onEvent);
  await prepareDaemon();
  await update.install();
}

/**
 * Gerencia verificação silenciosa ao iniciar (em desktop Tauri), verificação manual e instalação via NSIS.
 *
 * @returns Estado do updater e handlers para o topo e modal de diagnóstico.
 */
export function useAppUpdater() {
  const isDesktopApp = isTauriDesktopRuntime();
  const status = useSignal<AppUpdaterStatus>('idle');
  const availableVersion = useSignal<string | null>(null);
  const releaseNotes = useSignal<string | null>(null);
  const progressPercent = useSignal<number | null>(null);
  const errorMessage = useSignal<string | null>(null);
  const pendingUpdateRef = useRef<Update | null>(null);
  const totalBytesRef = useRef(0);
  const downloadedBytesRef = useRef(0);

  const checkForUpdates = async (silent = false) => {
    if (!isDesktopApp) return;
    if (!silent) status.value = 'checking';
    errorMessage.value = null;

    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      const update = await check();
      if (update) {
        pendingUpdateRef.current = update;
        availableVersion.value = update.version;
        releaseNotes.value = update.body ?? null;
        status.value = 'available';
      } else {
        pendingUpdateRef.current = null;
        availableVersion.value = null;
        status.value = silent ? 'idle' : 'up-to-date';
      }
    } catch (error: unknown) {
      const message = formatUnknownError(error, 'Falha ao consultar atualizações');
      reportClientLog('error', 'app-updater', message, { phase: 'check', silent });
      if (silent) {
        status.value = 'idle';
        return;
      }
      status.value = 'error';
      errorMessage.value = message;
    }
  };

  useEffect(() => {
    if (!isDesktopApp) return;
    const timer = setTimeout(() => {
      void checkForUpdates(true);
    }, 3500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDesktopApp]);

  const handleDownloadEvent = (event: DownloadEvent) => {
    if (event.event === UPDATER_EVENT.STARTED) {
      totalBytesRef.current = event.data.contentLength ?? 0;
      downloadedBytesRef.current = 0;
      progressPercent.value = 0;
    } else if (event.event === UPDATER_EVENT.PROGRESS) {
      downloadedBytesRef.current += event.data.chunkLength;
      if (totalBytesRef.current > 0) {
        progressPercent.value = Math.min(100, Math.round((downloadedBytesRef.current / totalBytesRef.current) * 100));
      }
    } else if (event.event === UPDATER_EVENT.FINISHED) {
      progressPercent.value = 100;
    }
  };

  const installUpdate = async () => {
    const update = pendingUpdateRef.current;
    if (!isDesktopApp || !update) return;
    status.value = 'downloading';
    progressPercent.value = 0;
    errorMessage.value = null;
    try {
      await runUpdateInstallSequence(update, handleDownloadEvent, prepareDaemonForUpdate);
    } catch (error: unknown) {
      const message = formatUnknownError(error, 'Falha ao baixar ou instalar atualização');
      reportClientLog('error', 'app-updater', message, {
        phase: 'install',
        targetVersion: pendingUpdateRef.current?.version ?? null,
      });
      status.value = 'error';
      errorMessage.value = message;
    }
  };

  return {
    isDesktopApp,
    status: status.value,
    availableVersion: availableVersion.value,
    releaseNotes: releaseNotes.value,
    progressPercent: progressPercent.value,
    errorMessage: errorMessage.value,
    checkForUpdates: () => checkForUpdates(false),
    installUpdate,
  };
}
