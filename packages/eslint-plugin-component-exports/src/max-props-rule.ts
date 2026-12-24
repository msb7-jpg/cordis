import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';

type MessageIds = 'exceededMaxProps';

/**
 * Options for the `max-component-props` rule.
 */
export type MaxPropsRuleOptions = [
  {
    /**
     * Maximum allowed properties in a component Props interface or type alias.
     */
    max?: number;
  },
];

const createRule = ESLintUtils.RuleCreator(
  ruleName => `https://github.com/miguelsb/job-search#${ruleName}`
);

/**
 * ESLint rule enforcing that component Props interfaces or type aliases do not exceed
 * a maximum allowed property limit (default 12).
 */
export const maxComponentProps = createRule<MaxPropsRuleOptions, MessageIds>({
  name: 'max-component-props',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce a maximum property limit on component Props interfaces and type aliases.',
    },
    messages: {
      exceededMaxProps:
        'Component props interface "{{name}}" has {{count}} properties, exceeding the maximum allowed limit of {{max}}. Group related handlers into command objects, use scoped Preact Signals context, or decompose with compound slots.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          max: {
            type: 'integer',
            minimum: 1,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      max: 12,
    },
  ],
  create(context, [options]) {
    const maxLimit = options?.max ?? 12;

    const checkPropsDeclaration = (
      node: TSESTree.TSInterfaceDeclaration | TSESTree.TSTypeAliasDeclaration,
      propertyCount: number
    ): void => {
      const interfaceName = node.id.name;
      if (!interfaceName.endsWith('Props')) {
        return;
      }

      if (propertyCount > maxLimit) {
        context.report({
          node: node.id,
          messageId: 'exceededMaxProps',
          data: {
            name: interfaceName,
            count: propertyCount,
            max: maxLimit,
          },
        });
      }
    };

    return {
      TSInterfaceDeclaration(node) {
        checkPropsDeclaration(node, node.body.body.length);
      },
      TSTypeAliasDeclaration(node) {
        if (node.typeAnnotation.type === 'TSTypeLiteral') {
          checkPropsDeclaration(node, node.typeAnnotation.members.length);
        }
      },
    };
  },
});
