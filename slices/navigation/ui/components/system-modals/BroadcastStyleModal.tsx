/**
 * @module slices/navigation/ui/components/BroadcastStyleModal
 * @description Modal independente para personalizar o estilo visual das Legendas ao Vivo (cor, tamanho, peso, fonte, alinhamento e opacidade).
 */

import { Button } from '@ui/components/ui/button';
import { ColorInput } from '@ui/components/ui/color-input';
import { Palette } from '@ui/components/ui/icons';
import { Field, Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Slider } from '@ui/components/ui/slider';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { PROJECTION_FONT_FAMILIES } from '../../utils/projector-presets';
import { useBroadcastStyleDraft } from '../../hooks/useBroadcastStyleDraft';
import { StudioTwoColumnLayout } from '../theme-studio/StudioTwoColumnLayout';
import { BroadcastStylePreview } from './BroadcastStylePreview';

const FONT_WEIGHT_OPTIONS = [
  { id: 'normal', label: 'Normal' },
  { id: 'semibold', label: 'Semi' },
  { id: 'bold', label: 'Bold' },
] as const;

const ALIGN_OPTIONS = [
  { id: 'left', label: 'Esquerda' },
  { id: 'center', label: 'Centro' },
  { id: 'right', label: 'Direita' },
] as const;

const TEXT_COLOR_SWATCHES = [
  { hex: '#FFFFFF', label: 'Branco' },
  { hex: '#FACC15', label: 'Amarelo' },
  { hex: '#38BDF8', label: 'Ciano' },
  { hex: '#4ADE80', label: 'Verde' },
] as const;

/** Propriedades do modal de estilo das Legendas ao Vivo. */
interface BroadcastStyleModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Renderiza o editor independente de estilo das Legendas ao Vivo com preview instantâneo.
 */
export function BroadcastStyleModal({ isOpen, onClose }: BroadcastStyleModalProps) {
  const { draft, saveStatus, updateDraft, resetDefaults, saveSettings } = useBroadcastStyleDraft(isOpen);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-md" testId="broadcast-style-modal">
      <ModalHeader icon={<Palette className="h-4 w-4" />} title="Estilo das Legendas ao Vivo" onClose={onClose} />

      <ModalBody padding="none" className="min-h-0 flex-1 overflow-hidden">
        <StudioTwoColumnLayout
          preview={<BroadcastStylePreview settings={draft} />}
          controls={
            <div className="flex flex-col gap-4">
              <Field label="Fonte">
                <Select
                  value={draft.fontFamily}
                  onValueChange={nextFont => updateDraft(prev => ({ ...prev, fontFamily: nextFont }))}
                >
                  <SelectTrigger aria-label="Fonte das legendas">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Inter">Inter (Padrão)</SelectItem>
                    {PROJECTION_FONT_FAMILIES.map(font => (
                      <SelectItem key={font.label} value={font.value}>
                        {font.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-caption text-muted-foreground">
                  <span>Tamanho da Legenda</span>
                  <span className="font-mono tabular-nums text-foreground-secondary">{draft.fontSize}px</span>
                </div>
                <Slider
                  min={16}
                  max={96}
                  step={2}
                  aria-label="Tamanho da Legenda"
                  value={[draft.fontSize]}
                  onValueChange={([nextValue]) => {
                    if (nextValue !== undefined) updateDraft(prev => ({ ...prev, fontSize: nextValue }));
                  }}
                />
              </div>

              <div className="flex flex-col gap-1">
                <Label size="caption" tone="muted">
                  Peso (Negrito)
                </Label>
                <SegmentedControl layout="grid" columns={3} tone="recessed">
                  {FONT_WEIGHT_OPTIONS.map(option => (
                    <SegmentedControlItem
                      key={option.id}
                      active={draft.fontWeight === option.id}
                      onClick={() => updateDraft(prev => ({ ...prev, fontWeight: option.id }))}
                    >
                      {option.label}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              </div>

              <Field label="Cor do Texto">
                <div className="flex flex-wrap items-center gap-2">
                  <ColorInput
                    value={draft.textColor}
                    aria-label="Cor do Texto da Legenda"
                    onChange={event => updateDraft(prev => ({ ...prev, textColor: event.target.value }))}
                  />
                  <span className="font-mono text-caption text-foreground-soft">{draft.textColor}</span>
                  <div className="ml-auto flex items-center gap-1">
                    {TEXT_COLOR_SWATCHES.map(swatch => (
                      <Button
                        key={swatch.hex}
                        variant={draft.textColor.toUpperCase() === swatch.hex ? 'secondary' : 'outline'}
                        size="xs"
                        onClick={() => updateDraft(prev => ({ ...prev, textColor: swatch.hex }))}
                      >
                        {swatch.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </Field>

              <div className="flex flex-col gap-1">
                <Label size="caption" tone="muted">
                  Alinhamento
                </Label>
                <SegmentedControl layout="grid" columns={3} tone="recessed">
                  {ALIGN_OPTIONS.map(option => (
                    <SegmentedControlItem
                      key={option.id}
                      active={draft.textAlignment === option.id}
                      onClick={() => updateDraft(prev => ({ ...prev, textAlignment: option.id }))}
                    >
                      {option.label}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-caption text-muted-foreground">
                  <span>Opacidade do Fundo</span>
                  <span className="font-mono tabular-nums text-foreground-secondary">
                    {Math.round(draft.backgroundOpacity * 100)}%
                  </span>
                </div>
                <Slider
                  min={0}
                  max={1}
                  step={0.05}
                  aria-label="Opacidade do Fundo da Legenda"
                  value={[draft.backgroundOpacity]}
                  onValueChange={([nextValue]) => {
                    if (nextValue !== undefined) updateDraft(prev => ({ ...prev, backgroundOpacity: nextValue }));
                  }}
                />
              </div>
            </div>
          }
        />
      </ModalBody>

      <ModalFooter>
        <Button variant="ghost" size="sm" onClick={resetDefaults}>
          Restaurar Padrão
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Fechar
          </Button>
          <StatefulButton status={saveStatus} size="sm" onClick={() => void saveSettings()}>
            Salvar Estilo
          </StatefulButton>
        </div>
      </ModalFooter>
    </Modal>
  );
}
