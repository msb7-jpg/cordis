import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import { plugin as shadcn } from '@shadcn/lint';
import boundaries from 'eslint-plugin-boundaries';
import jsdoc from 'eslint-plugin-jsdoc';
import reactHooks from 'eslint-plugin-react-hooks';
import tsdoc from 'eslint-plugin-tsdoc';
import tseslint from 'typescript-eslint';
import componentExports from './packages/eslint-plugin-component-exports/src/index.ts';
import noUntypedStringComparison from './packages/eslint-plugin-no-untyped-string-comparison/src/index.ts';
import uiPrimitives from './packages/eslint-plugin-ui-primitives/src/index.ts';

const ignoresConfig = {
  ignores: [
    '**/node_modules/**',
    '**/dist/**',
    '**/target/**',
    'apps/ui/src-tauri/resources/**',
    'apps/ui/src-tauri/binaries/**',
    'src/**',
    'extracted_*/**',
    '*.config.js',
    '*.config.ts',
    'apps/*/vite.config.ts',
    'apps/*/postcss.config.js',
    'apps/*/tailwind.config.js',
    'design-system/**',
    'packages/eslint-plugin-*/**',
    'playwright-report/**',
    'test-results/**',
  ],
};

const baseConfig = {
  files: ['packages/core/src/**/*.ts', 'slices/**/*.ts', 'slices/**/*.tsx', 'apps/**/*.ts', 'apps/**/*.tsx'],
  languageOptions: {
    parserOptions: {
      projectService: true,
      tsconfigRootDir: import.meta.dirname,
    },
  },
  plugins: {
    'react-hooks': reactHooks,
    boundaries,
    jsdoc,
    tsdoc,
    'no-untyped-string-comparison': noUntypedStringComparison,
  },
  settings: {
    'boundaries/elements': [
      { type: 'core', pattern: 'packages/core/src/**' },
      { type: 'slice-contracts', pattern: 'slices/*/contracts/**' },
      { type: 'slice-daemon', pattern: 'slices/*/daemon/**' },
      { type: 'slice-ui-internal', pattern: 'slices/([^/]+)/ui/(components|hooks|store)/**', capture: ['slice'] },
      { type: 'slice-ui', pattern: 'slices/([^/]+)/ui/**', capture: ['slice'] },
      { type: 'app-daemon', pattern: 'apps/daemon/src/**' },
      { type: 'app-ui-primitives', pattern: 'apps/ui/src/components/ui/**' },
      { type: 'app-ui-core', pattern: 'apps/ui/src/core/**' },
      { type: 'app-ui', pattern: 'apps/ui/src/**' },
      { type: 'app-broadcast', pattern: 'apps/broadcast/src/**' },
    ],
  },
  rules: {
    ...reactHooks.configs.recommended.rules,
    'react-hooks/immutability': 'off',
    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': 'off',
    '@typescript-eslint/no-explicit-any': 'error',
    'id-length': [
      'error',
      {
        min: 3,
        exceptions: ['_', 'id', 'on', 'cn', 'ky'],
        properties: 'never',
      },
    ],
    'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
    'tsdoc/syntax': 'error',
    'no-restricted-syntax': [
      'error',
      {
        selector: 'ExportAllDeclaration',
        message:
          'Proibido o uso de "export * from". Especifique explicitamente quais símbolos devem ser exportados (Named Exports) para preservar o encapsulamento do módulo.',
      },
    ],
    'jsdoc/require-jsdoc': [
      'error',
      {
        publicOnly: true,
        require: {
          FunctionDeclaration: true,
          MethodDefinition: true,
          ClassDeclaration: true,
          ArrowFunctionExpression: false,
          FunctionExpression: false,
        },
        contexts: ['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'],
      },
    ],
    'jsdoc/require-description': [
      'error',
      {
        contexts: ['FunctionDeclaration', 'MethodDefinition', 'ClassDeclaration'],
      },
    ],
    'jsdoc/require-param': 'error',
    'jsdoc/require-param-description': 'error',
    'jsdoc/require-returns': 'error',
    'jsdoc/require-returns-description': 'error',
    'jsdoc/no-types': 'error',
    'no-untyped-string-comparison/no-untyped-string-comparison': [
      'error',
      {
        disallowAny: true,
        disallowUnknown: false,
        allowEmptyString: true,
      },
    ],
    'boundaries/dependencies': [
      'error',
      {
        default: 'allow',
        policies: [
          {
            from: { element: { type: 'core' } },
            disallow: {
              to: {
                element: {
                  type: [
                    'slice-contracts',
                    'slice-daemon',
                    'slice-ui',
                    'slice-ui-internal',
                    'app-daemon',
                    'app-ui',
                    'app-broadcast',
                  ],
                },
              },
            },
            message: 'packages/core must remain pure and must not import slices or apps.',
          },
          {
            from: { element: { type: 'slice-contracts' } },
            disallow: {
              to: {
                element: {
                  type: [
                    'slice-daemon',
                    'slice-ui',
                    'slice-ui-internal',
                    'app-daemon',
                    'app-ui',
                    'app-broadcast',
                  ],
                },
              },
            },
            message: 'Slice contracts must remain pure schemas/types and must not import daemon, ui, or apps.',
          },
          {
            from: { element: { type: ['slice-daemon', 'app-daemon'] } },
            disallow: {
              to: { element: { type: ['slice-ui', 'slice-ui-internal', 'app-ui', 'app-broadcast'] } },
            },
            message: 'Daemon modules must not import UI or broadcast modules.',
          },
          {
            from: { element: { type: ['slice-ui', 'slice-ui-internal', 'app-ui', 'app-broadcast'] } },
            disallow: { to: { element: { type: ['slice-daemon', 'app-daemon'] } } },
            message: 'UI and broadcast modules must not import daemon modules.',
          },
          {
            from: { element: { type: 'app-ui-primitives' } },
            disallow: { to: { element: { type: ['slice-ui', 'slice-ui-internal', 'app-ui'] } } },
            message: 'Shared UI primitives must not import slice UI or app operator modules.',
          },
          // Temporary Phase-A cross-slice UI deep-import guard: blocks all NEW cross-slice imports
          // into ui/(components|hooks|store)/** while existing Fase-B couplings are migrated.
          {
            from: {
              element: {
                type: ['slice-ui', 'slice-ui-internal'],
                captured: { slice: '!navigation' },
              },
            },
            disallow: {
              to: {
                element: {
                  type: 'slice-ui-internal',
                  captured: { slice: 'navigation' },
                },
              },
            },
            allow: {
              to: {
                element: {
                  path: [
                    'slices/navigation/ui/store/frozen-snapshot-store.ts',
                    'slices/navigation/ui/components/live-strip/SlidePreviewCard.tsx',
                    'slices/navigation/ui/components/projector/ProjectorScreen.tsx',
                    'slices/navigation/ui/components/projector/FrostBorderOverlay.tsx',
                    'slices/navigation/ui/components/projector/PreviewAmbientGlow.tsx',
                    'slices/navigation/ui/components/system-modals/BroadcastStyleModal.tsx',
                    'slices/navigation/ui/hooks/useFrozenSlideTracker.ts',
                  ],
                },
              },
            },
            message:
              'New cross-slice imports into navigation/ui/(components|hooks|store)/** are disallowed. Promote shared UI to @ui/components/ui/ or use contracts/public facades.',
          },
          {
            from: {
              element: {
                type: ['slice-ui', 'slice-ui-internal'],
                captured: { slice: '!media' },
              },
            },
            disallow: {
              to: {
                element: {
                  type: 'slice-ui-internal',
                  captured: { slice: 'media' },
                },
              },
            },
            allow: {
              to: {
                element: {
                  path: [
                    'slices/media/ui/components/grid/MediaGridPanel.tsx',
                    'slices/media/ui/components/grid/FolderPreviewCard.tsx',
                    'slices/media/ui/components/grid/LibrarySelectionBar.tsx',
                    'slices/media/ui/components/grid/MediaFolderBreadcrumbs.tsx',
                    'slices/media/ui/components/context-menu/MediaContextMenu.tsx',
                    'slices/media/ui/components/player/UnifiedMediaPlayerPanel.tsx',
                    'slices/media/ui/components/preview/MediaVideoThumb.tsx',
                    'slices/media/ui/store/media-playback-store.ts',
                  ],
                },
              },
            },
            message:
              'New cross-slice imports into media/ui/(components|hooks|store)/** are disallowed. Promote shared UI to @ui/components/ui/ or @ui/core/.',
          },
          {
            from: {
              element: {
                type: ['slice-ui', 'slice-ui-internal'],
                captured: {
                  slice: ['automation', 'holyrics-import', 'keymap', 'trash', 'songs', 'bible', 'pptx', 'stage', 'media'],
                },
              },
            },
            disallow: {
              to: {
                element: {
                  type: 'slice-ui-internal',
                  captured: { slice: ['automation', 'holyrics-import', 'keymap', 'trash'] },
                },
              },
            },
            message:
              'Cross-slice imports into another slice ui/(components|hooks|store)/** are disallowed. Promote shared UI to @ui/components/ui/ or @ui/core/.',
          },
        ],
      },
    ],
  },
};

