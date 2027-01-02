/**
 * @module tools/webgl-backgrounds/ChromaticFlame.stories
 * @description Histórias da família `chromatic-flame` com todos os uniforms físicos nativos como Controls no Storybook.
 */

import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryBackgroundPreview } from '../components/StoryBackgroundPreview';
import type { ShaderPreset } from '../contracts/shader-studio-contracts';
import { FLAME_PRESETS } from '../engine/flame-presets';
import { hexToNormalizedRgb, normalizedRgbToHex } from '../engine/shader-presets';

interface FlameStoryArgs {
  showTextOverlay: boolean;
  isPaused: boolean;
  exportScope: 'WORSHIP_BG' | 'BIBLE_BG';
  scrimPercent: number;
  speed: number;
  colBaseHex: string;
  colVeilHex: string;
  colMidHex: string;
  colTipHex: string;
  riseSpeed: number;
  turbulence: number;
  textureDetail: number;
  silkiness: number;
  wind: number;
  sway: number;
  flicker: number;
  spread: number;
  height: number;
  floorY: number;
  density: number;
  coreHeat: number;
  floorReflect: number;
  colorShift: number;
  saturation: number;
  bloom: number;
  exposure: number;
  contrast: number;
  sparkDensity: number;
  sparkSpeed: number;
  bokehAmount: number;
}

function presetToArgs(preset: ShaderPreset): FlameStoryArgs {
  const flame = preset.flame!;
  return {
    showTextOverlay: true,
    isPaused: false,
    exportScope: 'WORSHIP_BG',
    scrimPercent: preset.scrimPercent,
    speed: preset.speed,
    colBaseHex: normalizedRgbToHex(preset.colorPrimary),
    colVeilHex: normalizedRgbToHex(preset.colorSecondary),
    colMidHex: normalizedRgbToHex(preset.colorBase),
    colTipHex: normalizedRgbToHex(flame.colTip),
    riseSpeed: flame.riseSpeed,
    turbulence: flame.turbulence,
    textureDetail: flame.textureDetail,
    silkiness: flame.silkiness,
    wind: flame.wind,
    sway: flame.sway,
    flicker: flame.flicker,
    spread: flame.spread,
    height: flame.height,
    floorY: flame.floorY,
    density: flame.density,
    coreHeat: flame.coreHeat,
    floorReflect: flame.floorReflect,
    colorShift: flame.colorShift,
    saturation: flame.saturation,
    bloom: flame.bloom,
    exposure: flame.exposure,
    contrast: flame.contrast,
    sparkDensity: flame.sparkDensity,
    sparkSpeed: flame.sparkSpeed,
    bokehAmount: flame.bokehAmount,
  };
}

function renderFlame(args: FlameStoryArgs) {
  const preset: ShaderPreset = {
    id: 'flame-custom',
    name: 'Chromatic Flame',
    family: 'chromatic-flame',
    mode: 0,
    colorPrimary: hexToNormalizedRgb(args.colBaseHex),
    colorSecondary: hexToNormalizedRgb(args.colVeilHex),
    colorBase: hexToNormalizedRgb(args.colMidHex),
    speed: args.speed,
    fog: args.turbulence,
    cascade: 1.0,
    intensity: args.density,
    direction: 1,
    scrimPercent: args.scrimPercent,
    dotsEnabled: false,
    dotStrength: 0,
    flame: {
      riseSpeed: args.riseSpeed,
      turbulence: args.turbulence,
      textureDetail: args.textureDetail,
      silkiness: args.silkiness,
      wind: args.wind,
      sway: args.sway,
      flicker: args.flicker,
      spread: args.spread,
      height: args.height,
      floorY: args.floorY,
      density: args.density,
      coreHeat: args.coreHeat,
      floorReflect: args.floorReflect,
      colTip: hexToNormalizedRgb(args.colTipHex),
      colorShift: args.colorShift,
      saturation: args.saturation,
      bloom: args.bloom,
      exposure: args.exposure,
      contrast: args.contrast,
      sparkDensity: args.sparkDensity,
      sparkSpeed: args.sparkSpeed,
      bokehAmount: args.bokehAmount,
    },
  };
  return (
    <StoryBackgroundPreview
      preset={preset}
      showTextOverlay={args.showTextOverlay}
      isPaused={args.isPaused}
      exportScope={args.exportScope}
    />
  );
}

