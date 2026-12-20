import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';

const createRule = ESLintUtils.RuleCreator(name => `https://lumenlite.local/eslint/${name}`);

const CONTROL_SUGGESTIONS: Record<string, string> = {
  button: "Use <Button> from '@ui/components/ui/button' (or <SegmentedControlItem>, <ListItem>, <ContextMenuItem>).",
  textarea: "Use <Textarea> from '@ui/components/ui/textarea'.",
  select: "Use <Select> from '@ui/components/ui/select'.",
  label: "Use <Label> or <Field> from '@ui/components/ui/label'.",
  kbd: "Use <Kbd> from '@ui/components/ui/kbd'.",
  table: "Use <Table> from '@ui/components/ui/table'.",
};

function resolveInputSuggestion(node: TSESTree.JSXOpeningElement): string {
  for (const attr of node.attributes) {
    if (attr.type !== 'JSXAttribute' || attr.name.type !== 'JSXIdentifier' || attr.name.name !== 'type') {
      continue;
    }
    if (attr.value?.type === 'Literal' && typeof attr.value.value === 'string') {
      switch (attr.value.value) {
        case 'checkbox':
          return "Use <Checkbox> from '@ui/components/ui/checkbox'.";
        case 'range':
          return "Use <Slider> from '@ui/components/ui/slider'.";
        case 'color':
          return "Use <ColorInput> from '@ui/components/ui/color-input'.";
        case 'file':
          return "Use <FileInput> from '@ui/components/ui/file-input'.";
        default:
          return "Use <Input> or <SearchInput> from '@ui/components/ui/input'.";
      }
    }
  }
  return "Use <Input> or <SearchInput> from '@ui/components/ui/input'.";
}

export const noNativeControls = createRule({
  name: 'no-native-controls',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow raw native HTML interactive controls (<button>, <input>, <textarea>, <select>, <label>, <kbd>, <table>) outside apps/ui/src/components/ui/.',
    },
    schema: [],
    messages: {
      nativeControl: 'Native <{{tag}}> is forbidden outside apps/ui/src/components/ui/. {{suggestion}}',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier') return;
        const tag = node.name.name;
        if (tag === 'input') {
          context.report({
            node,
            messageId: 'nativeControl',
            data: { tag, suggestion: resolveInputSuggestion(node) },
          });
          return;
        }
        const suggestion = CONTROL_SUGGESTIONS[tag];
        if (suggestion) {
          context.report({
            node,
            messageId: 'nativeControl',
            data: { tag, suggestion },
          });
        }
      },
    };
  },
});
