import { PROFILE } from '../fixtures/cv.ts';
import { expect, test } from '../support/test.ts';

const API = '**/api/**';

test.describe('while the CV loads or fails', () => {
  test.use({ allowErrors: true });

  test('says it is loading', async ({ page }) => {
    await page.route(API, () => undefined);
    await page.goto('/');

    await expect(page.getByRole('status')).toHaveText('Cargando…');
  });

  test('says the CV could not load, and loads it on retry', async ({ page }) => {
    await page.route(API, (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/');

    await expect(page.getByRole('alert')).toContainText('No se pudo cargar el CV.');

    await page.unroute(API);
    await page.getByRole('button', { name: 'Reintentar' }).click();
    await expect(page.locator('h1')).toHaveText(PROFILE.name['es-MX']);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('keeps the CV shown when the other language fails, and switches on retry', async ({
    page,
  }) => {
    await page.route(API, (route) =>
      route.request().url().includes('locale=en-US')
        ? route.fulfill({ status: 500, json: {} })
        : route.fallback(),
    );
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText(PROFILE.name['es-MX']);

    await page.getByRole('button', { name: 'English Version' }).click();
    await expect(page.getByRole('alert')).toContainText('The English version could not be loaded.');
    await expect(page.locator('h1')).toHaveText(PROFILE.name['es-MX']);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX');

    await page.unroute(API);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('h1')).toHaveText(PROFILE.name['en-US']);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
