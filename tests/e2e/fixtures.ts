import { readFileSync } from 'node:fs';
import { test as base, expect, type Page } from '@playwright/test';
import { parseTools } from '../../src/data/tools.ts';

/** The real dataset, to compute expected values instead of hard-coding them. */
export const { tools } = parseTools(readFileSync('csv/final_resources_v2.csv', 'utf8'));
export const toolById = new Map(tools.map((tool) => [tool.id, tool]));

/** Every test fails if the page logs an error or throws. */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await use(errors);
      expect(errors, 'errors logged by the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export function isWide(page: Page, width = 1024): boolean {
  return (page.viewportSize()?.width ?? 0) >= width;
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);
}
