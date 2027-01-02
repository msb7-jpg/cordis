/**
 * @module slices/navigation/ui/components/ThemeTypographyFields
 * @description Controles de tipografia empilhados na coluna direita da aba Tipografia do Tema Global.
 */

import { useSignal } from '@preact/signals-react';
import { ColorInput } from '@ui/components/ui/color-input';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig } from '../../../contracts/projector-contracts';
import { PROJECTION_FONT_FAMILIES } from '../../utils/projector-presets';
import { useSystemFontsQuery } from '../../queries/display-queries';

interface FontSelectOption {
  label: string;
  value: string;
}

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function buildFontOptions(currentValue: string, systemFonts: string[]): FontSelectOption[] {
  const options: FontSelectOption[] = [...PROJECTION_FONT_FAMILIES];
  const seenValues = new Set(options.map(item => item.value.toLowerCase()));
  const seenNames = new Set(options.map(item => item.label.split(' ')[0]?.toLowerCase() ?? ''));

  for (const family of systemFonts) {
    const normalized = family.toLowerCase();
    if (seenNames.has(normalized)) continue;
    const cssValue = `"${family}", sans-serif`;
    if (seenValues.has(cssValue.toLowerCase())) continue;
    seenNames.add(normalized);
    seenValues.add(cssValue.toLowerCase());
    options.push({ label: family, value: cssValue });
  }

  if (currentValue && !seenValues.has(currentValue.toLowerCase())) {
    options.unshift({ label: currentValue.replace(/["']/g, '').split(',')[0] || currentValue, value: currentValue });
  }

  return options;
}

const FONT_WEIGHT_OPTIONS = [
  { id: 'normal', label: 'Normal' },
  { id: 'semibold', label: 'Semi' },
  { id: 'bold', label: 'Bold' },
] as const;

/** Propriedades do painel de tipografia do Tema Global. */
interface ThemeTypographyFieldsProps {
  draft: GlobalThemeConfig;
  onUpdateDraft: (updater: (prev: GlobalThemeConfig) => GlobalThemeConfig) => void;
}

/**
 * Renderiza controles empilhados de tipografia (fonte, alinhamento, cor HEX, tamanho, margem e peso).
 */
export function ThemeTypographyFields({ draft, onUpdateDraft }: ThemeTypographyFieldsProps) {
  const { data: systemFonts = [] } = useSystemFontsQuery();
  const fontOptions = buildFontOptions(draft.fontFamily, systemFonts);
  const hexInputDraft = useSignal<string | null>(null);
  const displayedHex = (hexInputDraft.value ?? draft.textColor).toUpperCase();

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <Field label="Fonte Padrão">
        <Select
          value={draft.fontFamily}
          onValueChange={nextFont => onUpdateDraft(prev => ({ ...prev, fontFamily: nextFont }))}
        >
          <SelectTrigger aria-label="Fonte Padrão">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {fontOptions.map(font => (
              <SelectItem key={font.value} value={font.value}>
                {font.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

        <Field label="Cor do Texto">
          <Surface tone="base" border="all" radius="md" padding="px-xs" gap="xs" className="flex h-8 items-center">
            <ColorInput
              size="sm"
              value={draft.textColor}
              aria-label="Cor do Texto"
              onChange={event => {
                hexInputDraft.value = null;
                onUpdateDraft(prev => ({ ...prev, textColor: event.target.value.toUpperCase() }));
              }}
            />
            <Input
              variant="ghost"
              size="xs"
              mono
              value={displayedHex}
              maxLength={7}
              aria-label="Código hexadecimal da cor do texto"
              spellCheck={false}
              onChange={event => {
                const raw = event.target.value.toUpperCase();
                hexInputDraft.value = raw;
                if (HEX_COLOR_PATTERN.test(raw)) {
                  onUpdateDraft(prev => ({ ...prev, textColor: raw }));
                }
              }}
              onBlur={() => {
                hexInputDraft.value = null;
              }}
              className="min-w-0 flex-1"
            />
          </Surface>
        </Field>
      </div>

      <div className="flex flex-col gap-1.5">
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

      <div className="flex flex-col gap-1.5">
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

      <div className="flex flex-col gap-1.5">
        <Label size="caption" tone="muted">
          Peso (Negrito)
        </Label>
        <SegmentedControl layout="grid" columns={3} size="sm" tone="recessed">
          {FONT_WEIGHT_OPTIONS.map(option => (
            <SegmentedControlItem
              key={option.id}
              size="sm"
              active={draft.fontWeight === option.id}
              onClick={() => onUpdateDraft(prev => ({ ...prev, fontWeight: option.id }))}
            >
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
    </section>
  );
}
