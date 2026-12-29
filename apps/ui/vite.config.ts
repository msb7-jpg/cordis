import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';
import fs from 'node:fs';
import path from 'node:path';

const tauriConfPath = path.resolve(__dirname, 'src-tauri/tauri.conf.json');
const rootPackageJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8')) as {
  version: string;
};
const appVersion = fs.existsSync(tauriConfPath)
  ? (JSON.parse(fs.readFileSync(tauriConfPath, 'utf8')) as { version: string }).version
  : rootPackageJson.version;

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [
    react({
      babel: {
        plugins: [['module:@preact/signals-react-transform']],
      },
    }),
    tailwindcss(),
    glsl({
      include: ['**/*.glsl', '**/*.vert', '**/*.frag'],
      compress: process.env.NODE_ENV === 'production',
      watch: true,
    }),
  ],
  resolve: {
    alias: {
      '@cordis/core': path.resolve(__dirname, '../../packages/core/src/index.ts'),
      '@slices': path.resolve(__dirname, '../../slices'),
      '@ui': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:4040',
        changeOrigin: true,
      },
    },
  },
})
