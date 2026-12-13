import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * Runs an axe-core WCAG 2.1 A/AA accessibility audit on the current Playwright page
 * and asserts that zero violations are present.
 *
 * @param page - Playwright page instance to audit.
 * @param options - Optional CSS selectors to include or exclude from the audit.
 */
export async function expectNoA11yViolations(
  page: Page,
  options: { include?: string; exclude?: string[] } = {},
): Promise<void> {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  if (options.include) {
    builder = builder.include(options.include);
  }
  for (const selector of options.exclude ?? []) {
    builder = builder.exclude(selector);
  }

  const results = await builder.analyze();
  const summary = results.violations.map(violation => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map(node => node.target.join(' > ')),
  }));

  expect(summary, `Accessibility violations found:\n${JSON.stringify(summary, null, 2)}`).toEqual([]);
}
