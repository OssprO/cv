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
 * The page with its clock fixed, nothing loaded from other sites (the web font), and a check,
 * after each test, that it logged no errors and got no failed or 4xx/5xx responses.
 */
export const test = base.extend<Options>({
  now: [TODAY, { option: true }],
  allowErrors: [false, { option: true }],
  page: async ({ page, now, allowErrors }, use) => {
    await page.clock.setFixedTime(new Date(now));
    await page.route(
      (url) => url.origin !== BASE_URL,
      (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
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

    if (!allowErrors) expect(problems).toEqual([]);
  },
});

export { expect };
