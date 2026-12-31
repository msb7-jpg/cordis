import path from 'node:path';
import type { StorybookConfig } from '@storybook/react-vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';

const rootDir = path.resolve(import.meta.dirname, '..');

const config: StorybookConfig = {
  stories: [
    '../apps/ui/src/components/ui/**/*.stories.@(ts|tsx)',
    '../slices/*/ui/**/*.stories.@(ts|tsx)',
    '../apps/ui/src/operator/**/*.stories.@(ts|tsx)',
  ],
  addons: ['@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  core: {
    disableTelemetry: true,
  },
  async viteFinal(viteConfig) {
    viteConfig.define = {
      ...viteConfig.define,
      __APP_VERSION__: JSON.stringify('0.0.0-storybook'),
    };
    viteConfig.resolve = {
      ...viteConfig.resolve,
      alias: {
        ...viteConfig.resolve?.alias,
        '@cordis/core': path.resolve(rootDir, 'packages/core/src/index.ts'),
        '@slices': path.resolve(rootDir, 'slices'),
        '@ui': path.resolve(rootDir, 'apps/ui/src'),
      },
    };
    viteConfig.plugins = [
      ...(viteConfig.plugins ?? []),
      react({
        babel: {
          plugins: [['module:@preact/signals-react-transform']],
        },
      }),
      tailwindcss(),
      glsl({
        include: ['**/*.glsl', '**/*.vert', '**/*.frag'],
        compress: false,
        watch: false,
      }),
    ];
    return viteConfig;
  },
};

export default config;
