/**
 * @module slices/shader-studio/ui/components/ShaderControlsPanel
 * @description Painel direito de controles de cor, movimento, legibilidade e exportação `.webm` do Estúdio de Fundos.
 */

import { ColorInput } from '@ui/components/ui/color-input';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Slider } from '@ui/components/ui/slider';
import { Switch } from '@ui/components/ui/switch';
import type { ExportResolution, ShaderPreset } from '../../contracts/shader-studio-contracts';
import { hexToNormalizedRgb, normalizedRgbToHex } from '../engine/shader-presets';

interface ShaderControlsState {
  preset: ShaderPreset;
  showTextOverlay: boolean;
  isPaused: boolean;
  exportName: string;
  exportScope: 'WORSHIP_BG' | 'BIBLE_BG';
  exportResolution: ExportResolution;
  exportDuration: 8 | 12 | 16;
}

interface ShaderControlsActions {
  onUpdatePreset: (updater: (prev: ShaderPreset) => ShaderPreset) => void;
  onToggleOverlay: (value: boolean) => void;
  onTogglePaused: (value: boolean) => void;
  onChangeExportName: (value: string) => void;
  onChangeExportScope: (scope: 'WORSHIP_BG' | 'BIBLE_BG') => void;
  onChangeResolution: (resolution: ExportResolution) => void;
  onChangeDuration: (duration: 8 | 12 | 16) => void;
}

interface ShaderControlsPanelProps {
  state: ShaderControlsState;
  actions: ShaderControlsActions;
}

/**
 * Agrupa controles visuais e parâmetros de gravação `.webm` em uma coluna limpa.
 *
 * @param props - Estado e callbacks agrupados do painel de controles.
 * @returns Elemento JSX do painel lateral direito.
 */
export function ShaderControlsPanel({ state, actions }: ShaderControlsPanelProps) {
  const { preset } = state;
  const { onUpdatePreset } = actions;

  return (
    <ScrollArea className="h-full min-h-0 w-64 shrink-0">
      <div className="flex flex-col gap-3.5 pr-2 text-xs">
        <div className="flex flex-col gap-2">
          <Label uppercase tone="muted" size="caption">
            Cores
          </Label>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center gap-1.5">
              <Label size="caption" tone="muted">
                Primária
              </Label>
              <ColorInput
                value={normalizedRgbToHex(preset.colorPrimary)}
                onChange={event =>
                  onUpdatePreset(prev => ({ ...prev, colorPrimary: hexToNormalizedRgb(event.target.value) }))
                }
              />
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <Label size="caption" tone="muted">
                Secundária
              </Label>
              <ColorInput
                value={normalizedRgbToHex(preset.colorSecondary)}
                onChange={event =>
                  onUpdatePreset(prev => ({ ...prev, colorSecondary: hexToNormalizedRgb(event.target.value) }))
                }
              />
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <Label size="caption" tone="muted">
                Base
              </Label>
              <ColorInput
                value={normalizedRgbToHex(preset.colorBase)}
                onChange={event =>
                  onUpdatePreset(prev => ({ ...prev, colorBase: hexToNormalizedRgb(event.target.value) }))
                }
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <Label uppercase tone="muted" size="caption">
            Movimento & Atmosfera
          </Label>
          <Field label={`Velocidade (${preset.speed.toFixed(2)}x)`}>
            <Slider
              min={0.05}
              max={1.6}
              step={0.05}
              value={[preset.speed]}
              onValueChange={([value]) => value !== undefined && onUpdatePreset(prev => ({ ...prev, speed: value }))}
            />
          </Field>
          <Field label={`Névoa / Turbulência (${Math.round(preset.fog * 100)}%)`}>
            <Slider
              min={0}
              max={1}
              step={0.05}
              value={[preset.fog]}
              onValueChange={([value]) => value !== undefined && onUpdatePreset(prev => ({ ...prev, fog: value }))}
            />
          </Field>
          <Field label={`Intensidade (${Math.round(preset.intensity * 100)}%)`}>
            <Slider
              min={0.3}
              max={1.8}
              step={0.05}
              value={[preset.intensity]}
              onValueChange={([value]) =>
                value !== undefined && onUpdatePreset(prev => ({ ...prev, intensity: value }))
              }
            />
          </Field>
          <Field label={`Escurecer para Leitura (${preset.scrimPercent}%)`}>
            <Slider
              min={0}
              max={70}
              step={1}
              value={[preset.scrimPercent]}
              onValueChange={([value]) =>
                value !== undefined && onUpdatePreset(prev => ({ ...prev, scrimPercent: value }))
              }
            />
          </Field>
          <div className="flex items-center justify-between">
            <span className="text-caption text-muted-foreground">Simular letra por cima</span>
            <Switch checked={state.showTextOverlay} onCheckedChange={actions.onToggleOverlay} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-caption text-muted-foreground">Pausar animação</span>
            <Switch checked={state.isPaused} onCheckedChange={actions.onTogglePaused} />
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <Label uppercase tone="muted" size="caption">
            Exportar Vídeo (.webm)
          </Label>
          <Field label="Nome do arquivo">
            <Input value={state.exportName} onChange={event => actions.onChangeExportName(event.target.value)} />
          </Field>
          <Field label="Salvar em">
            <SegmentedControl size="sm" layout="full" tone="recessed">
              <SegmentedControlItem
                size="sm"
                active={state.exportScope === 'WORSHIP_BG'}
                onClick={() => actions.onChangeExportScope('WORSHIP_BG')}
              >
                Louvor
              </SegmentedControlItem>
              <SegmentedControlItem
                size="sm"
                active={state.exportScope === 'BIBLE_BG'}
                onClick={() => actions.onChangeExportScope('BIBLE_BG')}
              >
                Bíblia
              </SegmentedControlItem>
            </SegmentedControl>
          </Field>
          <Field label="Resolução">
            <SegmentedControl size="sm" layout="full" tone="recessed">
              <SegmentedControlItem
                size="sm"
                active={state.exportResolution === '720p'}
                onClick={() => actions.onChangeResolution('720p')}
              >
                720p
              </SegmentedControlItem>
              <SegmentedControlItem
                size="sm"
                active={state.exportResolution === '1080p'}
                onClick={() => actions.onChangeResolution('1080p')}
              >
                1080p
              </SegmentedControlItem>
            </SegmentedControl>
          </Field>
          <Field label="Duração do loop">
            <SegmentedControl size="sm" layout="full" tone="recessed">
              {([8, 12, 16] as const).map(duration => (
                <SegmentedControlItem
                  key={duration}
                  size="sm"
                  active={state.exportDuration === duration}
                  onClick={() => actions.onChangeDuration(duration)}
                >
                  {duration}s
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </Field>
        </div>
      </div>
    </ScrollArea>
  );
}
