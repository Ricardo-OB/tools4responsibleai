import { expect, expectNoHorizontalOverflow, isWide, test, toolById, tools } from './fixtures.ts';

const rows = 'tbody tr[data-tool]';

test.describe('table of all tools', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./all-tools.html');
  });

  test('lists every tool with the essential columns and the task key', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'All Tools' })).toBeVisible();
    await expect(page.locator('[data-task-key] .task-pill')).toHaveCount(8);
    await expect(page.locator('[data-task-key]')).toContainText('Time Series');
    await expect(page.locator(rows)).toHaveCount(tools.length);
    await expect(page.locator('thead th')).toHaveCount(13);
    await expect(page.locator('thead th.col-extra').first()).toBeHidden();
    await expect(page.locator('[data-table-summary]')).toHaveText(`${tools.length} tools`);
    await expectNoHorizontalOverflow(page);
  });

  test('shows the other columns of Appendix A on request', async ({ page }) => {
    test.skip(!isWide(page, 1100), 'below 1100 px the rows are cards with the essential fields');
    await page.getByRole('button', { name: 'All columns' }).click();
    await expect(page.getByRole('button', { name: 'All columns' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('columnheader', { name: 'Authors / owners' })).toBeVisible();
    await expect(page.locator('tr[data-tool="6"] td.col-extra a')).toHaveCount(1 + toolById.get(6)!.links.length);
  });

  test('pairs each stage with its principle, as the parallel lists of the spreadsheet', async ({ page }) => {
    const tool = toolById.get(101)!;
    const pairs = page.locator('tr[data-tool="101"] .col-pairs li');
    await expect(pairs).toHaveCount(tool.placements.length);
    // Non-maleficence in Planning (the original diagram drew this dot in Business).
    await expect(pairs.nth(1)).toHaveText(/^Planning.*· Non-maleficence$/);
    await expect(pairs.last()).toHaveText('All stages· Governance');
  });

  test('searches by name', async ({ page }) => {
    await page.getByLabel('Search').fill('audit-AI');
    await expect(page.locator(rows)).toHaveCount(1);
    await expect(page.locator(rows).first()).toHaveAttribute('data-tool', '143');
  });

  test('combines filters, including the extra ones, and keeps them in the URL', async ({ page }) => {
    await page.getByLabel('Principle', { exact: true }).selectOption('autonomy');
    await expect(page.locator(rows)).toHaveCount(tools.filter((tool) => tool.principles.includes('autonomy')).length);

    await page.getByRole('button', { name: 'More filters' }).click();
    await page.getByLabel('Type of resource', { exact: true }).selectOption('technical');
    const technical = ['App', 'Code', 'Dataset', 'Program', 'Voice Assistant'];
    const expected = tools.filter(
      (tool) => tool.principles.includes('autonomy') && tool.types.some((type) => technical.includes(type)),
    ).length;
    await expect(page.locator(rows)).toHaveCount(expected);
    await expect(page.getByRole('button', { name: 'More filters (1)' })).toHaveAttribute('aria-expanded', 'true');
    await expect(page).toHaveURL(/principle=autonomy&category=technical/);

    await page.reload();
    await expect(page.locator(rows)).toHaveCount(expected);
    await expect(page.getByLabel('Type of resource', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.locator(rows)).toHaveCount(tools.length);
  });

  test('sorts by the column headers, or with the menu when rows are cards', async ({ page }) => {
    const newest = String(Math.max(...tools.map((tool) => tool.year)));
    const oldest = String(Math.min(...tools.map((tool) => tool.year)));
    if (isWide(page, 1100)) {
      const year = page.getByRole('columnheader', { name: /year/i });
      // Years start with the newest, as people usually look for recent tools.
      await year.getByRole('button').click();
      await expect(year).toHaveAttribute('aria-sort', 'descending');
      await expect(page.locator(rows).first().locator('td.col-year')).toHaveText(newest);
      await year.getByRole('button').click();
      await expect(year).toHaveAttribute('aria-sort', 'ascending');
      await expect(page.locator(rows).first().locator('td.col-year')).toHaveText(oldest);
    } else {
      await page.getByLabel('Sort by').selectOption('year:desc');
      await expect(page.locator(rows).first().locator('td.col-year')).toHaveText(newest);
    }
    await expect(page).toHaveURL(/sort=year/);
  });

  test('shows the active filters as chips that remove them, and highlights the search', async ({ page }) => {
    await page.goto('./all-tools.html?principle=autonomy&q=privacy');
    const chips = page.locator('[data-chips] .chip');
    await expect(chips).toHaveCount(2);
    await expect(page.locator('tbody mark').first()).toHaveText(/privacy/i);
    await page.getByRole('button', { name: 'Remove filter: Principle: Autonomy' }).click();
    await expect(chips).toHaveCount(1);
    await expect(page).not.toHaveURL(/principle=/);
    await page.getByRole('button', { name: /Remove filter: Search/ }).click();
    await expect(page.locator('[data-chips]')).toBeHidden();
    await expect(page.locator(rows)).toHaveCount(tools.length);
  });

  test('offers to clear the filters when nothing matches', async ({ page }) => {
    await page.getByLabel('Search').fill('zzzz no such tool');
    await expect(page.locator('[data-table-empty]')).toBeVisible();
    await page.locator('[data-table-empty]').getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.locator(rows)).toHaveCount(tools.length);
  });

  test('opens the card of a tool in a dialog, from its name or its row', async ({ page }) => {
    await page.getByLabel('Search').fill('#6');
    await expect(page.locator(rows)).toHaveCount(1);
    await page.getByRole('button', { name: toolById.get(6)!.name }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('.tool-card')).toBeVisible();
    // Both links of tool 6 are separate links (they were merged into one broken link).
    await expect(dialog.locator('.tool-card__links a')).toHaveCount(1 + toolById.get(6)!.links.length);
    await expect(page).toHaveURL(/tool=6/);
    await dialog.getByRole('button', { name: /close the card/i }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: toolById.get(6)!.name })).toBeFocused();

    await page.locator('tr[data-tool="6"] td.col-year').click();
    await expect(dialog.locator('.tool-card')).toBeVisible();
  });

  test('shows "Time Series" tasks correctly (they rendered as "undefined")', async ({ page }) => {
    const tool = tools.find((item) => item.tasks.includes('TS'))!;
    await page.goto(`./all-tools.html?tool=${tool.id}`);
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('.task-pill[title="Time Series"]')).toContainText('TS');
    await expect(dialog).not.toContainText('undefined');
  });
});
