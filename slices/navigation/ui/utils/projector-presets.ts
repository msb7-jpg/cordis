/**
 * @module slices/navigation/ui/hooks/projector-presets
 * @description Presets compartilhados de fontes tipográficas e resoluções para configuração do projetor e Tema Global.
 */

import type { AspectRatio } from '../../contracts/projector-contracts';

/**
 * Opção de família tipográfica disponível para projeção.
 */
interface ProjectionFontOption {
  label: string;
  value: string;
}

/**
 * Preset de resolução e proporção de saída do projetor.
 */
interface ProjectorResolutionPreset {
  label: string;
  width: number;
  height: number;
  aspectRatio: AspectRatio;
}

export const PROJECTION_FONT_FAMILIES: readonly ProjectionFontOption[] = [
  {
    label: 'Inter (Padrão)',
    value: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  {
    label: 'Montserrat (Impacto)',
    value: '"Montserrat", Inter, sans-serif',
  },
  {
    label: 'Roboto (Legibilidade)',
    value: '"Roboto", "Segoe UI", sans-serif',
  },
  {
    label: 'Georgia (Clássica / Serifa)',
    value: 'Georgia, "Times New Roman", serif',
  },
  {
    label: 'Sistema Nativo',
    value: 'system-ui, -apple-system, sans-serif',
  },
];

export const RESOLUTION_PRESETS: readonly ProjectorResolutionPreset[] = [
  { label: 'Full HD 1080p (1920×1080 • 16:9)', width: 1920, height: 1080, aspectRatio: '16:9' },
  { label: 'HD 720p (1280×720 • 16:9)', width: 1280, height: 720, aspectRatio: '16:9' },
  { label: 'WUXGA (1920×1200 • 16:10)', width: 1920, height: 1200, aspectRatio: '16:10' },
  { label: 'XGA Projetor Clássico (1024×768 • 4:3)', width: 1024, height: 768, aspectRatio: '4:3' },
];