const uiModulesConfig = {
  files: ['slices/*/ui/**/*.ts', 'slices/*/ui/**/*.tsx', 'apps/ui/src/**/*.ts', 'apps/ui/src/**/*.tsx', 'apps/broadcast/src/**/*.ts', 'apps/broadcast/src/**/*.tsx'],
  rules: {
    'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'react',
            importNames: ['useState', 'useMemo', 'useEffect', 'useRef', 'useCallback'],
            message:
              "Use useSignal / useComputed from '@preact/signals-react'. Classic lifecycle hooks (useEffect/useRef) are only allowed inside **/hooks/*.ts or **/store/*.ts.",
          },
          {
            name: '@preact/signals-react/runtime',
            message: 'useSignals() is unnecessary with @preact/signals-react-transform.',
          },
          {
            name: 'lucide-react',
            message:
              "Import icons from '@ui/components/ui/icons' so icon libraries remain swappable in one place.",
          },
          {
            name: '@material-symbols-svg/react',
            message:
              "Import icons from '@ui/components/ui/icons' so icon libraries remain swappable in one place.",
          },
          {
            name: 'framer-motion',
            message:
              "framer-motion is deprecated; use encapsulated motion primitives from '@ui/components/ui/' backed by 'motion/react'.",
          },
          {
            name: 'motion',
            message:
              "Import motion primitives from '@ui/components/ui/motion/*' instead of importing 'motion' directly in domain modules.",
          },
          {
            name: 'motion/react',
            message:
              "Import motion primitives from '@ui/components/ui/motion/*' instead of importing 'motion/react' directly in domain modules.",
          },
        ],
        patterns: [
          {
            group: ['@material-symbols-svg/*'],
            message:
              "Import icons from '@ui/components/ui/icons' so icon libraries remain swappable in one place.",
          },
        ],
      },
    ],
  },
};

