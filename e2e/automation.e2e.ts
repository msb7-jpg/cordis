import { test, expect } from '@playwright/test';

test.describe('Automation Modal & Run History Viewer', () => {
  test('opens automation editor, verifies canvas controls, and switches to run history viewer', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('pageerror', err => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle('Cordis');

    // Open Ferramentas -> Automações & OBS Studio
    await page.getByRole('button', { name: /Ferramentas/i }).click();
    await page.getByRole('menuitem', { name: /Automações & OBS Studio/i }).click();

    const modal = page.getByTestId('automation-modal');
    await expect(modal).toBeVisible();

    // Verify Editor canvas, consolidated "+ Adicionar Nó" menu, and ReactFlow controls render
    await expect(modal.locator('.react-flow__controls')).toBeVisible({ timeout: 10000 });
    await modal.getByTestId('add-node-menu-trigger').click();
    await modal.getByTestId('add-node-option-NOTIFY_OPERATOR').click();
    await expect(modal.getByText('Notificar Operador').last()).toBeVisible();
    await expect(modal.getByText('Tipo de Notificação')).toBeVisible();

    // Switch to Histórico tab
    await modal.getByRole('button', { name: /Histórico/i }).click();
    await expect(modal.getByText(/Últimas Execuções/)).toBeVisible();

    // Assert explicitly on whichever state is rendered (avoid silent skips)
    const runEntries = modal.locator('[data-testid^="history-entry-"]');
    const entryCount = await runEntries.count();
    if (entryCount > 0) {
      await runEntries.first().click();
      await expect(modal.getByTestId('history-trace-steps')).toBeVisible();
      await expect(modal.getByTestId('history-inspector')).toBeVisible();
    } else {
      await expect(modal.getByText('Nenhuma execução registrada nesta sessão.')).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });
});
