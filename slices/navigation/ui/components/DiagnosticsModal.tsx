/**
 * @module slices/navigation/ui/components/DiagnosticsModal
 * @description Modal de Diagnóstico, Informações Técnicas e Atualizações Desktop (Tauri Updater) do Cordis.
 */

import { useQuery } from '@tanstack/react-query';
import { Activity, Cpu, FolderOpen, Monitor, Presentation, Terminal, Wifi } from '@ui/components/ui/icons';
import { CopyButton } from '@ui/components/ui/copy-button';
import type { ScreenState } from '@cordis/core';
import type { PptxRenderCapabilities } from '@slices/pptx/contracts/pptx-contracts';
import { usePptxCapabilitiesQuery } from '@slices/pptx/ui/queries/pptx-queries';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { toast } from '@ui/components/ui/sonner';
import { DiagnosticsUpdaterSection, type DiagnosticsUpdaterSectionProps } from './DiagnosticsUpdaterSection';

interface DiagnosticsModalProps {
  isOpen: boolean;
  isConnected: boolean;
  state: ScreenState;
  updater?: DiagnosticsUpdaterSectionProps['updater'];
  onClose: () => void;
}

interface TauriInternalsWindow {
  __TAURI_INTERNALS__?: {
    invoke?: <TResult = unknown>(cmd: string) => Promise<TResult>;
  };
}

declare const __APP_VERSION__: string | undefined;

const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

const PPTX_ENGINE_LABELS: Record<PptxRenderCapabilities['preferredEngine'], string> = {
  powerpoint_com: 'PowerPoint COM (Alta Fidelidade)',
  libreoffice_pdf: 'LibreOffice Headless',
  pdfjs_client: 'PDF.js (Cliente)',
  text_fallback: 'Indisponível — Modo Texto',
};

function resolveEngineLabel(capabilities: PptxRenderCapabilities | undefined, isPending: boolean): string {
  if (isPending) return 'Verificando...';
  if (!capabilities) return 'Não consultado';
  return PPTX_ENGINE_LABELS[capabilities.preferredEngine];
}

function getTauriInvoke() {
  return (window as unknown as TauriInternalsWindow).__TAURI_INTERNALS__?.invoke;
}

/**
 * Modal de diagnóstico técnico e status de infraestrutura do Cordis.
 */
export function DiagnosticsModal({ isOpen, isConnected, state, updater, onClose }: DiagnosticsModalProps) {
  const { data: pptxCapabilities, isPending: isCheckingPptx } = usePptxCapabilitiesQuery(isOpen);
  const isDesktopApp = Boolean(updater?.isDesktopApp);

  const { data: isDevtoolsAvailable = true } = useQuery({
    queryKey: ['desktop', 'is-devtools-available'],
    enabled: isOpen && isDesktopApp,
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: async () => {
      const invoke = getTauriInvoke();
      if (!invoke) return false;
      try {
        return Boolean(await invoke<boolean>('is_devtools_available'));
      } catch {
        return false;
      }
    },
  });

  const engineLabel = resolveEngineLabel(pptxCapabilities, isCheckingPptx);
  const diagnosticsSummary = [
    `Cordis Studio v${APP_VERSION}`,
    `Conexão: ${isConnected ? 'Online' : 'Reconectando'}`,
    `Modo: ${state.mode} (v${state.version})`,
    `Slide: ${state.foreground.slideIndex + 1}/${Math.max(state.foreground.totalSlides, 1)}`,
    `Renderizador PPTX: ${engineLabel}`,
  ].join('\n');

  const invokeDesktopTool = async (command: 'open_logs_folder' | 'open_devtools') => {
    const invoke = getTauriInvoke();
    if (!invoke) {
      toast.error('Ação indisponível', {
        description: 'Este recurso requer o aplicativo desktop do Cordis.',
      });
      return;
    }
    try {
      await invoke(command);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      toast.error('Falha ao executar ação de diagnóstico', { description: message });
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

          <DiagnosticsUpdaterSection updater={updater} />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-caption text-subtle-foreground">
            <span>Cordis v{APP_VERSION}</span>
            <div className="flex items-center gap-1.5">
              {isDesktopApp && (
                <>
                  <Button size="xs" variant="ghost" onClick={() => void invokeDesktopTool('open_logs_folder')}>
                    <FolderOpen className="h-3 w-3 shrink-0" />
                    <span>Abrir pasta de logs</span>
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={!isDevtoolsAvailable}
                    title={
                      isDevtoolsAvailable
                        ? 'Abrir ferramentas de desenvolvedor'
                        : 'DevTools indisponível nesta build de produção'
                    }
                    onClick={() => void invokeDesktopTool('open_devtools')}
                  >
                    <Terminal className="h-3 w-3 shrink-0" />
                    <span>Inspecionar</span>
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
