/**
 * @module slices/holyrics-import/ui/components/HolyricsImportModal
 * @description Modal Slate Pro Studio para importação guiada e transparente de configurações e dados do Holyrics.
 */

import { ArrowLeft, Loader2 } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Checkbox } from '@ui/components/ui/checkbox';
import { Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { useHolyricsImportController } from '../hooks/useHolyricsImportController';
import { HolyricsResultStep } from './HolyricsResultStep';
import { HolyricsReviewStep } from './HolyricsReviewStep';
import { HolyricsSourceStep } from './HolyricsSourceStep';

/**
 * Propriedades do modal de importação do Holyrics.
 */
interface HolyricsImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function ReviewFooterActions({
  isBusy,
  overwriteExisting,
  selectedCount,
  errorMessage,
  onBack,
  onToggleOverwrite,
  onApply,
}: {
  isBusy: boolean;
  overwriteExisting: boolean;
  selectedCount: number;
  errorMessage: string | null;
  onBack: () => void;
  onToggleOverwrite: (checked: boolean) => void;
  onApply: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="default" disabled={isBusy} onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Voltar</span>
        </Button>
        <div className="flex items-center gap-2">
          <Checkbox
            id="holyrics-overwrite"
            checked={overwriteExisting}
            onChange={event => onToggleOverwrite(event.target.checked)}
          />
          <Label htmlFor="holyrics-overwrite" size="xs" className="cursor-pointer">
            Sobrescrever músicas existentes
          </Label>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {errorMessage && <span className="text-caption text-destructive-foreground">{errorMessage}</span>}
        <Button variant="default" size="default" disabled={isBusy || selectedCount === 0} onClick={onApply}>
          {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>Importar Selecionados ({selectedCount})</span>
        </Button>
      </div>
    </>
  );
}

function ModalActiveStepBody({ controller }: { controller: ReturnType<typeof useHolyricsImportController> }) {
  const activeStep = controller.step.value;
  const activeScan = controller.scanResult.value;
  const activeResult = controller.applyResult.value;

  if (activeStep === 'source') {
    return (
      <HolyricsSourceStep
        folderPath={controller.folderPath.value}
        detectedInstalls={controller.detectedInstalls.value}
        isDetecting={controller.isDetecting.value}
        isBusy={controller.isBusy.value}
        errorMessage={controller.errorMessage.value}
        onChangeFolderPath={value => {
          controller.folderPath.value = value;
        }}
        onSelectFiles={files => void controller.scanFiles(files)}
        onScanFolder={overridePath => void controller.scanLocalFolder(overridePath)}
      />
    );
  }
  if (activeStep === 'review' && activeScan) {
    return (
      <HolyricsReviewStep
        sourceName={activeScan.sourceName}
        items={controller.filteredItems.value}
        selectedIds={controller.selectedIds.value}
        activeFilter={controller.activeFilter.value}
        counts={controller.counts.value}
        warnings={activeScan.warnings}
        onChangeFilter={nextFilter => {
          controller.activeFilter.value = nextFilter;
        }}
        onToggleItem={controller.toggleItem}
        onSelectAllSupported={controller.selectAllSupported}
        onClearSelection={controller.clearSelection}
      />
    );
  }
  if (activeStep === 'result' && activeResult) return <HolyricsResultStep result={activeResult} />;
  return null;
}

/**
 * Renderiza o assistente de importação do Holyrics em 3 etapas: origem, revisão e resultado.
 */
export function HolyricsImportModal({ isOpen, onClose }: HolyricsImportModalProps) {
  const controller = useHolyricsImportController(isOpen);
  const handleClose = () => {
    controller.reset();
    onClose();
  };

  const activeStep = controller.step.value;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="2xl" height="fixed-xl">
      <ModalHeader
        title="Importar do Holyrics"
        description="Analise backups (.hbac, .zip) ou pastas locais para ver exatamente o que pode ou não ser importado."
        onClose={handleClose}
      />

      <ModalBody className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <PresencePanel
          contentKey={activeStep}
          direction="up"
          speed="fast"
          mode="enter-only"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <ModalActiveStepBody controller={controller} />
        </PresencePanel>
      </ModalBody>

      <ModalFooter className="flex items-center justify-between">
        {activeStep === 'source' && (
          <>
            <span className="text-caption text-subtle-foreground">Nenhum dado é alterado antes da confirmação.</span>
            <Button variant="ghost" size="default" onClick={handleClose}>
              Fechar
            </Button>
          </>
        )}
        {activeStep === 'review' && (
          <ReviewFooterActions
            isBusy={controller.isBusy.value}
            overwriteExisting={controller.overwriteExisting.value}
            selectedCount={controller.selectedCount.value}
            errorMessage={controller.errorMessage.value}
            onBack={controller.reset}
            onToggleOverwrite={checked => {
              controller.overwriteExisting.value = checked;
            }}
            onApply={() => void controller.applySelected()}
          />
        )}
        {activeStep === 'result' && (
          <>
            <Button variant="ghost" size="default" onClick={controller.reset}>
              Nova Importação
            </Button>
            <Button variant="default" size="default" onClick={handleClose}>
              Concluir
            </Button>
          </>
        )}
      </ModalFooter>
    </Modal>
  );
}
