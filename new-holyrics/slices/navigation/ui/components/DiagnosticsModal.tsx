/**
 * @module slices/navigation/ui/components/DiagnosticsModal
 * @description Modal de Diagnóstico, Informações Técnicas e Atualizações Desktop (Tauri Updater) do LumenLite.
 */

import { useSignal } from '@preact/signals-react';
import { Activity, Check, Copy, Cpu, Download, Monitor, Presentation, RefreshCw, Wifi } from 'lucide-react';
import type { ScreenState } from '@lumen/core';
import type { PptxRenderCapabilities } from '@slices/pptx/contracts/pptx-contracts';
import { usePptxCapabilitiesQuery } from '@slices/pptx/ui/queries/pptx-queries';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import type { AppUpdaterStatus } from '../hooks/useAppUpdater';

/**
 * Estado e ações do updater passados ao modal de diagnóstico.
 */
interface UpdaterControls {
  isDesktopApp: boolean;
  status: AppUpdaterStatus;
  availableVersion: string | null;
  progressPercent: number | null;
  errorMessage: string | null;
  checkForUpdates: () => Promise<void>;
  installUpdate: () => Promise<void>;
}

/**
 * Propriedades do modal de diagnóstico técnico do sistema.
 */
interface DiagnosticsModalProps {
  isOpen: boolean;
  isConnected: boolean;
  state: ScreenState;
  updater?: UpdaterControls;
  onClose: () => void;
}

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
    <Card variant="default" padding="sm" gap="xs" className="flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
          <Download className="h-3.5 w-3.5 text-muted-foreground" />
          Atualizações (GitHub Releases)
        </span>
        {updater.status === UPDATER_STATUS.UP_TO_DATE && (
          <Badge variant="positive" size="xs">
            Atualizado
          </Badge>
        )}
        {updater.status === UPDATER_STATUS.AVAILABLE && updater.availableVersion && (
          <Badge variant="positive" size="xs">
            v{updater.availableVersion} disponível
          </Badge>
        )}
      </div>

      {updater.status === UPDATER_STATUS.ERROR && updater.errorMessage && (
        <span className="text-caption text-destructive-foreground">{updater.errorMessage}</span>
      )}

      <div className="flex items-center gap-2 pt-1">
        <Button size="xs" variant="secondary" disabled={isBusy} onClick={() => void updater.checkForUpdates()}>
          <RefreshCw className="h-3 w-3" />
          <span>{updater.status === UPDATER_STATUS.CHECKING ? 'Verificando...' : 'Verificar Atualizações'}</span>
        </Button>

        {(updater.status === UPDATER_STATUS.AVAILABLE || updater.status === UPDATER_STATUS.DOWNLOADING) && (
          <Button size="xs" variant="default" disabled={isBusy} onClick={() => void updater.installUpdate()}>
            <Download className="h-3 w-3" />
            <span>
              {updater.status === UPDATER_STATUS.DOWNLOADING
                ? `Baixando ${updater.progressPercent ?? 0}%`
                : `Atualizar para v${updater.availableVersion}`}
            </span>
          </Button>
        )}
      </div>
    </Card>
  );
}

/**
 * Modal de diagnóstico técnico e status de infraestrutura do LumenLite.
 */
export function DiagnosticsModal({ isOpen, isConnected, state, updater, onClose }: DiagnosticsModalProps) {
  const { data: pptxCapabilities, isPending: isCheckingPptx } = usePptxCapabilitiesQuery(isOpen);
  const copied = useSignal(false);
  const engineLabel = resolveEngineLabel(pptxCapabilities, isCheckingPptx);

  const handleCopyDiagnostics = async () => {
    const summary = [
      `LumenLite Studio v1.0.0`,
      `Conexão: ${isConnected ? 'Online' : 'Reconectando'}`,
      `Modo: ${state.mode} (v${state.version})`,
      `Slide: ${state.foreground.slideIndex + 1}/${Math.max(state.foreground.totalSlides, 1)}`,
      `Renderizador PPTX: ${engineLabel}`,
    ].join('\n');
    await navigator.clipboard.writeText(summary);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" testId="diagnostics-modal">
      <ModalHeader
        icon={<Activity className="h-4 w-4" strokeWidth={1.75} />}
        title="Diagnóstico & Sobre o LumenLite"
        onClose={onClose}
        closeTitle="Fechar diagnóstico"
      />

      <ModalBody padding="lg">
        <div className="flex flex-col gap-3 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <Card variant="default" padding="sm" gap="xs" className="flex flex-col">
              <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
                <Wifi className="h-3.5 w-3.5 text-live-foreground" />
                Serviço Local
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                {isConnected ? 'Online (WebSocket Ativo)' : 'Reconectando...'}
              </span>
            </Card>

            <Card variant="default" padding="sm" gap="xs" className="flex flex-col">
              <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
                <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
                Estado de Projeção
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                Revisão #{state.version} • &lt;1ms
              </span>
            </Card>
          </div>

          <Card variant="default" padding="sm" gap="xs" className="flex flex-col">
            <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
              <Monitor className="h-3.5 w-3.5 text-muted-foreground" />
              Modo de Saída Atual
            </span>
            <span className="font-mono text-xs tabular-nums text-foreground-secondary">
              Modo: {state.mode} | Slide: {state.foreground.slideIndex + 1}/{Math.max(state.foreground.totalSlides, 1)}
            </span>
          </Card>

          <Card variant="default" padding="sm" gap="xs" className="flex flex-col">
            <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
              <Presentation className="h-3.5 w-3.5 text-muted-foreground" />
              Renderizador PPTX
            </span>
            <span className="font-mono text-xs tabular-nums text-foreground-secondary">{engineLabel}</span>
          </Card>

          <UpdaterSection updater={updater} />

          <Surface
            border="top"
            padding="t-md"
            textSize="caption"
            textTone="muted"
            className="mt-1 flex items-center justify-between"
          >
            <span>LumenLite v1.0.0</span>
            <Button variant="secondary" size="xs" onClick={() => void handleCopyDiagnostics()}>
              {copied.value ? <Check className="h-3 w-3 text-live-foreground" /> : <Copy className="h-3 w-3" />}
              <span>{copied.value ? 'Copiado' : 'Copiar Diagnóstico'}</span>
            </Button>
          </Surface>
        </div>
      </ModalBody>
    </Modal>
  );
}
