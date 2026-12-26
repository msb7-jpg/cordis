import { expect, test } from '@playwright/test';

const DAEMON_BASE_URL = process.env.CORDIS_E2E_DAEMON_URL || 'http://127.0.0.1:4040';

const TINY_PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=';

const MEDIA_FIXTURES = [
  {
    type: 'IMAGE' as const,
    tabLabel: 'Imagens',
    filename: 'e2e-trash-image.png',
    displayName: 'e2e-trash-image',
    base64Data: TINY_PNG_BASE64,
  },
  {
    type: 'VIDEO' as const,
    tabLabel: 'Vídeos',
    filename: 'e2e-trash-video.mp4',
    displayName: 'e2e-trash-video',
    base64Data: Buffer.from('cordis-e2e-video-stub').toString('base64'),
  },
  {
    type: 'AUDIO' as const,
    tabLabel: 'Áudio',
    filename: 'e2e-trash-audio.mp3',
    displayName: 'e2e-trash-audio',
    base64Data: Buffer.from('cordis-e2e-audio-stub').toString('base64'),
  },
];

test.describe('Media Trash Recovery E2E', () => {
  for (const fixture of MEDIA_FIXTURES) {
    test(`deletes and restores ${fixture.type} through Lixeira`, async ({ page, request }) => {
      const uploadResponse = await request.post(`${DAEMON_BASE_URL}/api/media/upload`, {
        data: {
          filename: fixture.filename,
          base64Data: fixture.base64Data,
          type: fixture.type,
          scope: 'MEDIA',
        },
      });
      expect(uploadResponse.ok()).toBe(true);
      const uploadPayload = (await uploadResponse.json()) as { data?: { id?: string; name?: string } };
      const mediaId = uploadPayload.data?.id;
      const mediaName = uploadPayload.data?.name || fixture.displayName;
      expect(mediaId).toBeTruthy();

      try {
        await page.goto('/');
        await page.getByRole('button', { name: fixture.tabLabel, exact: true }).click();
        await page.getByPlaceholder('Filtrar...').fill(mediaName);
        const mediaCard = page.locator(`[data-selectable-id="${mediaId}"]`);
        await expect(mediaCard).toBeVisible({ timeout: 10000 });

        await mediaCard.click({ button: 'right' });
        const contextMenu = page.getByTestId('media-context-menu');
        await expect(contextMenu).toBeVisible();
        await contextMenu.getByRole('menuitem', { name: 'Excluir', exact: true }).click();

        const confirmDialog = page.getByRole('dialog');
        await expect(confirmDialog).toBeVisible();
        await expect(confirmDialog.getByText('Excluir Mídia')).toBeVisible();
        await confirmDialog.getByRole('button', { name: 'Excluir', exact: true }).click();

        await expect(page.getByText(mediaName, { exact: true })).toHaveCount(0, { timeout: 10000 });

        await page.getByRole('button', { name: /Ferramentas/i }).click();
        await page.getByRole('menuitem', { name: /Lixeira/i }).click();
        const trashModal = page.getByTestId('trash-modal');
        await expect(trashModal).toBeVisible();
        await expect(trashModal.getByText(mediaName, { exact: true })).toBeVisible({ timeout: 10000 });

        await trashModal.getByRole('button', { name: `Restaurar ${mediaName}` }).click();
        await expect(trashModal.getByText(mediaName, { exact: true })).toHaveCount(0, { timeout: 10000 });
        await page.keyboard.press('Escape');

        await expect(page.getByText(mediaName, { exact: true })).toBeVisible({ timeout: 10000 });
      } finally {
        if (mediaId) {
          await request.delete(`${DAEMON_BASE_URL}/api/media/${encodeURIComponent(mediaId)}`);
        }
        const trashList = (await (await request.get(`${DAEMON_BASE_URL}/api/trash`)).json()) as {
          data?: Array<{ id: string; name: string }>;
        };
        for (const entry of trashList.data ?? []) {
          if (entry.name === mediaName) {
            await request.delete(`${DAEMON_BASE_URL}/api/trash/${encodeURIComponent(entry.id)}`);
          }
        }
      }
    });
  }
});
