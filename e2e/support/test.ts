import { test as base, expect } from '@playwright/test';

import { BASE_URL } from './ports.ts';

/** "Today" for every test unless it sets its own: the age, the ongoing periods and the chart. */
export const TODAY = '2026-12-08T18:00:00Z';

interface Options {
  /** The instant the page's clock is fixed at. */
  now: string;
  /** Lets a test answer requests with errors on purpose. */
  allowErrors: boolean;
}

/**
 * The page with its clock fixed, and a check, after each test, that it asked nothing of other
 * sites, logged no errors (the CSP's refusals among them) and got no failed or 4xx/5xx
 * responses.
 */
export const test = base.extend<Options>({
  now: [TODAY, { option: true }],
  allowErrors: [false, { option: true }],
  page: async ({ page, now, allowErrors }, use) => {
    await page.clock.setFixedTime(new Date(now));
    // The page asks nothing of other sites (its font is its own): any such request fails the
    // test, even one that allows errors, and is never sent.
    const external: string[] = [];
    await page.route(
      (url) => url.origin !== BASE_URL,
      (route) => {
        external.push(route.request().url());
        return route.abort();
      },
    );

    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`);
    });
    page.on('pageerror', (error) => problems.push(`page: ${error.message}`));
    page.on('requestfailed', (request) => {
      problems.push(`failed: ${request.url()} ${request.failure()?.errorText ?? ''}`);
    });
    page.on('response', (response) => {
      if (response.status() >= 400)
        problems.push(`${String(response.status())}: ${response.url()}`);
    });

    await use(page);

    expect(external).toEqual([]);
    if (!allowErrors) expect(problems).toEqual([]);
  },
});

export { expect };
