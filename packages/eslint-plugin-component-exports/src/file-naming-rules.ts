import path from 'node:path';
import { ESLintUtils } from '@typescript-eslint/utils';

type HooksMessageIds = 'invalidHookFileName';
type ComponentsMessageIds = 'disallowedRootTsFile' | 'invalidComponentFileName';

const HOOK_FILE_RE = /^use([A-Z]|-)/;
const PASCAL_TSX_RE = /^[A-Z][A-Za-z0-9]*\.tsx$/;
const ROOT_COMPONENTS_TS_RE = /(?:^|\/)slices\/[^/]+\/ui\/components\/[^/]+\.ts$/;

const createRule = ESLintUtils.RuleCreator(
  ruleName => `https://github.com/miguelsb/cordis#${ruleName}`,
);

/**
 * ESLint rule requiring every file inside a `hooks/` directory to start with `use`
 * followed by an uppercase letter or hyphen (excluding tests).
 */
export const hooksFileNaming = createRule<[], HooksMessageIds>({
  name: 'hooks-file-naming',
  meta: {
    type: 'problem',
    docs: {
      description: 'Require files inside hooks/ directories to start with use[A-Z] or use-.',
    },
    messages: {
      invalidHookFileName:
        'Files inside hooks/ must start with "use" (e.g. useFoo.ts or use-foo.ts). Move pure helpers, renderers, or actions to utils/.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    return {
      Program(node) {
        const normalized = context.filename.replaceAll('\\', '/');
        if (normalized.includes('/__tests__/') || /\.test\.(ts|tsx)$/.test(normalized)) {
          return;
        }
        const base = path.basename(normalized);
        if (!HOOK_FILE_RE.test(base)) {
          context.report({ node, messageId: 'invalidHookFileName' });
        }
      },
    };
  },
});

/**
 * ESLint rule prohibiting loose `.ts` files directly in `slices/<domain>/ui/components/`
 * and requiring `.tsx` component files under `slices/<domain>/ui/components/**` to use PascalCase.
 */
export const componentsFileStructure = createRule<[], ComponentsMessageIds>({
  name: 'components-file-structure',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow loose .ts files at the root of slice ui/components/ and require PascalCase.tsx for slice component files.',
    },
    messages: {
      disallowedRootTsFile:
        'Loose .ts files must not reside directly in ui/components/. Move helpers to ui/utils/ or into a feature subfolder.',
      invalidComponentFileName:
        'Slice component files (.tsx) must use PascalCase.tsx naming (or convert non-component helpers to .ts in ui/utils/).',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    return {
      Program(node) {
        const normalized = context.filename.replaceAll('\\', '/');
        if (
          normalized.includes('/__tests__/') ||
          normalized.includes('/__stories__/') ||
          /\.(test|stories)\.(ts|tsx)$/.test(normalized)
        ) {
          return;
        }
        if (ROOT_COMPONENTS_TS_RE.test(normalized)) {
          context.report({ node, messageId: 'disallowedRootTsFile' });
          return;
        }
        if (normalized.endsWith('.tsx')) {
          const base = path.basename(normalized);
          if (!PASCAL_TSX_RE.test(base)) {
            context.report({ node, messageId: 'invalidComponentFileName' });
          }
        }
      },
    };
  },
});
