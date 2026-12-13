/**
 * @module slices/navigation/ui/components/MonitorCalibrationSection
 * @description Seção de calibração física (nudge direcional, deslocamento X/Y e zoom) do projetor.
 */

import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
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
    <section className="flex flex-col gap-3 rounded-lg border border-zinc-800/80 bg-zinc-900/35 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold text-zinc-100">Calibração Física do Projetor</h3>
          <p className="text-[11px] text-zinc-400">
            Suba, desça ou centralize a imagem projetada diretamente na tela do telão
          </p>
        </div>
        <button
          type="button"
          onClick={onResetCalibration}
          className="flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 transition"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Zerar Posição</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        <div className="sm:col-span-4 flex flex-col items-center gap-1.5 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-3">
          <button
            type="button"
            title="Subir imagem (5px)"
            onClick={() => onNudge(0, -5)}
            className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800 transition"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              title="Mover à esquerda (5px)"
              onClick={() => onNudge(-5, 0)}
              className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Centralizar (0, 0)"
              onClick={onCenterOffsets}
              className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-[10px] font-mono text-zinc-200 hover:bg-zinc-700 transition"
            >
              0,0
            </button>
            <button
              type="button"
              title="Mover à direita (5px)"
              onClick={() => onNudge(5, 0)}
              className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800 transition"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            title="Descer imagem (5px)"
            onClick={() => onNudge(0, 5)}
            className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800 transition"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="sm:col-span-8 flex flex-col gap-2.5">
          <label className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px] text-zinc-400">
              <span>Deslocamento Horizontal (X)</span>
              <span className="font-mono tabular-nums text-zinc-200">{calibration.offsetX} px</span>
            </div>
            <input
              type="range"
              min={-400}
              max={400}
              step={1}
              value={calibration.offsetX}
              onChange={event => onUpdateCalibration({ offsetX: Number(event.target.value) })}
              className="accent-zinc-200"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px] text-zinc-400">
              <span>Deslocamento Vertical (Y)</span>
              <span className="font-mono tabular-nums text-zinc-200">{calibration.offsetY} px</span>
            </div>
            <input
              type="range"
              min={-400}
              max={400}
              step={1}
              value={calibration.offsetY}
              onChange={event => onUpdateCalibration({ offsetY: Number(event.target.value) })}
              className="accent-zinc-200"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Zoom Horizontal</span>
                <span className="font-mono tabular-nums text-zinc-200">{Math.round(calibration.scaleX * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.01}
                value={calibration.scaleX}
                onChange={event => onUpdateCalibration({ scaleX: Number(event.target.value) })}
                className="accent-zinc-200"
              />
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Zoom Vertical</span>
                <span className="font-mono tabular-nums text-zinc-200">{Math.round(calibration.scaleY * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.01}
                value={calibration.scaleY}
                onChange={event => onUpdateCalibration({ scaleY: Number(event.target.value) })}
                className="accent-zinc-200"
              />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
