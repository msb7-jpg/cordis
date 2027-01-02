/**
 * @module ui/operator/components/PptxFallbackBanner
 * @description Banner amigável para apresentações em modo texto com link direto para o LibreOffice e passo a passo.
 */

import { useSyncExternalStore } from 'react';
import { useSignal } from '@preact/signals-react';
import { AlertTriangle, ExternalLink, HelpCircle, RefreshCw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import { openExternalUrl } from '@ui/core/platform/open-external-url';
import { pptxRenderProgressStore } from '@slices/pptx/ui/store/pptx-render-progress-store';
import type { WorkspaceItem } from '../utils/operator-projection-helpers';

const LIBREOFFICE_DOWNLOAD_URL = 'https://www.libreoffice.org/download/download-libreoffice/';
const POWERPOINT_DOWNLOAD_URL = 'https://www.microsoft.com/pt-br/microsoft-365/powerpoint';

/**
 * Propriedades do banner de aviso de fallback PPTX.
 */
interface PptxFallbackBannerProps {
  pptxItem: Extract<WorkspaceItem, { type: 'PPTX' }>;
  isRerendering: boolean;
  rerenderError: string | null;
  onRerender: () => void;
  onDismissError: () => void;
}

/**
 * Renderiza aviso não técnico de fallback de texto com ação de download, ajuda guiada e re-renderização.
 */
export function PptxFallbackBanner({
  pptxItem,
  isRerendering,
  rerenderError,
  onRerender,
  onDismissError,
}: PptxFallbackBannerProps) {
  const isHelpOpen = useSignal(false);
  const renderProgress = useSyncExternalStore(pptxRenderProgressStore.subscribe, pptxRenderProgressStore.getSnapshot);
  const isBusyRendering = isRerendering || renderProgress.status === 'rendering';
  const isFallbackDeck = pptxItem.renderEngine === 'text_fallback';
  if (!isFallbackDeck && !rerenderError) return null;

  return (
    <>
      {isFallbackDeck && (
        <Surface
          tone="warning"
          border="warning"
          radius="lg"
          padding="bar-sm"
          gap="sm"
          textSize="caption"
          className="flex flex-wrap items-center justify-between"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning-foreground" aria-hidden="true" />
            <span className="min-w-0 truncate">
              Sem miniaturas. Instale o PowerPoint ou LibreOffice para exibir os slides originais.
            </span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                isHelpOpen.value = true;
              }}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Como resolver</span>
            </Button>
            {pptxItem.deckId && (
              <Button variant="warning" size="sm" disabled={isBusyRendering} onClick={onRerender}>
                <RefreshCw className={isBusyRendering ? 'h-3 w-3 animate-spin' : 'h-3 w-3'} />
                <span>{isBusyRendering ? 'Renderizando...' : 'Re-renderizar'}</span>
              </Button>
            )}
          </div>
        </Surface>
      )}

      {rerenderError && (
        <Surface
          tone="destructive"
          border="destructive"
          radius="lg"
          padding="bar-sm"
          gap="sm"
          textSize="caption"
          className="flex items-center justify-between"
        >
          <span>{rerenderError}</span>
          <Button variant="ghost" size="xs" onClick={onDismissError}>
            Fechar
          </Button>
        </Surface>
      )}

      <Modal
        isOpen={isHelpOpen.value}
        onClose={() => {
          isHelpOpen.value = false;
        }}
        size="md"
        testId="pptx-fallback-help-modal"
      >
        <ModalHeader
          icon={<HelpCircle className="h-4 w-4" />}
          title="Como ativar miniaturas fiéis de PPTX"
          onClose={() => {
            isHelpOpen.value = false;
          }}
        />
        <ModalBody padding="lg">
          <div className="flex flex-col gap-3 text-xs text-foreground-soft">
            <p>
              O Cordis já extraiu todo o texto dos slides para projeção imediata usando o tema configurado. Para gerar
              as imagens idênticas ao PowerPoint original:
            </p>
            <ol className="flex list-decimal flex-col gap-2 pl-5">
              <li>Instale o Microsoft PowerPoint ou o LibreOffice (gratuito) neste computador.</li>
              <li>Volte ao Cordis e clique em Re-renderizar (ou use o menu de lote na aba Arquivos).</li>
              <li>Se preferir, exporte a apresentação como PDF antes de importar no Cordis.</li>
            </ol>
          </div>
        </ModalBody>
        <ModalFooter className="justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void openExternalUrl(LIBREOFFICE_DOWNLOAD_URL)}>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>LibreOffice (Gratuito)</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void openExternalUrl(POWERPOINT_DOWNLOAD_URL)}>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>Microsoft PowerPoint</span>
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              isHelpOpen.value = false;
            }}
          >
            Entendi
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
