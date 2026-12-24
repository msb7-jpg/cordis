import { afterAll, describe, it } from 'bun:test';
import { TSESLint } from '@typescript-eslint/utils';
import tseslint from 'typescript-eslint';
import { maxComponentProps } from '../max-props-rule.ts';

TSESLint.RuleTester.afterAll = afterAll;
TSESLint.RuleTester.describe = describe;
TSESLint.RuleTester.it = it;
TSESLint.RuleTester.itOnly = it.only;

const ruleTester = new TSESLint.RuleTester({
  languageOptions: {
    parser: tseslint.parser,
  },
});

ruleTester.run('max-component-props', maxComponentProps, {
  valid: [
    {
      name: 'interface with <= 12 props passes',
      code: `
        interface StandardProps {
          prop01: string;
          prop02: string;
          prop03: string;
          prop04: string;
          prop05: string;
          prop06: string;
          prop07: string;
          prop08: string;
          prop09: string;
          prop10: string;
          prop11: string;
          prop12: string;
        }
      `,
    },
    {
      name: 'type alias with <= 12 props passes',
      code: `
        type CompactProps = {
          prop01: string;
          prop02: string;
          prop03: string;
        };
      `,
    },
    {
      name: 'non-Props interface with > 12 props is ignored',
      code: `
        interface UserData {
          prop01: string;
          prop02: string;
          prop03: string;
          prop04: string;
          prop05: string;
          prop06: string;
          prop07: string;
          prop08: string;
          prop09: string;
          prop10: string;
          prop11: string;
          prop12: string;
          prop13: string;
          prop14: string;
          prop15: string;
        }
      `,
    },
    {
      name: 'non-Props type alias with > 12 props is ignored',
      code: `
        type BigRecord = {
          prop01: string;
          prop02: string;
          prop03: string;
          prop04: string;
          prop05: string;
          prop06: string;
          prop07: string;
          prop08: string;
          prop09: string;
          prop10: string;
          prop11: string;
          prop12: string;
          prop13: string;
        };
      `,
    },
    {
      name: 'custom max limit passes when under threshold',
      code: `
        interface SmallProps {
          prop01: string;
          prop02: string;
          prop03: string;
        }
      `,
      options: [
        {
          max: 5,
        },
      ],
    },
  ],
  invalid: [
    {
      name: 'interface with > 12 props fails',
      code: `
        interface OverloadedProps {
          prop01: string;
          prop02: string;
          prop03: string;
          prop04: string;
          prop05: string;
          prop06: string;
          prop07: string;
          prop08: string;
          prop09: string;
          prop10: string;
          prop11: string;
          prop12: string;
          prop13: string;
        }
      `,
      errors: [
        {
          messageId: 'exceededMaxProps',
          data: {
            name: 'OverloadedProps',
            count: 13,
            max: 12,
          },
        },
      ],
    },
    {
      name: 'type alias with > 12 props fails',
      code: `
        type OverloadedTypeProps = {
          prop01: string;
          prop02: string;
          prop03: string;
          prop04: string;
          prop05: string;
          prop06: string;
          prop07: string;
          prop08: string;
          prop09: string;
          prop10: string;
          prop11: string;
          prop12: string;
          prop13: string;
        };
      `,
      errors: [
        {
          messageId: 'exceededMaxProps',
          data: {
            name: 'OverloadedTypeProps',
            count: 13,
            max: 12,
          },
        },
      ],
    },
    {
      name: 'custom max limit fails when exceeded',
      code: `
        interface SmallProps {
          prop01: string;
          prop02: string;
          prop03: string;
          prop04: string;
        }
      `,
      options: [
        {
          max: 3,
        },
      ],
      errors: [
        {
          messageId: 'exceededMaxProps',
          data: {
            name: 'SmallProps',
            count: 4,
            max: 3,
          },
        },
      ],
    },
  ],
});
