import { describe, expect, it } from 'bun:test';
import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import plugin from '../index.ts';

function lintSnippet(code: string, rule: string) {
  const linter = new Linter({ configType: 'flat' });
  return linter.verify(
    code,
    [
      {
        files: ['**/*.tsx'],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: { 'ui-primitives': plugin },
        rules: { [rule]: 'error' },
      },
    ],
    'sample.tsx',
  );
}

describe('eslint-plugin-ui-primitives', () => {
  describe('no-native-controls', () => {
    it('flags raw button, textarea, select, label, kbd, table and typed inputs', () => {
      expect(lintSnippet('<button>Save</button>', 'ui-primitives/no-native-controls')).toHaveLength(1);
      expect(lintSnippet('<input type="text" />', 'ui-primitives/no-native-controls')).toHaveLength(1);
      expect(lintSnippet('<input type="checkbox" />', 'ui-primitives/no-native-controls')[0]?.message).toContain(
        '<Checkbox>',
      );
      expect(lintSnippet('<input type="range" />', 'ui-primitives/no-native-controls')[0]?.message).toContain(
        '<Slider>',
      );
      expect(lintSnippet('<input type="color" />', 'ui-primitives/no-native-controls')[0]?.message).toContain(
        '<ColorInput>',
      );
      expect(lintSnippet('<input type="file" />', 'ui-primitives/no-native-controls')[0]?.message).toContain(
        '<FileInput>',
      );
      expect(lintSnippet('<textarea />', 'ui-primitives/no-native-controls')).toHaveLength(1);
      expect(lintSnippet('<select />', 'ui-primitives/no-native-controls')).toHaveLength(1);
      expect(lintSnippet('<label>Name</label>', 'ui-primitives/no-native-controls')).toHaveLength(1);
      expect(lintSnippet('<kbd>Esc</kbd>', 'ui-primitives/no-native-controls')).toHaveLength(1);
      expect(lintSnippet('<table />', 'ui-primitives/no-native-controls')).toHaveLength(1);
    });

    it('allows capitalized UI primitives', () => {
      expect(lintSnippet('<Button><Input /><Select /></Button>', 'ui-primitives/no-native-controls')).toHaveLength(0);
    });
  });

  describe('no-interactive-non-semantic', () => {
    it('flags onClick on div and span', () => {
      expect(lintSnippet('<div onClick={fn}>Row</div>', 'ui-primitives/no-interactive-non-semantic')).toHaveLength(1);
      expect(lintSnippet('<span onClick={fn}>Link</span>', 'ui-primitives/no-interactive-non-semantic')).toHaveLength(1);
    });

    it('allows non-clickable div and clickable Button', () => {
      expect(lintSnippet('<div className="flex" />', 'ui-primitives/no-interactive-non-semantic')).toHaveLength(0);
      expect(lintSnippet('<Button onClick={fn}>Go</Button>', 'ui-primitives/no-interactive-non-semantic')).toHaveLength(
        0,
      );
    });
  });

  describe('no-styled-surface-div', () => {
    it('flags surface chrome utilities on div/section/aside', () => {
      expect(lintSnippet('<div className="flex bg-surface p-2" />', 'ui-primitives/no-styled-surface-div')).toHaveLength(
        1,
      );
      expect(
        lintSnippet('<section className="rounded-lg border border-border" />', 'ui-primitives/no-styled-surface-div'),
      ).toHaveLength(1);
      expect(
        lintSnippet('<aside className={isActive ? "bg-elevated" : "flex"} />', 'ui-primitives/no-styled-surface-div'),
      ).toHaveLength(1);
    });

    it('allows pure structural layout classes and bg-transparent', () => {
      expect(
        lintSnippet(
          '<div className="flex flex-1 min-w-0 min-h-0 flex-col gap-2 overflow-hidden bg-transparent" />',
          'ui-primitives/no-styled-surface-div',
        ),
      ).toHaveLength(0);
    });
  });
});
