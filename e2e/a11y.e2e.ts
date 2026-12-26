import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './helpers';

test.describe('Accessibility (WCAG 2.1 A/AA) across Cordis views', () => {
  test('Given Operator Console, When auditing main workspace and tabs, Then axe-core reports zero violations', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
    await page.waitForTimeout(350);
    await expectNoA11yViolations(page);
  });

  test('Given Projector and Stage views, When loaded, Then axe-core reports zero violations', async ({ page }) => {
    await page.goto('/projector');
    await expect(page.locator('body')).toBeVisible();
    await expectNoA11yViolations(page);

    await page.goto('/stage');
    await expect(page.locator('body')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
