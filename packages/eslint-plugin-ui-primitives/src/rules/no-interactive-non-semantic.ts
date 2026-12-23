import { ESLintUtils } from '@typescript-eslint/utils';

const createRule = ESLintUtils.RuleCreator(name => `https://lumenlite.local/eslint/${name}`);

const BANNED_CLICKABLE_TAGS = new Set(['div', 'span']);

export const noInteractiveNonSemantic = createRule({
  name: 'no-interactive-non-semantic',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow attaching onClick handlers to non-semantic <div> or <span> elements.',
    },
    schema: [],
    messages: {
      nonSemanticClick:
        'Clickable <{{tag}}> is forbidden outside apps/ui/src/components/ui/. Use <Button>, <ListItem>, <Card interactive>, <EmptyState>, <Modal>, or <ContextMenu> instead.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier') return;
        const tag = node.name.name;
        if (!BANNED_CLICKABLE_TAGS.has(tag)) return;

        const hasOnClick = node.attributes.some(
          attr => attr.type === 'JSXAttribute' && attr.name.type === 'JSXIdentifier' && attr.name.name === 'onClick',
        );
        if (hasOnClick) {
          context.report({
            node,
            messageId: 'nonSemanticClick',
            data: { tag },
          });
        }
      },
    };
  },
});