const hooksAndStoresConfig = {
  files: [
    'slices/*/ui/hooks/**/*.ts',
    'slices/*/ui/store/**/*.ts',
    'apps/ui/src/**/hooks/**/*.ts',
    'apps/ui/src/operator/spotlight/**/*.ts',
    'apps/ui/src/core/sync/**/*.ts',
    'apps/broadcast/src/hooks/**/*.ts',
  ],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'react',
            importNames: ['useState', 'useMemo'],
            message: "Use useSignal / useComputed from '@preact/signals-react' instead of useState / useMemo.",
          },
          {
            name: '@preact/signals-react/runtime',
            message: 'useSignals() is unnecessary with @preact/signals-react-transform.',
          },
          {
            name: 'lucide-react',
            message:
              "Import icons from '@ui/components/ui/icons' so icon libraries remain swappable in one place.",
          },
          {
            name: '@material-symbols-svg/react',
            message:
              "Import icons from '@ui/components/ui/icons' so icon libraries remain swappable in one place.",
          },
          {
            name: 'framer-motion',
            message:
              "framer-motion is deprecated; use encapsulated motion primitives from '@ui/components/ui/' backed by 'motion/react'.",
          },
          {
            name: 'motion',
            message:
              "Import motion primitives from '@ui/components/ui/motion/*' instead of importing 'motion' directly in domain modules.",
          },
          {
            name: 'motion/react',
            message:
              "Import motion primitives from '@ui/components/ui/motion/*' instead of importing 'motion/react' directly in domain modules.",
          },
        ],
        patterns: [
          {
            group: ['@material-symbols-svg/*'],
            message:
              "Import icons from '@ui/components/ui/icons' so icon libraries remain swappable in one place.",
          },
        ],
      },
    ],
  },
};

