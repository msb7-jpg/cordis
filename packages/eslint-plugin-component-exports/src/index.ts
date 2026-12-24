import type { TSESLint } from '@typescript-eslint/utils';
import { maxComponentProps } from './max-props-rule.ts';
import { onlyComponentAndProps } from './rule.ts';

export { maxComponentProps, onlyComponentAndProps };

/**
 * Local ESLint plugin enforcing that React component files only export
 * their React component(s) and matching `<ComponentName>Props` interfaces,
 * and that component Props declarations do not exceed maximum property limits.
 */
const plugin = {
  meta: {
    name: 'eslint-plugin-component-exports',
    version: '0.1.0',
  },
  rules: {
    'only-component-and-props': onlyComponentAndProps,
    'max-component-props': maxComponentProps,
  },
} satisfies TSESLint.FlatConfig.Plugin;

export default plugin;
