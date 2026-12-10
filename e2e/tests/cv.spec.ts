import type { Page } from '@playwright/test';

import { JOBS, PROFILE, expectedPage, type Locale } from '../fixtures/cv.ts';
import { expect, test } from '../support/test.ts';

const TOGGLE = { 'es-MX': 'English Version', 'en-US': 'Versión en español' } as const;
const SECTIONS = {
  'es-MX': ['Experiencia Laboral', 'Freelance / Proyectos Personales', 'Educación'],
  'en-US': ['Career History', 'Freelance / Personal Projects', 'Education'],
} as const;

async function expectCv(page: Page, locale: Locale) {
  const expected = expectedPage(locale);
  await expect(page.locator('h1')).toHaveText(expected.name);
  await expect(page.locator('h5')).toHaveText(expected.position);
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page).toHaveTitle(`${expected.name} · CV`);
  await expect(page.getByRole('button', { name: TOGGLE[locale] })).toBeVisible();
  await expect(page.locator('p.title.mb-4')).toHaveText(SECTIONS[locale]);
  await expect(page.locator('cv-job')).toHaveCount(expected.jobs);
  await expect(page.locator('cv-freelance')).toHaveCount(expected.freelances);
  await expect(page.locator('.col-color')).toHaveCount(expected.colorBars);
  await expect(page.locator('.badge')).toHaveCount(expected.badges);
  await expect(page.locator('cv-job .subtitle.my-1')).toHaveCount(expected.projects);
  await expect(page.locator('.progress-bar')).toHaveCount(expected.progressBars);
  await expect(page.locator('canvas')).toBeVisible();
}

test('shows the CV in Spanish, and in English and back with the button', async ({ page }) => {
  await page.goto('/');
  await expectCv(page, 'es-MX');

  for (const locale of ['en-US', 'es-MX', 'en-US'] as const) {
    await page
      .getByRole('button', { name: TOGGLE[locale === 'en-US' ? 'es-MX' : 'en-US'] })
      .click();
    await expectCv(page, locale);
  }
});

test('runs without Zone.js', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(() => 'Zone' in window)).toBe(false);
});

test('links the PDF of the shown language', async ({ page, request }) => {
  await page.goto('/');
  for (const locale of ['es-MX', 'en-US'] as const) {
    const href = `/assets/Osiel_Hernandez_CV_${locale}.pdf`;
    // The link follows the CV on the page, which changes once the other language has loaded.
    await expect(
      page.getByRole('link', { name: locale === 'es-MX' ? 'Descargar' : 'Download' }),
    ).toHaveAttribute('href', href);
    const pdf = await request.get(href);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()['content-type']).toBe('application/pdf');
    if (locale === 'es-MX') await page.getByRole('button', { name: TOGGLE['es-MX'] }).click();
  }
});

test.describe('dates are local, not UTC', () => {
  // 2026-12-31 at 19:00 in Mexico City, already 2027 in UTC.
  test.use({ now: '2027-01-01T01:00:00Z' });

  test('an ongoing job ends today, in this year', async ({ page }) => {
    await page.goto('/');
    const ongoing = JOBS.find((job) => job.end === null);
    const row = page.locator('cv-job').filter({ hasText: ongoing?.name ?? '' });
    await expect(row.locator('.subtitle').first()).toContainText(
      `${ongoing?.start.slice(0, 4) ?? ''} - 2026`,
    );
  });

  test('the age counts the birthday in local time', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('36 años')).toBeVisible();
  });
});

test.describe('the day before the birthday', () => {
  // 2026-06-14 at 21:00 in Mexico City, already the 15th, the birthday, in UTC.
  test.use({ now: '2026-06-15T03:00:00Z' });

  test('is not a birthday yet', async ({ page }) => {
    expect(PROFILE.birthdate).toBe('1990-06-15');
    await page.goto('/');
    await expect(page.getByText('35 años')).toBeVisible();
  });
});
