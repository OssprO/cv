import { expect, test } from '../support/test.ts';

/** The nonce a Content-Security-Policy allows scripts with. */
const nonceOf = (policy: string | undefined): string | undefined =>
  /script-src [^;]*'nonce-([^']+)'/.exec(policy ?? '')?.[1];

test('gives every page load a new nonce, on its scripts and styles', async ({ request }) => {
  const first = await request.get('/');
  const second = await request.get('/');
  const nonce = nonceOf(first.headers()['content-security-policy']);

  expect(nonce).toMatch(/^[0-9a-f]{32}$/);
  expect(nonceOf(second.headers()['content-security-policy'])).not.toBe(nonce);
  const html = await first.text();
  const tags = html.match(/<(script|style)\b[^>]*>/g) ?? [];
  expect(tags.length).toBeGreaterThan(0);
  for (const tag of tags) expect(tag).toContain(`nonce="${nonce ?? ''}"`);
  // Where Angular reads it from, for the styles it adds itself (HTML lowercases the name).
  expect(html).toContain(`ngcspnonce="${nonce ?? ''}"`);
  expect(html).not.toContain('CSP_NONCE');
});

test('styles the page only through its own files and the nonce', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();

  // Angular adds its components' styles as <style> elements, each with the page's nonce.
  const unsigned = await page.evaluate(
    () => [...document.querySelectorAll('style')].filter((style) => !style.nonce).length,
  );
  expect(unsigned).toBe(0);
});

test('loads its own Open Sans', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();

  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((font) => font.status === 'loaded')
      .map((font) => `${font.family} ${font.weight}`);
  });
  expect(loaded).toEqual(
    expect.arrayContaining(['Open Sans 300', 'Open Sans 400', 'Open Sans 600']),
  );
});

test.describe('what the policy refuses', () => {
  test.use({ allowErrors: true });

  test('a style attribute and a script without the nonce', async ({ page }) => {
    const refused: string[] = [];
    page.on('console', (message) => {
      if (message.text().includes('Content Security Policy')) refused.push(message.text());
    });
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    const result = await page.evaluate(() => {
      const probe = document.createElement('p');
      probe.setAttribute('style', 'color: rgb(255, 0, 0)');
      document.body.append(probe);
      const script = document.createElement('script');
      script.textContent = 'document.body.dataset.injected = "yes"';
      document.body.append(script);
      return {
        color: getComputedStyle(probe).color,
        injected: document.body.getAttribute('data-injected') ?? 'no',
      };
    });

    expect(result).toEqual({
      color: expect.not.stringMatching('rgb\\(255, 0, 0\\)'),
      injected: 'no',
    });
    await expect.poll(() => refused.length).toBeGreaterThanOrEqual(2);
  });
});
