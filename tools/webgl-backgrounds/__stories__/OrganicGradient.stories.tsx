/**
 * @module tools/webgl-backgrounds/OrganicGradient.stories
 * @description Histórias da família `organic-gradient` com todos os uniforms nativos como Controls no Storybook.
 */

import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryBackgroundPreview } from '../components/StoryBackgroundPreview';
import type { ShaderPreset } from '../contracts/shader-studio-contracts';
import { hexToNormalizedRgb, normalizedRgbToHex, SHADER_PRESETS } from '../engine/shader-presets';

interface OrganicStoryArgs {
  showTextOverlay: boolean;
  isPaused: boolean;
  exportScope: 'WORSHIP_BG' | 'BIBLE_BG';
  colorPrimaryHex: string;
  colorSecondaryHex: string;
  colorBaseHex: string;
  speed: number;
  fog: number;
  intensity: number;
  scrimPercent: number;
  dotsEnabled: boolean;
}

const DEFAULT_PRESET = SHADER_PRESETS.find(preset => preset.id === 'mesh-sanctuary')!;

function renderOrganic(args: OrganicStoryArgs) {
  const preset: ShaderPreset = {
    id: 'mesh-sanctuary',
    name: 'Gradiente Santuário',
    family: 'organic-gradient',
    mode: 0,
    colorPrimary: hexToNormalizedRgb(args.colorPrimaryHex),
    colorSecondary: hexToNormalizedRgb(args.colorSecondaryHex),
    colorBase: hexToNormalizedRgb(args.colorBaseHex),
    speed: args.speed,
    fog: args.fog,
    cascade: 1.0,
    intensity: args.intensity,
    direction: 1,
    scrimPercent: args.scrimPercent,
    dotsEnabled: args.dotsEnabled,
    dotStrength: args.dotsEnabled ? 1.0 : 0,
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

const meta: Meta<OrganicStoryArgs> = {
  title: 'Tools/WebGL Backgrounds/Organic Gradient',
  tags: ['webgl'],
  parameters: { layout: 'fullscreen' },
  render: renderOrganic,
  argTypes: {
    showTextOverlay: { control: 'boolean', table: { category: 'Preview' } },
    isPaused: { control: 'boolean', table: { category: 'Preview' } },
    exportScope: { control: 'inline-radio', options: ['WORSHIP_BG', 'BIBLE_BG'], table: { category: 'Preview' } },
    colorPrimaryHex: { control: 'color', name: 'u_colorPrimary', table: { category: 'Cores' } },
    colorSecondaryHex: { control: 'color', name: 'u_colorSecondary', table: { category: 'Cores' } },
    colorBaseHex: { control: 'color', name: 'u_colorBase', table: { category: 'Cores' } },
    speed: { control: { type: 'range', min: 0.05, max: 1.6, step: 0.01 }, table: { category: 'Movimento' } },
    fog: { control: { type: 'range', min: 0, max: 1.2, step: 0.02 }, table: { category: 'Atmosfera' } },
    intensity: { control: { type: 'range', min: 0.2, max: 2.0, step: 0.02 }, table: { category: 'Atmosfera' } },
    scrimPercent: { control: { type: 'range', min: 0, max: 70, step: 1 }, table: { category: 'Legibilidade' } },
    dotsEnabled: { control: 'boolean', table: { category: 'Textura' } },
  },
};

export default meta;
type Story = StoryObj<OrganicStoryArgs>;

export const MeshSanctuary: Story = {
  args: {
    showTextOverlay: true,
    isPaused: false,
    exportScope: 'WORSHIP_BG',
    colorPrimaryHex: normalizedRgbToHex(DEFAULT_PRESET.colorPrimary),
    colorSecondaryHex: normalizedRgbToHex(DEFAULT_PRESET.colorSecondary),
    colorBaseHex: normalizedRgbToHex(DEFAULT_PRESET.colorBase),
    speed: DEFAULT_PRESET.speed,
    fog: DEFAULT_PRESET.fog,
    intensity: DEFAULT_PRESET.intensity,
    scrimPercent: DEFAULT_PRESET.scrimPercent,
    dotsEnabled: DEFAULT_PRESET.dotsEnabled,
  },
};
