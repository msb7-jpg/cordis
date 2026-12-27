/**
 * @module slices/navigation/ui/components/ThemeTypographyFields
 * @description Controles rápidos de tipografia (fonte, tamanho, peso/bold, cor, alinhamento e margem) para o Tema Global.
 */

import { ColorInput } from '@ui/components/ui/color-input';
import { Field, Label } from '@ui/components/ui/label';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig } from '../../contracts/projector-contracts';
import { PROJECTION_FONT_FAMILIES } from '../hooks/projector-presets';

const FONT_WEIGHT_OPTIONS = [
  { id: 'normal', label: 'Normal' },
  { id: 'semibold', label: 'Semi' },
  { id: 'bold', label: 'Bold' },
] as const;

/** Propriedades do painel de tipografia do Tema Global. */
export interface ThemeTypographyFieldsProps {
  draft: GlobalThemeConfig;
  onUpdateDraft: (updater: (prev: GlobalThemeConfig) => GlobalThemeConfig) => void;
}

/**
 * Renderiza controles simples de estilo de texto para projeção (fonte, tamanho, bold, cor, alinhamento e margem).
 */
export function ThemeTypographyFields({ draft, onUpdateDraft }: ThemeTypographyFieldsProps) {
  return (
    <Surface tone="elevated" border="all" radius="xl" padding="sm" gap="sm" className="flex flex-col">
      <h3 className="text-xs font-semibold text-foreground-secondary">Estilo do Texto</h3>

      <Field label="Fonte Padrão">
        <Select
          value={draft.fontFamily}
          onValueChange={nextFont => onUpdateDraft(prev => ({ ...prev, fontFamily: nextFont }))}
        >
          <SelectTrigger aria-label="Fonte Padrão">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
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
          <span>Tamanho do Texto</span>
          <span className="font-mono tabular-nums text-foreground-secondary">
            {Math.round(draft.fontSizeScale * 100)}%
          </span>
        </div>
        <Slider
          min={0.7}
          max={1.6}
          step={0.05}
          aria-label="Tamanho do Texto"
          value={[draft.fontSizeScale]}
          onValueChange={([nextValue]) => {
            if (nextValue !== undefined) {
              onUpdateDraft(prev => ({ ...prev, fontSizeScale: nextValue }));
            }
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
              onClick={() => onUpdateDraft(prev => ({ ...prev, fontWeight: option.id }))}
            >
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      <Field label="Cor do Texto">
        <div className="flex items-center gap-2">
          <ColorInput
            value={draft.textColor}
            aria-label="Cor do Texto"
            onChange={event => onUpdateDraft(prev => ({ ...prev, textColor: event.target.value }))}
          />
          <span className="font-mono text-caption text-foreground-soft">{draft.textColor}</span>
        </div>
      </Field>

      <Field label="Alinhamento Vertical">
        <Select
          value={draft.alignment.vertical}
          onValueChange={nextVertical =>
            onUpdateDraft(prev => ({
              ...prev,
              alignment: { ...prev.alignment, vertical: nextVertical as 'top' | 'center' | 'bottom' },
            }))
          }
        >
          <SelectTrigger aria-label="Alinhamento Vertical">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="top">Superior</SelectItem>
            <SelectItem value="center">Centralizado</SelectItem>
            <SelectItem value="bottom">Inferior</SelectItem>
          </SelectContent>
        </Select>
      </Field>

      <div className="flex flex-col gap-1">
        <div className="flex justify-between text-caption text-muted-foreground">
          <span>Margem Segura Padrão</span>
          <span className="font-mono tabular-nums text-foreground-secondary">{draft.safeAreaMarginPercent}%</span>
        </div>
        <Slider
          min={0}
          max={20}
          step={1}
          aria-label="Margem Segura Padrão"
          value={[draft.safeAreaMarginPercent]}
          onValueChange={([nextValue]) => {
            if (nextValue !== undefined) {
              onUpdateDraft(prev => ({ ...prev, safeAreaMarginPercent: nextValue }));
            }
          }}
        />
      </div>
    </Surface>
  );
}
