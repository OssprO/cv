import { PROFILE, expectedPage } from '../fixtures/cv.ts';
import { expect, test } from '../support/test.ts';

for (const width of [375, 768, 1400]) {
  test(`fits ${String(width)} px without scrolling sideways`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test('prints only the printable entries, without the side column or the buttons', async ({
  page,
}) => {
  const expected = expectedPage('es-MX');
  await page.goto('/');
  await expect(page.locator('cv-job')).toHaveCount(expected.jobs);

  await page.emulateMedia({ media: 'print' });

  await expect(page.locator('cv-job:visible')).toHaveCount(expected.printableJobs);
  await expect(page.locator('cv-freelance:visible')).toHaveCount(expected.printableFreelances);
  await expect(page.locator('canvas')).toBeHidden();
  await expect(page.getByRole('button')).toBeHidden();
});

test('draws the same chart after switching languages back and forth', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  const chart = () =>
    page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const blank = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const empty = document.createElement('canvas');
    empty.width = canvas?.width ?? 0;
    empty.height = canvas?.height ?? 0;
    return empty.toDataURL();
  });
  const first = await chart();
  expect(first).not.toBe(blank);

  for (const locale of ['en-US', 'es-MX', 'en-US', 'es-MX'] as const) {
    const name = locale === 'en-US' ? 'English Version' : 'Versión en español';
    await page.getByRole('button', { name }).click();
    // Each language has loaded before the next click, which would cancel its requests.
    await expect(page.locator('h1')).toHaveText(PROFILE.name[locale]);
  }

  await expect.poll(chart).toBe(first);
});

test('draws the years in Open Sans when the font arrives after the chart', async ({ page }) => {
  // The CV's data is here long before the font: the chart is drawn first in the fallback font.
  await page.route('**/media/*.woff2', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const chart = () =>
    page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const afterTheFont = await chart();

  // Switching languages draws it again, with the font loaded by now: the same chart.
  for (const locale of ['en-US', 'es-MX'] as const) {
    const name = locale === 'en-US' ? 'English Version' : 'Versión en español';
    await page.getByRole('button', { name }).click();
    await expect(page.locator('h1')).toHaveText(PROFILE.name[locale]);
  }
  await expect.poll(chart).toBe(afterTheFont);
});
