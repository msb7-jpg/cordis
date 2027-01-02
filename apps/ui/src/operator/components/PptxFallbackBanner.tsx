/**
 * @module ui/operator/components/PptxFallbackBanner
 * @description Banner amigável para apresentações em modo texto com link direto para o LibreOffice e passo a passo.
 */

import { useSignal } from '@preact/signals-react';
import { AlertTriangle, ExternalLink, HelpCircle, RefreshCw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import { openExternalUrl } from '@ui/core/platform/open-external-url';
import type { WorkspaceItem } from '../hooks/operator-projection-helpers';

const LIBREOFFICE_DOWNLOAD_URL = 'https://www.libreoffice.org/download/download-libreoffice/';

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
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-foreground" aria-hidden="true" />
            <span className="min-w-0">
              Os textos desta apresentação já podem ser projetados normalmente. Para exibir as miniaturas e a arte
              original dos slides, instale o LibreOffice gratuito ou exporte o arquivo como PDF.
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
            <Button variant="secondary" size="sm" onClick={() => void openExternalUrl(LIBREOFFICE_DOWNLOAD_URL)}>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>Baixar LibreOffice</span>
            </Button>
            {pptxItem.deckId && (
              <Button variant="warning" size="sm" disabled={isRerendering} onClick={onRerender}>
                <RefreshCw className={isRerendering ? 'h-3 w-3 animate-spin' : 'h-3 w-3'} />
                <span>Re-renderizar</span>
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
          <Button variant="secondary" size="sm" onClick={() => void openExternalUrl(LIBREOFFICE_DOWNLOAD_URL)}>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span>Baixar LibreOffice</span>
          </Button>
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
