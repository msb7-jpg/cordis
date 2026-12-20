import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';

const createRule = ESLintUtils.RuleCreator(name => `https://lumenlite.local/eslint/${name}`);

const CONTAINER_TAGS = new Set(['div', 'section', 'aside', 'header', 'footer', 'nav', 'article']);

const SURFACE_CHROME_PATTERN =
  /^(?:[a-z0-9-]+:)*(?:bg-(?!transparent\b).+|border(?:-(?!collapse\b|separate\b|spacing\b).+)?|ring(?:-[^\s]+)?|shadow(?:-[^\s]+)?|rounded(?:-[^\s]+)?|backdrop-blur(?:-[^\s]+)?)$/;

function extractStringChunks(expr: TSESTree.Expression | TSESTree.JSXExpressionContainer | null): string[] {
  if (!expr) return [];
  if (expr.type === 'JSXExpressionContainer') {
    if (expr.expression.type === 'JSXEmptyExpression') return [];
    return extractStringChunks(expr.expression);
  }
  if (expr.type === 'Literal' && typeof expr.value === 'string') {
    return [expr.value];
  }
  if (expr.type === 'TemplateLiteral') {
    const chunks = expr.quasis.map(quasi => quasi.value.cooked ?? quasi.value.raw);
    for (const inner of expr.expressions) {
      chunks.push(...extractStringChunks(inner));
    }
    return chunks;
  }
  if (expr.type === 'ConditionalExpression') {
    return [...extractStringChunks(expr.consequent), ...extractStringChunks(expr.alternate)];
  }
  if (expr.type === 'LogicalExpression') {
    return [...extractStringChunks(expr.left), ...extractStringChunks(expr.right)];
  }
  if (expr.type === 'CallExpression') {
    const chunks: string[] = [];
    for (const arg of expr.arguments) {
      if (arg.type !== 'SpreadElement') {
        chunks.push(...extractStringChunks(arg));
      }
    }
    return chunks;
  }
  return [];
}

function findFirstSurfaceToken(chunks: string[]): string | null {
  for (const chunk of chunks) {
    const tokens = chunk.split(/\s+/).filter(Boolean);
    for (const token of tokens) {
      if (SURFACE_CHROME_PATTERN.test(token)) {
        return token;
      }
    }
  }
  return null;
}

export const noStyledSurfaceDiv = createRule({
  name: 'no-styled-surface-div',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow raw surface chrome utilities (bg-*, border*, ring*, shadow*, rounded*, backdrop-blur*) on container elements outside apps/ui/src/components/ui/.',
    },
    schema: [],
    messages: {
      styledSurface:
        'Avoid styling surface chrome ("{{token}}") directly on <{{tag}}>. Use <Surface>, <Card>, <Modal>, <Container>, <SegmentedControl>, or <EmptyState> from \'@ui/components/ui/\' with generic variants (tone, border, padding, radius).',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier') return;
        const tag = node.name.name;
        if (!CONTAINER_TAGS.has(tag)) return;

        const classAttr = node.attributes.find(
          attr => attr.type === 'JSXAttribute' && attr.name.type === 'JSXIdentifier' && attr.name.name === 'className',
        );
        if (!classAttr || classAttr.type !== 'JSXAttribute' || !classAttr.value) return;

        const chunks =
          classAttr.value.type === 'Literal' && typeof classAttr.value.value === 'string'
            ? [classAttr.value.value]
            : classAttr.value.type === 'JSXExpressionContainer'
              ? extractStringChunks(classAttr.value)
              : [];

        const matchedToken = findFirstSurfaceToken(chunks);
        if (matchedToken) {
          context.report({
            node: classAttr,
            messageId: 'styledSurface',
            data: { tag, token: matchedToken },
          });
        }
      },
    };
  },
});
