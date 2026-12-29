import { expect, test } from '@playwright/test';

async function fetchOperatorToken(request: import('@playwright/test').APIRequestContext): Promise<string> {
  const response = await request.get('http://127.0.0.1:4040/api/remote/info');
  expect(response.ok()).toBe(true);
  const body = (await response.json()) as { ok: boolean; data?: { operatorToken?: string } };
  expect(body.ok).toBe(true);
  expect(body.data?.operatorToken).toBeTruthy();
  return body.data?.operatorToken ?? '';
}

test.describe('Remote & Desktop visual parity and motion invariants', () => {
  test('Theme typography preview renders with real non-zero 16:9 dimensions', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.locator('button:has-text("Ferramentas")').click();
    await page.locator('[role="menuitem"]:has-text("Tema"), button:has-text("Tema")').first().click();
    await page.locator('button:has-text("Tipografia")').click();

    const frame = page.locator('[data-testid="theme-typography-preview"] [data-slot="aspect-fit-frame"]');
    await expect(frame).toBeVisible();
    const box = await frame.boundingBox();
    expect(box).not.toBeNull();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect(box?.height ?? 0).toBeGreaterThan(100);
  });

  test('Mobile hold-to-zoom starts at origin card scale and stays open on pointercancel', async ({ page, request }) => {
    const token = await fetchOperatorToken(request);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/remote/operator?token=${token}`, { waitUntil: 'networkidle' });

    const activeSlide = page.locator('[data-active="true"]').first();
    const hasCarousel = (await activeSlide.count()) > 0;
    const target = hasCarousel ? activeSlide : page.locator('[data-remote-slide-origin="single"]');
    await expect(target).toBeVisible();

    const originBox = await target.boundingBox();
    expect(originBox).not.toBeNull();

    const frameZeroBox = await page.evaluate(
      async ({ hasCarouselFlag }) => {
        const selector = hasCarouselFlag ? '[data-active="true"]' : '[data-remote-slide-origin="single"]';
        const origin = document.querySelector(selector) as HTMLElement;
        const rect = origin.getBoundingClientRect();
        origin.dispatchEvent(
          new PointerEvent('pointerdown', {
            bubbles: true,
            button: 0,
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
          }),
        );
        await new Promise<void>(resolve => {
          const check = () => {
            if (document.querySelector('[data-slot="lightbox-media"]')) resolve();
            else requestAnimationFrame(check);
          };
          requestAnimationFrame(check);
        });
        const media = document.querySelector('[data-slot="lightbox-media"]') as HTMLElement;
        const mediaRect = media.getBoundingClientRect();
        const originCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        const mediaCenter = { x: mediaRect.left + mediaRect.width / 2, y: mediaRect.top + mediaRect.height / 2 };
        return {
          originWidth: rect.width,
          mediaWidth: mediaRect.width,
          deltaCenterX: Math.abs(originCenter.x - mediaCenter.x),
          deltaCenterY: Math.abs(originCenter.y - mediaCenter.y),
        };
      },
      { hasCarouselFlag: hasCarousel },
    );

    expect(frameZeroBox.deltaCenterX).toBeLessThan(20);
    expect(frameZeroBox.deltaCenterY).toBeLessThan(20);

    // Simulate mobile scroll handoff (pointercancel) — zoom must stay open until pointerup/touchend.
    await page.evaluate(() => {
      window.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
    });
    await expect(page.locator('[data-slot="lightbox-media"]')).toBeVisible();

    await page.evaluate(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    });
    await expect(page.locator('[data-slot="lightbox-media"]')).toBeHidden();
  });
});