const orchestratorsConfig = {
  files: [
    'apps/ui/src/App.tsx',
    'apps/ui/src/operator/OperatorView.tsx',
    'apps/daemon/src/index.ts',
    'apps/daemon/src/api/router.ts',
    'apps/broadcast/src/App.tsx',
  ],
  rules: {
    'max-lines': ['error', { max: 120, skipBlankLines: true, skipComments: true }],
  },
};

const componentExportsConfig = {
  files: [
    'slices/*/ui/components/**/*.tsx',
    'apps/ui/src/operator/**/*.tsx',
    'apps/ui/src/views/**/*.tsx',
    'apps/ui/src/App.tsx',
    'apps/broadcast/src/**/*.tsx',
  ],
  plugins: {
    'component-exports': componentExports,
  },
  rules: {
    'component-exports/only-component-and-props': 'error',
    'component-exports/max-component-props': 'error',
    'jsdoc/require-param': 'off',
    'jsdoc/require-param-description': 'off',
    'jsdoc/require-returns': 'off',
    'jsdoc/require-returns-description': 'off',
  },
};

const hooksFileNamingConfig = {
  files: ['slices/*/ui/hooks/**/*.ts', 'apps/ui/src/**/hooks/**/*.ts', 'apps/broadcast/src/hooks/**/*.ts'],
  plugins: {
    'component-exports': componentExports,
  },
  rules: {
    'component-exports/hooks-file-naming': 'error',
  },
};

const sliceComponentsStructureConfig = {
  files: ['slices/*/ui/components/*.ts', 'slices/*/ui/components/**/*.tsx'],
  plugins: {
    'component-exports': componentExports,
  },
  rules: {
    'component-exports/components-file-structure': 'error',
  },
};

const uiPrimitivesOverrideConfig = {
  files: ['apps/ui/src/components/ui/**', 'apps/ui/src/main.tsx', 'apps/broadcast/src/main.tsx'],
  rules: {
    'jsdoc/require-jsdoc': 'off',
    'jsdoc/require-description': 'off',
    'jsdoc/require-param': 'off',
    'jsdoc/require-param-description': 'off',
    'jsdoc/require-returns': 'off',
    'jsdoc/require-returns-description': 'off',
    'tsdoc/syntax': 'off',
    'id-length': 'off',
    'no-restricted-imports': 'off',
    'max-lines': 'off',
    'shadcn/no-restyle': 'off',
    'shadcn/no-arbitrary-values': 'off',
    'shadcn/require-static-classes': 'off',
    'shadcn/no-inline-styles': 'off',
    'ui-primitives/no-native-controls': 'off',
    'ui-primitives/no-interactive-non-semantic': 'off',
    'ui-primitives/no-styled-surface-div': 'off',
  },
};

const testsOverrideConfig = {
  files: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.e2e.ts', '**/__tests__/**/*', 'e2e/**/*'],
  rules: {
    'id-length': 'off',
    'max-lines': 'off',
    'jsdoc/require-jsdoc': 'off',
    'jsdoc/require-param': 'off',
    'jsdoc/require-param-description': 'off',
    'jsdoc/require-returns': 'off',
    'jsdoc/require-returns-description': 'off',
    'jsdoc/require-description': 'off',
    'tsdoc/syntax': 'off',
    'no-restricted-imports': 'off',
    'no-untyped-string-comparison/no-untyped-string-comparison': 'off',
    'shadcn/no-restyle': 'off',
    'shadcn/no-raw-colors': 'off',
    'shadcn/no-arbitrary-values': 'off',
    'shadcn/no-inline-styles': 'off',
    'shadcn/no-unknown-classes': 'off',
    'shadcn/require-static-classes': 'off',
    'ui-primitives/no-native-controls': 'off',
    'ui-primitives/no-interactive-non-semantic': 'off',
    'ui-primitives/no-styled-surface-div': 'off',
  },
};

const SHADCN_RESTYLE_OPTIONS = {
  allow: ['layout'],
  ignoreImports: ['@ui/components/ui/icons'],
  contracts: [
    {
      pattern: '^(Surface|Container|Stack|Card|CardContent|ModalBody|AspectFitFrame)$',
      allow: ['layout'],
    },
    {
      pattern:
        '^(Button|Input|SearchInput|Textarea|Select|Badge|Kbd|Checkbox|Slider|ColorInput|Label|ListItem|SegmentedControlItem)$',
      allow: ['layout'],
      message: {
        spacing: 'Use a prop size de {{component}} ({{sizes|default}}) ou gap/margin no container pai.',
        default:
          'Use uma variante genérica de {{component}} ({{variants|default}}). Adicione uma nova variante genérica em {{file}} apenas se necessário.',
      },
    },
  ],
};

