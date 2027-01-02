/**
 * @module tools/webgl-backgrounds/Volumetric.stories
 * @description Histórias da família `volumetric` com todos os uniforms nativos como Controls no Storybook.
 */

import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryBackgroundPreview } from '../components/StoryBackgroundPreview';
import type { ShaderPreset } from '../contracts/shader-studio-contracts';
import { hexToNormalizedRgb, normalizedRgbToHex, SHADER_PRESETS } from '../engine/shader-presets';

interface VolumetricStoryArgs {
  showTextOverlay: boolean;
  isPaused: boolean;
  exportScope: 'WORSHIP_BG' | 'BIBLE_BG';
  mode: 0 | 1 | 2 | 3 | 4 | 5;
  colorPrimaryHex: string;
  colorSecondaryHex: string;
  colorBaseHex: string;
  speed: number;
  fog: number;
  cascade: number;
  intensity: number;
  direction: 1 | -1;
  scrimPercent: number;
  dotsEnabled: boolean;
  dotStrength: number;
}

function byId(id: string): ShaderPreset {
  return SHADER_PRESETS.find(preset => preset.id === id) ?? SHADER_PRESETS[5]!;
}

function presetToArgs(preset: ShaderPreset): VolumetricStoryArgs {
  return {
    showTextOverlay: true,
    isPaused: false,
    exportScope: 'WORSHIP_BG',
    mode: preset.mode as 0 | 1 | 2 | 3 | 4 | 5,
    colorPrimaryHex: normalizedRgbToHex(preset.colorPrimary),
    colorSecondaryHex: normalizedRgbToHex(preset.colorSecondary),
    colorBaseHex: normalizedRgbToHex(preset.colorBase),
    speed: preset.speed,
    fog: preset.fog,
    cascade: preset.cascade,
    intensity: preset.intensity,
    direction: preset.direction,
    scrimPercent: preset.scrimPercent,
    dotsEnabled: preset.dotsEnabled,
    dotStrength: preset.dotStrength,
  };
}

function renderVolumetric(args: VolumetricStoryArgs) {
  const preset: ShaderPreset = {
    id: 'volumetric-custom',
    name: 'Volumetric',
    family: 'volumetric',
    mode: args.mode,
    colorPrimary: hexToNormalizedRgb(args.colorPrimaryHex),
    colorSecondary: hexToNormalizedRgb(args.colorSecondaryHex),
    colorBase: hexToNormalizedRgb(args.colorBaseHex),
    speed: args.speed,
    fog: args.fog,
    cascade: args.cascade,
    intensity: args.intensity,
    direction: args.direction,
    scrimPercent: args.scrimPercent,
    dotsEnabled: args.dotsEnabled,
    dotStrength: args.dotStrength,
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

const meta: Meta<VolumetricStoryArgs> = {
  title: 'Tools/WebGL Backgrounds/Volumetric',
  tags: ['webgl'],
  parameters: { layout: 'fullscreen' },
  render: renderVolumetric,
  argTypes: {
    showTextOverlay: { control: 'boolean', table: { category: 'Preview' } },
    isPaused: { control: 'boolean', table: { category: 'Preview' } },
    exportScope: { control: 'inline-radio', options: ['WORSHIP_BG', 'BIBLE_BG'], table: { category: 'Preview' } },
    mode: {
      control: { type: 'select' },
      options: [0, 1, 2, 3, 4, 5],
      table: { category: 'Motor Volumétrico' },
    },
    colorPrimaryHex: { control: 'color', name: 'u_c1 (Primária)', table: { category: 'Cores' } },
    colorSecondaryHex: { control: 'color', name: 'u_c2 (Secundária)', table: { category: 'Cores' } },
    colorBaseHex: { control: 'color', name: 'u_c3 (Base)', table: { category: 'Cores' } },
    speed: { control: { type: 'range', min: 0.05, max: 1.6, step: 0.01 }, table: { category: 'Movimento' } },
    fog: { control: { type: 'range', min: 0, max: 1.2, step: 0.02 }, table: { category: 'Atmosfera' } },
    cascade: { control: { type: 'range', min: 0.2, max: 1.5, step: 0.02 }, table: { category: 'Atmosfera' } },
    intensity: { control: { type: 'range', min: 0.2, max: 2.0, step: 0.02 }, table: { category: 'Atmosfera' } },
    direction: { control: 'inline-radio', options: [1, -1], table: { category: 'Movimento' } },
    scrimPercent: { control: { type: 'range', min: 0, max: 70, step: 1 }, table: { category: 'Legibilidade' } },
    dotsEnabled: { control: 'boolean', table: { category: 'Textura' } },
    dotStrength: { control: { type: 'range', min: 0, max: 1.0, step: 0.05 }, table: { category: 'Textura' } },
  },
};

export default meta;
type Story = StoryObj<VolumetricStoryArgs>;

export const HulyCobalt: Story = { args: presetToArgs(byId('huly-cobalt')) };
export const HulyGloryAmber: Story = { args: presetToArgs(byId('huly-glory-amber')) };
export const HulySanctuaryCyan: Story = { args: presetToArgs(byId('huly-sanctuary-cyan')) };
export const HulyVioletFire: Story = { args: presetToArgs(byId('huly-violet-fire')) };
export const HulyRiverHorizon: Story = { args: presetToArgs(byId('huly-river-horizon')) };
export const AuroraEmerald: Story = { args: presetToArgs(byId('aurora-emerald')) };
export const LiquidSilkWorship: Story = { args: presetToArgs(byId('liquid-silk-worship')) };
export const SanctuaryNebula: Story = { args: presetToArgs(byId('sanctuary-nebula')) };
export const ObsidianVelvet: Story = { args: presetToArgs(byId('obsidian-velvet')) };
export const VolumetricCross: Story = { args: presetToArgs(byId('volumetric-cross')) };
export const CommunionEmbers: Story = { args: presetToArgs(byId('communion-embers')) };
export const EasterSunrise: Story = { args: presetToArgs(byId('easter-sunrise')) };
