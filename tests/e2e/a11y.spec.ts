import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

/** WCAG 2.2 A/AA audit with axe-core; reports every violation with its targets. */
async function audit(page: Page) {
  // Measure the final colours, not a frame of an entrance animation.
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'));
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.slice(0, 5).map((node) => node.target.join(' ')),
  }));
}

test.describe('accessibility (axe, WCAG 2.2 AA)', () => {
  for (const path of ['./', './all-tools.html', './about.html', './es/', './es/all-tools.html', './es/about.html']) {
    test(`no violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.locator('footer').waitFor();
      expect(await audit(page)).toEqual([]);
    });
  }

  test('no violations with a selection, a card and a comparison open', async ({ page }) => {
    await page.goto('./?stage=evaluation&principle=justice&tool=143&pinned=6,12');
    await page.locator('.tool-card[data-tool="143"]').waitFor();
    await page.locator('[data-pins-cards] .tool-card').nth(1).waitFor();
    expect(await audit(page)).toEqual([]);
  });

  test('no violations with every tool listed', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Show all' }).click();
    await page.locator('[data-results] [data-open]').first().waitFor();
    expect(await audit(page)).toEqual([]);
  });

  test('no violations in the table dialog', async ({ page }) => {
    await page.goto('./all-tools.html?tool=1');
    await page.getByRole('dialog').waitFor();
    expect(await audit(page)).toEqual([]);
  });
});
