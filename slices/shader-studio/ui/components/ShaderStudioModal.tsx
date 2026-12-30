/**
 * @module slices/shader-studio/ui/components/ShaderStudioModal
 * @description Modal workspace Obsidian Smoke do Estúdio de Fundos Animados (WebGL/GLSL + export `.webm`).
 */

import type { GlobalThemeConfig } from '@slices/navigation/contracts/projector-contracts';
import { Aperture } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Surface } from '@ui/components/ui/surface';
import { useShaderStudioController } from '../hooks/useShaderStudioController';
import { ShaderCanvasStage } from './ShaderCanvasStage';
import { ShaderControlsPanel } from './ShaderControlsPanel';
import { ShaderPresetRail } from './ShaderPresetRail';

interface ShaderStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  globalTheme?: GlobalThemeConfig | null;
}

/**
 * Estúdio interativo em 2 colunas para criar, ajustar e exportar fundos `.webm` direto na biblioteca do Cordis.
 */
export function ShaderStudioModal({ isOpen, onClose, globalTheme = null }: ShaderStudioModalProps) {
  const studio = useShaderStudioController(isOpen);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-xl" align="top" testId="shader-studio-modal">
      <ModalHeader icon={<Aperture className="h-4 w-4" />} title="Estúdio de Fundos Animados" onClose={onClose} />

      <ModalBody padding="none" scrollable={false}>
        <div className="flex h-full min-h-0">
          <Surface tone="canvas" padding="md" className="min-h-0 min-w-0 flex-1 overflow-hidden">
            <div className="flex h-full min-h-0 min-w-0 flex-col gap-3">
              <ShaderCanvasStage
                canvasRef={studio.canvasRef}
                showTextOverlay={studio.showTextOverlay.value}
                webglError={studio.webglError.value}
                exportScope={studio.exportScope.value}
                scrimPercent={studio.preset.value.scrimPercent}
                globalTheme={globalTheme}
              />
              <ShaderPresetRail activePresetId={studio.preset.value.id} onSelectPreset={studio.selectPreset} />
            </div>
          </Surface>
          <Surface tone="base" border="left" padding="md" className="flex h-full min-h-0 shrink-0 flex-col">
            <ShaderControlsPanel
              state={{
                preset: studio.preset.value,
                showTextOverlay: studio.showTextOverlay.value,
                isPaused: studio.isPaused.value,
                exportName: studio.exportName.value,
                exportScope: studio.exportScope.value,
                exportResolution: studio.exportResolution.value,
                exportDuration: studio.exportDuration.value,
              }}
              actions={{
                onUpdatePreset: studio.updatePreset,
                onToggleOverlay: val => (studio.showTextOverlay.value = val),
                onTogglePaused: val => (studio.isPaused.value = val),
                onChangeExportName: val => (studio.exportName.value = val),
                onChangeExportScope: val => (studio.exportScope.value = val),
                onChangeResolution: val => (studio.exportResolution.value = val),
                onChangeDuration: val => (studio.exportDuration.value = val),
              }}
            />
          </Surface>
        </div>
      </ModalBody>

      <ModalFooter className="justify-between">
        <span className="text-caption text-muted-foreground">
          {studio.isExporting.value
            ? `Exportando vídeo... ${studio.exportProgress.value}%`
            : 'Renderização local em tempo real (exporta em .webm)'}
        </span>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Fechar
          </Button>
          <StatefulButton
            size="sm"
            status={studio.isExporting.value ? 'pending' : 'idle'}
            pendingLabel={`Exportando ${studio.exportProgress.value}%`}
            onClick={() => void studio.exportWebm()}
          >
            Exportar .webm
          </StatefulButton>
        </div>
      </ModalFooter>
    </Modal>
  );
}
