/**
 * @module slices/navigation/ui/components/DiagnosticsModal
 * @description Modal de Diagnóstico, Informações Técnicas e Atualizações Desktop (Tauri Updater) do Cordis.
 */

import { Activity, Cpu, Download, Monitor, Presentation, Wifi } from '@ui/components/ui/icons';
import { RefreshButton } from '@ui/components/ui/refresh-button';
import { CopyButton } from '@ui/components/ui/copy-button';
import type { ScreenState } from '@cordis/core';
import type { PptxRenderCapabilities } from '@slices/pptx/contracts/pptx-contracts';
import { usePptxCapabilitiesQuery } from '@slices/pptx/ui/queries/pptx-queries';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import type { AppUpdaterStatus } from '../hooks/useAppUpdater';

interface UpdaterControls {
  isDesktopApp: boolean;
  status: AppUpdaterStatus;
  availableVersion: string | null;
  progressPercent: number | null;
  errorMessage: string | null;
  checkForUpdates: () => Promise<void>;
  installUpdate: () => Promise<void>;
}

interface DiagnosticsModalProps {
  isOpen: boolean;
  isConnected: boolean;
  state: ScreenState;
  updater?: UpdaterControls;
  onClose: () => void;
}

declare const __APP_VERSION__: string | undefined;

const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

const PPTX_ENGINE_LABELS: Record<PptxRenderCapabilities['preferredEngine'], string> = {
  powerpoint_com: 'PowerPoint COM (Alta Fidelidade)',
  libreoffice_pdf: 'LibreOffice Headless',
  pdfjs_client: 'PDF.js (Cliente)',
  text_fallback: 'Indisponível — Modo Texto',
};

const UPDATER_STATUS = {
  CHECKING: 'checking',
  AVAILABLE: 'available',
  UP_TO_DATE: 'up-to-date',
  DOWNLOADING: 'downloading',
  ERROR: 'error',
} as const;

function resolveEngineLabel(capabilities: PptxRenderCapabilities | undefined, isPending: boolean): string {
  if (isPending) return 'Verificando...';
  if (!capabilities) return 'Não consultado';
  return PPTX_ENGINE_LABELS[capabilities.preferredEngine];
}

function UpdaterSection({ updater }: { updater?: UpdaterControls }) {
  if (!updater || !updater.isDesktopApp) return null;
  const isBusy = updater.status === UPDATER_STATUS.CHECKING || updater.status === UPDATER_STATUS.DOWNLOADING;

  return (
    <Surface border="top" padding="t-md" gap="xs" className="flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
          <Download className="h-3.5 w-3.5" />
          Atualizações (GitHub Releases)
        </span>
        {updater.status === UPDATER_STATUS.UP_TO_DATE && (
          <Badge variant="positive" size="xs">
            Atualizado
          </Badge>
        )}
        {updater.status === UPDATER_STATUS.AVAILABLE && (
          <span className="text-caption font-medium text-live-foreground">
            {updater.availableVersion
              ? `Atualização disponível (v${updater.availableVersion})`
              : 'Atualização disponível'}
          </span>
        )}
      </div>

      {updater.status === UPDATER_STATUS.ERROR && updater.errorMessage && (
        <span className="text-caption break-words text-destructive-foreground">{updater.errorMessage}</span>
      )}

      <div className="flex items-center gap-2 pt-1">
        <RefreshButton
          size="xs"
          variant="secondary"
          disabled={isBusy}
          isLoading={updater.status === UPDATER_STATUS.CHECKING}
          iconClassName="h-3 w-3"
          onClick={() => void updater.checkForUpdates()}
        >
          <span>{updater.status === UPDATER_STATUS.CHECKING ? 'Verificando...' : 'Verificar Atualizações'}</span>
        </RefreshButton>

        {(updater.status === UPDATER_STATUS.AVAILABLE || updater.status === UPDATER_STATUS.DOWNLOADING) && (
          <Button size="xs" variant="default" disabled={isBusy} onClick={() => void updater.installUpdate()}>
            <Download className="h-3 w-3" />
            <span>
              {updater.status === UPDATER_STATUS.DOWNLOADING
                ? `Baixando ${updater.progressPercent ?? 0}%`
                : 'Atualizar agora'}
            </span>
          </Button>
        )}
      </div>
    </Surface>
  );
}

/**
 * Modal de diagnóstico técnico e status de infraestrutura do Cordis.
 */
export function DiagnosticsModal({ isOpen, isConnected, state, updater, onClose }: DiagnosticsModalProps) {
  const { data: pptxCapabilities, isPending: isCheckingPptx } = usePptxCapabilitiesQuery(isOpen);
  const engineLabel = resolveEngineLabel(pptxCapabilities, isCheckingPptx);
  const diagnosticsSummary = [
    `Cordis Studio v${APP_VERSION}`,
    `Conexão: ${isConnected ? 'Online' : 'Reconectando'}`,
    `Modo: ${state.mode} (v${state.version})`,
    `Slide: ${state.foreground.slideIndex + 1}/${Math.max(state.foreground.totalSlides, 1)}`,
    `Renderizador PPTX: ${engineLabel}`,
  ].join('\n');

  const invokeDesktopTool = async (command: 'open_logs_folder' | 'open_devtools') => {
    const internals = (window as unknown as { __TAURI_INTERNALS__?: { invoke?: (cmd: string) => Promise<unknown> } })
      .__TAURI_INTERNALS__;
    if (internals?.invoke) {
      await internals.invoke(command).catch(() => {});
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" testId="diagnostics-modal">
      <ModalHeader
        icon={<Activity className="h-4 w-4" />}
        title="Diagnóstico & Sobre o Cordis"
        onClose={onClose}
        closeTitle="Fechar diagnóstico"
      />

      <ModalBody padding="lg">
        <div className="flex flex-col gap-5 text-xs">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-4 py-1">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Wifi className="h-3.5 w-3.5 shrink-0" />
                Serviço Local
              </span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {isConnected ? 'Conectado' : 'Reconectando...'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Cpu className="h-3.5 w-3.5 shrink-0" />
                Estado de Projeção
              </span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                Revisão #{state.version} • &lt;1ms
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Monitor className="h-3.5 w-3.5 shrink-0" />
                Modo de Saída Atual
              </span>
              <span className="font-mono tabular-nums text-foreground-secondary">
                {state.mode} • Slide {state.foreground.slideIndex + 1}/{Math.max(state.foreground.totalSlides, 1)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Presentation className="h-3.5 w-3.5 shrink-0" />
                Renderizador PPTX
              </span>
              <span className="text-right font-mono tabular-nums text-foreground-secondary">{engineLabel}</span>
            </div>
          </div>

          <UpdaterSection updater={updater} />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-caption text-subtle-foreground">
            <span>Cordis v{APP_VERSION}</span>
            <div className="flex items-center gap-1.5">
              {updater?.isDesktopApp && (
                <>
                  <Button size="xs" variant="ghost" onClick={() => void invokeDesktopTool('open_logs_folder')}>
                    Abrir pasta de logs
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => void invokeDesktopTool('open_devtools')}>
                    Inspecionar
                  </Button>
                </>
              )}
              <CopyButton value={diagnosticsSummary} label="Copiar Diagnóstico" copiedLabel="Copiado" size="xs" />
            </div>
          </div>
        </div>
      </ModalBody>
    </Modal>
  );
}
