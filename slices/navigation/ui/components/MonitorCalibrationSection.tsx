/**
 * @module slices/navigation/ui/components/MonitorCalibrationSection
 * @description Seção de calibração física (nudge direcional, deslocamento X/Y e zoom) do projetor.
 */

import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
import type { ProjectorCalibration } from '../../contracts/projector-contracts';

/**
 * Propriedades da seção de calibração física do projetor.
 */
interface MonitorCalibrationSectionProps {
  calibration: ProjectorCalibration;
  onNudge: (deltaX: number, deltaY: number) => void;
  onCenterOffsets: () => void;
  onResetCalibration: () => void;
  onUpdateCalibration: (patch: Partial<ProjectorCalibration>) => void;
}

/**
 * Controles físicos de posicionamento e escala da imagem projetada no telão.
 */
export function MonitorCalibrationSection({
  calibration,
  onNudge,
  onCenterOffsets,
  onResetCalibration,
  onUpdateCalibration,
}: MonitorCalibrationSectionProps) {
  return (
    <Surface as="section" gap="md" className="flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold text-foreground">Calibração Física do Projetor</h3>
          <p className="text-caption text-muted-foreground">
            Suba, desça ou centralize a imagem projetada diretamente na tela do telão
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onResetCalibration}>
          <RotateCcw className="h-3 w-3" />
          <span>Zerar Posição</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        <Surface
          tone="well"
          border="subtle"
          radius="lg"
          padding="sm"
          gap="xs"
          className="flex flex-col items-center sm:col-span-4"
        >
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label="Subir imagem"
            title="Subir imagem (5px)"
            onClick={() => onNudge(0, -5)}
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </Button>
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label="Mover à esquerda"
              title="Mover à esquerda (5px)"
              onClick={() => onNudge(-5, 0)}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
            <Button variant="subtle" size="xs" title="Centralizar (0, 0)" onClick={onCenterOffsets}>
              0,0
            </Button>
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label="Mover à direita"
              title="Mover à direita (5px)"
              onClick={() => onNudge(5, 0)}
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label="Descer imagem"
            title="Descer imagem (5px)"
            onClick={() => onNudge(0, 5)}
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </Button>
        </Surface>

        <div className="flex flex-col gap-2.5 sm:col-span-8">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-caption text-muted-foreground">
              <span>Deslocamento Horizontal (X)</span>
              <span className="font-mono tabular-nums text-foreground-secondary">{calibration.offsetX} px</span>
            </div>
            <Slider
              min={-400}
              max={400}
              step={1}
              aria-label="Deslocamento Horizontal"
              value={[calibration.offsetX]}
              onValueChange={([nextValue]) => {
                if (nextValue !== undefined) onUpdateCalibration({ offsetX: nextValue });
              }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-caption text-muted-foreground">
              <span>Deslocamento Vertical (Y)</span>
              <span className="font-mono tabular-nums text-foreground-secondary">{calibration.offsetY} px</span>
            </div>
            <Slider
              min={-400}
              max={400}
              step={1}
              aria-label="Deslocamento Vertical"
              value={[calibration.offsetY]}
              onValueChange={([nextValue]) => {
                if (nextValue !== undefined) onUpdateCalibration({ offsetY: nextValue });
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-caption text-muted-foreground">
                <span>Zoom Horizontal</span>
                <span className="font-mono tabular-nums text-foreground-secondary">
                  {Math.round(calibration.scaleX * 100)}%
                </span>
              </div>
              <Slider
                min={0.5}
                max={1.5}
                step={0.01}
                aria-label="Zoom Horizontal"
                value={[calibration.scaleX]}
                onValueChange={([nextValue]) => {
                  if (nextValue !== undefined) onUpdateCalibration({ scaleX: nextValue });
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-caption text-muted-foreground">
                <span>Zoom Vertical</span>
                <span className="font-mono tabular-nums text-foreground-secondary">
                  {Math.round(calibration.scaleY * 100)}%
                </span>
              </div>
              <Slider
                min={0.5}
                max={1.5}
                step={0.01}
                aria-label="Zoom Vertical"
                value={[calibration.scaleY]}
                onValueChange={([nextValue]) => {
                  if (nextValue !== undefined) onUpdateCalibration({ scaleY: nextValue });
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </Surface>
  );
}
