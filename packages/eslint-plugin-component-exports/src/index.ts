import type { TSESLint } from '@typescript-eslint/utils';
import { componentsFileStructure, hooksFileNaming } from './file-naming-rules.ts';
import { maxComponentProps } from './max-props-rule.ts';
import { onlyComponentAndProps } from './rule.ts';

export { componentsFileStructure, hooksFileNaming, maxComponentProps, onlyComponentAndProps };

/**
 * Local ESLint plugin enforcing React component export discipline, props limits,
 * hook directory naming (`use*.ts`), and slice component file structure (`PascalCase.tsx`).
 */
const plugin = {
  meta: {
    name: 'eslint-plugin-component-exports',
    version: '0.1.0',
  },
  rules: {
    'only-component-and-props': onlyComponentAndProps,
    'max-component-props': maxComponentProps,
    'hooks-file-naming': hooksFileNaming,
    'components-file-structure': componentsFileStructure,
  },
} satisfies TSESLint.FlatConfig.Plugin;

export default plugin;
