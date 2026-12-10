import { AxeBuilder } from '@axe-core/playwright';

import { PROFILE } from '../fixtures/cv.ts';
import { expect, test } from '../support/test.ts';

// The WCAG 2.1 A and AA rules that axe checks automatically.
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

for (const locale of ['es-MX', 'en-US'] as const) {
  test(`meets WCAG 2.1 AA in ${locale}`, async ({ page }) => {
    await page.goto('/');
    if (locale === 'en-US') await page.getByRole('button', { name: 'English Version' }).click();
    await expect(page.locator('h1')).toHaveText(PROFILE.name[locale]);

    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    const found = violations.map(
      (v) =>
        `${v.id} (${v.impact ?? ''}): ${v.nodes.map((node) => node.target.join(' ')).join(', ')}`,
    );
    expect(found).toEqual([]);
  });
}
