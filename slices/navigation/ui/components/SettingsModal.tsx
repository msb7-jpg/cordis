/**
 * @module slices/navigation/ui/components/SettingsModal
 * @description Modal borderless estilo VS Code com abas JSONC para `settings.json` e `keybindings.json` sobre Monaco local.
 */

import { lazy, Suspense } from 'react';
import { Button } from '@ui/components/ui/button';
import { Braces, Keyboard, Redo2, RotateCcw, Save, Undo2, WandSparkles } from '@ui/components/ui/icons';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Skeleton } from '@ui/components/ui/skeleton';
import { useSettingsModalController } from '../hooks/useSettingsModalController';

const LazyJsonEditor = lazy(() => import('@ui/components/ui/json-editor'));

/** Propriedades do editor modal de configurações globais e atalhos (JSONC). */
interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Renderiza o editor modal unificado (`settings.json` + `keybindings.json`) em formato JSONC.
 */
export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const controller = useSettingsModalController(isOpen, onClose);
  const { editorPrefs } = controller;

  const tabSwitcher = (
    <SegmentedControl tone="recessed">
      <SegmentedControlItem active={!controller.isKeymapTab} onClick={() => controller.setActiveTab('settings')}>
        <Braces className="h-3.5 w-3.5" />
        settings.json
      </SegmentedControlItem>
      <SegmentedControlItem active={controller.isKeymapTab} onClick={() => controller.setActiveTab('keymap')}>
        <Keyboard className="h-3.5 w-3.5" />
        keybindings.json
      </SegmentedControlItem>
    </SegmentedControl>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={controller.handleClose}
      tone="canvas"
      size="xl"
      height="fixed-lg"
      testId="settings-modal"
    >
      <ModalHeader
        icon={controller.isKeymapTab ? <Keyboard className="h-4 w-4" /> : <Braces className="h-4 w-4" />}
        title="Configurações"
        description="JSONC com comentários //, auto-formatação, Error Lens e autocomplete (Ctrl+Space)"
        actions={tabSwitcher}
        bordered={false}
        tone="canvas"
        onClose={controller.handleClose}
      />

      <ModalBody padding="none" scrollable={false} className="flex flex-col">
        <div className="min-h-0 flex-1">
          {isOpen && controller.hasLoadedContent ? (
            <Suspense fallback={<Skeleton className="h-full w-full" />}>
              <LazyJsonEditor
                key={controller.activeTab}
                value={controller.currentText}
                onChange={controller.setDraft}
                schema={controller.activeSchema}
                schemaUri={controller.activeConfig.schemaUri}
                modelUri={controller.activeConfig.modelUri}
                fontSize={editorPrefs.fontSize}
                tabSize={editorPrefs.tabSize}
                autoFormatOnPaste={editorPrefs.autoFormatOnPaste}
                errorLens={editorPrefs.errorLens}
                onActionsReady={controller.setEditorHandle}
                onSave={controller.handleSave}
              />
            </Suspense>
          ) : (
            <Skeleton className="h-full w-full" />
          )}
        </div>
      </ModalBody>

      <ModalFooter bordered={false} tone="canvas" className="justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={controller.handleUndo}
            title="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={controller.handleRedo}
            title="Refazer (Ctrl+Y)"
            aria-label="Refazer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={controller.handleResetDefault}>
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar padrão
          </Button>
          <Button variant="outline" size="sm" onClick={controller.handleFormat}>
            <WandSparkles className="h-3.5 w-3.5" />
            Formatar
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={controller.handleClose}>
            Fechar
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={controller.handleSave}
            disabled={!controller.canSave}
            data-testid="settings-save-btn"
          >
            <Save className="h-3.5 w-3.5" />
            Salvar
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}
