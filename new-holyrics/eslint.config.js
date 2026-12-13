import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import boundaries from 'eslint-plugin-boundaries';
import jsdoc from 'eslint-plugin-jsdoc';
import reactHooks from 'eslint-plugin-react-hooks';
import tsdoc from 'eslint-plugin-tsdoc';
import tseslint from 'typescript-eslint';
import componentExports from './packages/eslint-plugin-component-exports/src/index.ts';
import noUntypedStringComparison from './packages/eslint-plugin-no-untyped-string-comparison/src/index.ts';

const ignoresConfig = {
  ignores: [
    '**/node_modules/**',
    '**/dist/**',
    '**/target/**',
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
      { type: 'slice-ui', pattern: 'slices/*/ui/**' },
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
                  type: ['slice-contracts', 'slice-daemon', 'slice-ui', 'app-daemon', 'app-ui', 'app-broadcast'],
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
                  type: ['slice-daemon', 'slice-ui', 'app-daemon', 'app-ui', 'app-broadcast'],
                },
              },
            },
            message: 'Slice contracts must remain pure schemas/types and must not import daemon, ui, or apps.',
          },
          {
            from: { element: { type: ['slice-daemon', 'app-daemon'] } },
            disallow: { to: { element: { type: ['slice-ui', 'app-ui', 'app-broadcast'] } } },
            message: 'Daemon modules must not import UI or broadcast modules.',
          },
          {
            from: { element: { type: ['slice-ui', 'app-ui', 'app-broadcast'] } },
            disallow: { to: { element: { type: ['slice-daemon', 'app-daemon'] } } },
            message: 'UI and broadcast modules must not import daemon modules.',
          },
          {
            from: { element: { type: 'app-ui-primitives' } },
            disallow: { to: { element: { type: ['slice-ui', 'app-ui'] } } },
            message: 'Shared UI primitives must not import slice UI or app operator modules.',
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
    'jsdoc/require-param': 'off',
    'jsdoc/require-param-description': 'off',
    'jsdoc/require-returns': 'off',
    'jsdoc/require-returns-description': 'off',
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
  },
};

export default defineConfig([
  ignoresConfig,
  js.configs.recommended,
  ...tseslint.configs.recommended,
  baseConfig,
  uiModulesConfig,
  hooksAndStoresConfig,
  orchestratorsConfig,
  componentExportsConfig,
  uiPrimitivesOverrideConfig,
  testsOverrideConfig,
]);
