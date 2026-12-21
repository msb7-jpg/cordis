/**
 * @module slices/navigation/ui/components/DiagnosticsModal
 * @description Modal de Diagnóstico e Informações Técnicas do Sistema (telemetria da FSM, IPC, conexões e motor PPTX).
 */

import { useSignal } from '@preact/signals-react';
import { Activity, Check, Copy, Cpu, Wifi, Monitor, Presentation } from 'lucide-react';
import type { ScreenState } from '@lumen/core';
import type { PptxRenderCapabilities } from '@slices/pptx/contracts/pptx-contracts';
import { usePptxCapabilitiesQuery } from '@slices/pptx/ui/queries/pptx-queries';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';

/**
 * Propriedades do modal de diagnóstico técnico do sistema.
 */
interface DiagnosticsModalProps {
  isOpen: boolean;
  isConnected: boolean;
  state: ScreenState;
  onClose: () => void;
}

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

/**
 * Modal de diagnóstico técnico e status de infraestrutura do LumenLite.
 */
export function DiagnosticsModal({ isOpen, isConnected, state, onClose }: DiagnosticsModalProps) {
  const { data: pptxCapabilities, isPending: isCheckingPptx } = usePptxCapabilitiesQuery(isOpen);
  const copied = useSignal(false);
  const engineLabel = resolveEngineLabel(pptxCapabilities, isCheckingPptx);

  const handleCopyDiagnostics = async () => {
    const summary = [
      `LumenLite Studio v1.4.0`,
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

          <Surface
            border="top"
            padding="t-md"
            textSize="caption"
            textTone="muted"
            className="mt-1 flex items-center justify-between"
          >
            <span>LumenLite v1.4.0</span>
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