const shadcnAndPrimitivesConfig = {
  files: ['slices/*/ui/**/*.ts', 'slices/*/ui/**/*.tsx', 'apps/ui/src/**/*.ts', 'apps/ui/src/**/*.tsx'],
  plugins: {
    shadcn,
    'ui-primitives': uiPrimitives,
  },
  settings: {
    shadcn: {
      ui: '@ui/components/ui',
      note: 'Consulte docs/DESIGN.md e apps/ui/src/components/ui/. Prefira variantes genéricas existentes (variant, size, tone, padding) antes de criar novas variantes agnósticas de domínio.',
    },
  },
  rules: {
    'shadcn/no-restyle': ['error', SHADCN_RESTYLE_OPTIONS],
    'shadcn/no-raw-colors': 'error',
    'shadcn/no-arbitrary-values': ['error', { allow: ['layout'] }],
    'shadcn/no-inline-styles': 'error',
    'shadcn/no-unknown-classes': 'error',
    'shadcn/require-static-classes': 'error',
    'ui-primitives/no-native-controls': 'error',
    'ui-primitives/no-interactive-non-semantic': 'error',
    'ui-primitives/no-styled-surface-div': 'error',
  },
};

const dynamicRenderersOverrideConfig = {
  files: [
    'slices/navigation/ui/components/projector/ProjectorScreen.tsx',
    'slices/navigation/ui/components/projector/BackgroundVideoLoop.tsx',
    'slices/navigation/ui/components/projector/ForegroundTextDisplay.tsx',
    'slices/navigation/ui/components/projector/CountdownOverlayDisplay.tsx',
    'slices/navigation/ui/components/projector/SongCoverDisplay.tsx',
    'slices/navigation/ui/components/projector/DualBibleColumns.tsx',
    'slices/navigation/ui/components/live-strip/LiveSlideThumbCard.tsx',
    'slices/media/ui/components/grid/MediaVirtualizedRows.tsx',
    'slices/media/ui/components/grid/MediaGridPanel.tsx',
    'slices/pptx/ui/components/files/PptxFilesPanel.tsx',
  ],
  rules: {
    'shadcn/no-inline-styles': 'off',
  },
};

const storiesOverrideConfig = {
  files: ['**/__stories__/**/*.stories.ts', '**/__stories__/**/*.stories.tsx'],
  rules: {
    'id-length': 'off',
    'max-lines': 'off',
    'jsdoc/require-jsdoc': 'off',
    'jsdoc/require-param': 'off',
    'jsdoc/require-param-description': 'off',
    'jsdoc/require-returns': 'off',
    'jsdoc/require-returns-description': 'off',
    'jsdoc/require-description': 'off',
    'tsdoc/syntax': 'off',
    'no-restricted-imports': 'off',
    'component-exports/only-component-and-props': 'off',
    'component-exports/max-component-props': 'off',
    'no-untyped-string-comparison/no-untyped-string-comparison': 'off',
    'shadcn/no-restyle': 'off',
    'shadcn/no-raw-colors': 'off',
    'shadcn/no-arbitrary-values': 'off',
    'shadcn/no-inline-styles': 'off',
    'shadcn/no-unknown-classes': 'off',
    'shadcn/require-static-classes': 'off',
    'ui-primitives/no-native-controls': 'off',
    'ui-primitives/no-interactive-non-semantic': 'off',
    'ui-primitives/no-styled-surface-div': 'off',
  },
};

export default defineConfig([
  ignoresConfig,
  js.configs.recommended,
  ...tseslint.configs.recommended,
  baseConfig,
  uiModulesConfig,
  shadcnAndPrimitivesConfig,
  hooksAndStoresConfig,
  orchestratorsConfig,
  componentExportsConfig,
  hooksFileNamingConfig,
  sliceComponentsStructureConfig,
  dynamicRenderersOverrideConfig,
  uiPrimitivesOverrideConfig,
  testsOverrideConfig,
  storiesOverrideConfig,
]);
