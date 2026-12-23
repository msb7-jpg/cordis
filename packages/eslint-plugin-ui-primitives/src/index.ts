import type { TSESLint } from '@typescript-eslint/utils';
import { noNativeControls } from './rules/no-native-controls.ts';
import { noInteractiveNonSemantic } from './rules/no-interactive-non-semantic.ts';
import { noStyledSurfaceDiv } from './rules/no-styled-surface-div.ts';

export { noNativeControls, noInteractiveNonSemantic, noStyledSurfaceDiv };

/**
 * Local ESLint plugin enforcing shadcn/UI primitives and preventing raw HTML
 * control or styled surface-div shortcuts outside `apps/ui/src/components/ui/`.
 */
const plugin = {
  meta: {
    name: 'eslint-plugin-ui-primitives',
    version: '0.1.0',
  },
  rules: {
    'no-native-controls': noNativeControls,
    'no-interactive-non-semantic': noInteractiveNonSemantic,
    'no-styled-surface-div': noStyledSurfaceDiv,
  },
} satisfies TSESLint.FlatConfig.Plugin;

export default plugin;