const meta: Meta<FlameStoryArgs> = {
  title: 'Tools/WebGL Backgrounds/Chromatic Flame',
  tags: ['webgl'],
  parameters: { layout: 'fullscreen' },
  render: renderFlame,
  argTypes: {
    showTextOverlay: { control: 'boolean', table: { category: 'Preview' } },
    isPaused: { control: 'boolean', table: { category: 'Preview' } },
    exportScope: { control: 'inline-radio', options: ['WORSHIP_BG', 'BIBLE_BG'], table: { category: 'Preview' } },
    scrimPercent: { control: { type: 'range', min: 0, max: 70, step: 1 }, table: { category: 'Preview' } },
    colBaseHex: { control: 'color', name: 'u_colBase', table: { category: 'Cores' } },
    colVeilHex: { control: 'color', name: 'u_colVeil', table: { category: 'Cores' } },
    colMidHex: { control: 'color', name: 'u_colMid', table: { category: 'Cores' } },
    colTipHex: { control: 'color', name: 'u_colTip', table: { category: 'Cores' } },
    speed: { control: { type: 'range', min: 0.05, max: 1.6, step: 0.01 }, table: { category: 'Movimento' } },
    riseSpeed: { control: { type: 'range', min: 0.1, max: 1.5, step: 0.02 }, table: { category: 'Movimento' } },
    turbulence: { control: { type: 'range', min: 0, max: 1.5, step: 0.02 }, table: { category: 'Movimento' } },
    textureDetail: { control: { type: 'range', min: 0.2, max: 1.5, step: 0.02 }, table: { category: 'Forma' } },
    silkiness: { control: { type: 'range', min: 0, max: 1.2, step: 0.02 }, table: { category: 'Forma' } },
    wind: { control: { type: 'range', min: -0.5, max: 0.5, step: 0.01 }, table: { category: 'Movimento' } },
    sway: { control: { type: 'range', min: 0, max: 1.2, step: 0.02 }, table: { category: 'Movimento' } },
    flicker: { control: { type: 'range', min: 0, max: 1.0, step: 0.02 }, table: { category: 'Movimento' } },
    spread: { control: { type: 'range', min: 0.05, max: 0.5, step: 0.01 }, table: { category: 'Forma' } },
    height: { control: { type: 'range', min: 0.3, max: 1.2, step: 0.01 }, table: { category: 'Forma' } },
    floorY: { control: { type: 'range', min: 0.05, max: 0.6, step: 0.01 }, table: { category: 'Forma' } },
    density: { control: { type: 'range', min: 0.3, max: 1.8, step: 0.02 }, table: { category: 'Forma' } },
    coreHeat: { control: { type: 'range', min: 0.2, max: 1.8, step: 0.02 }, table: { category: 'Forma' } },
    floorReflect: { control: { type: 'range', min: 0, max: 2.0, step: 0.02 }, table: { category: 'Forma' } },
    colorShift: { control: { type: 'range', min: 0, max: 1.0, step: 0.02 }, table: { category: 'Pós-processo' } },
    saturation: { control: { type: 'range', min: 0.4, max: 2.0, step: 0.02 }, table: { category: 'Pós-processo' } },
    bloom: { control: { type: 'range', min: 0, max: 1.5, step: 0.02 }, table: { category: 'Pós-processo' } },
    exposure: { control: { type: 'range', min: 0.5, max: 2.0, step: 0.02 }, table: { category: 'Pós-processo' } },
    contrast: { control: { type: 'range', min: 0.6, max: 1.6, step: 0.01 }, table: { category: 'Pós-processo' } },
    sparkDensity: { control: { type: 'range', min: 0, max: 1.5, step: 0.02 }, table: { category: 'Partículas' } },
    sparkSpeed: { control: { type: 'range', min: 0.05, max: 1.2, step: 0.02 }, table: { category: 'Partículas' } },
    bokehAmount: { control: { type: 'range', min: 0, max: 1.5, step: 0.02 }, table: { category: 'Partículas' } },
  },
};

export default meta;
type Story = StoryObj<FlameStoryArgs>;

export const EtherealClassic: Story = { args: presetToArgs(FLAME_PRESETS[0]!) };
export const HypnoticSlow: Story = { args: presetToArgs(FLAME_PRESETS[1]!) };
export const DeepUltraviolet: Story = { args: presetToArgs(FLAME_PRESETS[2]!) };
export const AmberSpirit: Story = { args: presetToArgs(FLAME_PRESETS[3]!) };
export const FrozenPlasma: Story = { args: presetToArgs(FLAME_PRESETS[4]!) };
