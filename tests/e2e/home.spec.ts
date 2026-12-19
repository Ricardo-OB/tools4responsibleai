import type { Page } from '@playwright/test';
import { getPrinciple, getStage, type PrincipleId, type StageId } from '../../src/data/taxonomy.ts';
import { expect, expectNoHorizontalOverflow, isWide, test, toolById, tools } from './fixtures.ts';

const totalDots = tools.reduce((sum, tool) => sum + tool.placements.length, 0);
const summary = '[data-summary]';
const results = '[data-results] [data-open]';
const pinned = '[data-pins-cards] .tool-card';

/** The card of a tool opens in the side panel on wide screens and in a dialog on narrow ones. */
const panelBeside = (page: Page) => isWide(page, 1180);
const openCard = (page: Page) => page.locator(panelBeside(page) ? '.panel .tool-card' : 'dialog[open] .tool-card');

test.describe('home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
  });

  test('keeps the original intro, with the key figures and the guide, without overflowing', async ({ page }) => {
    await expect(page).toHaveTitle('Ethical Tools 4 AI');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Tools to Develop');
    await expect(page.getByRole('link', { name: 'See Typology' })).toHaveAttribute('href', '#typology');
    await expect(page.getByRole('link', { name: 'Cite as' })).toHaveAttribute('href', '#cite');
    await expect(page.locator('.facts dd').first()).toHaveText(String(tools.length));
    const years = tools.map((tool) => tool.year);
    await expect(page.locator('[data-stat="years"]')).toHaveText(`${Math.min(...years)}–${Math.max(...years)}`);
    await expect(page.getByRole('heading', { name: 'How to use it' })).toBeVisible();
    await expect(page.locator('.step')).toHaveCount(3);
    await expectNoHorizontalOverflow(page);
  });

  test('animates the title letter by letter, as the original site did', async ({ page }) => {
    await expect(page.locator('.word')).toHaveCount(3);
    await expect(page.locator('.word').nth(1).locator('.letter.in')).not.toHaveCount(0, { timeout: 4000 });
  });

  test('shows a static title when the user prefers reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('./');
    await expect(page.locator('.word')).toHaveCount(1);
    await expect(page.locator('.word.is-static')).toHaveText('a Responsible');
    await context.close();
  });

  test('draws one dot per stage–principle pair, with the ring badges, also on phones', async ({ page }) => {
    await expect(page.locator('.dot')).toHaveCount(totalDots);
    await expect(page.locator('.cell')).toHaveCount(31);
    await expect(page.locator('.badge text')).toHaveText(['E', 'J', 'Non M', 'B', 'A', 'G']);
    await expect(page.locator('.stage-label')).toHaveCount(6);
    await expect(page.locator('.diagram__svg')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('starts from the number of tools per principle and per stage (Table 5 of the article)', async ({ page }) => {
    const row = (kind: string, id: string) => page.locator(`.bar-row[data-${kind}="${id}"] .bar-row__count`);
    await expect(row('principle', 'explicability')).toHaveText('124 tools');
    await expect(row('principle', 'justice')).toHaveText('167 tools');
    await expect(row('principle', 'governance')).toHaveText('26 tools');
    await expect(row('stage', 'evaluation')).toHaveText('159 tools');
    await expect(row('stage', 'deployment')).toHaveText('72 tools');

    await page.locator('.bar-row[data-principle="justice"]').click();
    await expect(page.locator(summary)).toHaveText('167 tools · Justice');
    await expect(page.locator('.dot.is-match')).toHaveCount(
      tools.reduce((sum, tool) => sum + tool.placements.filter((p) => p.principle === 'justice').length, 0),
    );
  });

  test('filters by stage and principle with the selectors and lists the tools', async ({ page }) => {
    await page.selectOption('#filter-stage', 'evaluation');
    await page.selectOption('#filter-principle', 'justice');
    await expect(page.locator(summary)).toHaveText('58 tools · Justice · Performance evaluation');
    await expect(page.locator('.dot.is-match')).toHaveCount(58);
    await expect(page.locator('.badge.is-active')).toHaveAttribute('data-principle', 'justice');
    await expect(page.locator('.cell[aria-pressed="true"]')).toHaveAttribute('data-stage', 'evaluation');
    await expect(page).toHaveURL(/stage=evaluation&principle=justice/);

    // Long lists come in pages of 50.
    await expect(page.locator(results)).toHaveCount(50);
    await page.getByRole('button', { name: 'Show more (8 left)' }).click();
    await expect(page.locator(results)).toHaveCount(58);
    await expect(page.locator(results).nth(50)).toBeFocused();

    await page.reload();
    await expect(page.locator('#filter-principle')).toHaveValue('justice');
    await expect(page.locator(summary)).toContainText('58 tools');
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(page.locator(summary)).toHaveText(`${tools.length} tools in the typology`);
    await expect(page.locator('.bar-row')).toHaveCount(12);
    await expect(page).not.toHaveURL(/stage=/);
  });

  test('selects an area or a ring by clicking the diagram', async ({ page }) => {
    // Hit-testing the shapes is the browser's job: dispatch the click on them.
    await page.locator('.cell[data-principle="justice"][data-stage="planning"]').dispatchEvent('click');
    await expect(page.locator(summary)).toHaveText('40 tools · Justice · Planning and design');
    await expect(page.locator('#filter-stage')).toHaveValue('planning');
    await page.locator('.badge[data-principle="autonomy"]').dispatchEvent('click');
    await expect(page.locator('#filter-principle')).toHaveValue('autonomy');
  });

  test('tapping a dot selects its area: dots are too small to aim at with a finger', async ({ page }) => {
    test.skip(!(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)), 'touch screens only');
    const dot = page.locator('.dot[data-tool="143"]').first();
    const principle = (await dot.getAttribute('data-principle')) as PrincipleId;
    const stage = (await dot.getAttribute('data-stage')) as StageId;
    const count = tools.filter((tool) =>
      tool.placements.some((placement) => placement.principle === principle && placement.stage === stage),
    ).length;
    await dot.scrollIntoViewIfNeeded();
    await dot.tap({ force: true });
    await expect(page.locator(summary)).toHaveText(
      `${count} tools · ${getPrinciple(principle).label} · ${getStage(stage).label}`,
    );
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('can be driven with the keyboard', async ({ page }) => {
    await page.locator('.cell[tabindex="0"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.cell[data-principle="explicability"][data-stage="planning"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.cell[data-principle="justice"][data-stage="planning"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator(summary)).toHaveText('40 tools · Justice · Planning and design');
  });

  test('hides the dots outside the range of tool IDs', async ({ page }) => {
    await page.selectOption('#filter-range', '301-352');
    const visible = tools.filter((tool) => tool.id >= 301).reduce((sum, tool) => sum + tool.placements.length, 0);
    await expect(page.locator('.dot:not(.is-out)')).toHaveCount(visible);
    const shown = tools.filter((tool) => tool.id >= 301).length;
    await expect(page.locator(summary)).toHaveText(`${shown} tools in the typology (IDs 301–352)`);
    await expect(page).toHaveURL(/range=301-352/);
  });

  test('searches by name and by id', async ({ page }) => {
    await page.getByLabel('Search').fill('audit-AI');
    await expect(page.locator(summary)).toHaveText('1 tool · “audit-AI”');
    await page.getByLabel('Search').fill('#345');
    await expect(page.locator(results)).toHaveCount(1);
    await expect(page.locator(results)).toContainText(toolById.get(345)!.name);
  });

  test('opens the card of a tool from the list and goes back to it', async ({ page }) => {
    await page.getByLabel('Search').fill('audit-AI');
    await expect(page.locator(summary)).toHaveText('1 tool · “audit-AI”');
    await page.locator(results).first().click();
    const card = openCard(page);
    await expect(card.getByRole('heading', { name: 'audit-AI' })).toBeVisible();
    // The stage lists the principle it is paired with (it was drawn in the wrong stage before).
    await expect(card.locator('li', { hasText: 'Performance evaluation' }).locator('.principle-pill')).toHaveText(
      'Justice',
    );
    await expect(page.locator('.markers--current .marker')).toHaveCount(toolById.get(143)!.placements.length);
    await expect(page).toHaveURL(/tool=143/);

    if (panelBeside(page)) await page.getByRole('button', { name: 'Back to the list' }).click();
    else await card.getByRole('button', { name: /close the card/i }).click();
    await expect(card).toHaveCount(0);
    await expect(page.locator(results).first()).toBeFocused();
    await expect(page).not.toHaveURL(/tool=/);
  });

  test('opens a tool by clicking its dot, and names it on hover', async ({ page }) => {
    test.skip(!panelBeside(page), 'needs a mouse and room for the panel beside the diagram');
    const dot = page.locator('.dot[data-tool="40"]').first();
    await dot.hover();
    await expect(page.locator('.markers--hot .marker text')).toHaveText('40');
    await expect(page.locator('.diagram .tooltip')).toHaveText(toolById.get(40)!.name);
    await dot.click();
    await expect(openCard(page).getByRole('heading', { name: toolById.get(40)!.name })).toBeVisible();

    await page.locator('.badge[data-principle="justice"]').hover();
    await expect(page.locator('.badge[data-principle="justice"] text')).toHaveText('Justice');
  });

  test('pins up to four cards under the diagram, replacing the oldest one', async ({ page }) => {
    await expect(page.locator('[data-pins-empty]')).toBeVisible();
    await page.goto('./?pinned=5,7,12,26');
    await expect(page.locator(pinned)).toHaveCount(4);
    await expect(page.locator('[data-pins-empty]')).toBeHidden();
    await expect(page.locator('[data-pins-count]')).toHaveText('(4 of 4)');
    await expect(page.locator('.markers--open .marker')).toHaveCount(
      [5, 7, 12, 26].reduce((sum, id) => sum + toolById.get(id)!.placements.length, 0),
    );

    await page.getByLabel('Search').fill('#40');
    await page.locator(results).first().click();
    const toggle = openCard(page).getByRole('button', { name: 'Pin', exact: true });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.toast')).toContainText('tool 5 was unpinned');
    await expect(page.locator(pinned)).toHaveCount(4);
    await expect(page.locator('[data-pins-cards] .tool-card[data-tool="5"]')).toHaveCount(0);
    await expect(page).toHaveURL(/pinned=7%2C12%2C26%2C40/);
    // On narrow screens the card is a modal dialog: close it to reach the pinned cards.
    if (!panelBeside(page))
      await openCard(page)
        .getByRole('button', { name: /close the card/i })
        .click();

    await page.locator('[data-pins-cards] .tool-card[data-tool="7"]').getByRole('button', { name: /unpin/i }).click();
    await expect(page.locator(pinned)).toHaveCount(3);
    await page.getByRole('button', { name: 'Unpin all' }).click();
    await expect(page.locator(pinned)).toHaveCount(0);
    await expect(page.locator('[data-pins-empty]')).toBeVisible();
  });

  test('zooms the diagram with the buttons and resets it', async ({ page }) => {
    const level = page.locator('[data-zoom-level]');
    const zoomIn = page.getByRole('button', { name: 'Zoom in' });
    const zoomOut = page.getByRole('button', { name: 'Zoom out' });
    await expect(level).toHaveText('100%');
    await expect(zoomOut).toBeDisabled();
    await zoomIn.click();
    await expect(level).toHaveText('160%');
    await expect(page.locator('.diagram')).toHaveClass(/is-zoomed/);
    await expect(zoomOut).toBeEnabled();
    await zoomIn.click();
    await zoomIn.click();
    await expect(level).toHaveText('400%');
    await expect(zoomIn).toBeDisabled();
    // The view box shows a quarter of the diagram once the zoom animation ends.
    await expect
      .poll(async () => Number((await page.locator('.diagram__svg').getAttribute('viewBox'))!.split(' ')[2]))
      .toBeCloseTo(870 / 4, 0);
    await page.getByRole('button', { name: 'Reset the view' }).click();
    await expect(level).toHaveText('100%');
    await expect(page.locator('.diagram')).not.toHaveClass(/is-zoomed/);
  });

  test('zooms with the keyboard and keeps the areas clickable when zoomed', async ({ page }) => {
    await page.locator('.cell[tabindex="0"]').focus();
    await page.keyboard.press('+');
    await expect(page.locator('[data-zoom-level]')).toHaveText('160%');
    await page.keyboard.press('Enter');
    await expect(page.locator(summary)).toContainText('Explicability · Business and problem understanding');
    await page.keyboard.press('0');
    await expect(page.locator('[data-zoom-level]')).toHaveText('100%');
  });

  test('deep links open the card of a tool', async ({ page }) => {
    await page.goto('./?tool=345');
    const card = openCard(page);
    await expect(card).toHaveAttribute('data-tool', '345');
    await expect(card.locator('li', { hasText: 'Collection, understanding and preparation of data' })).toContainText(
      'Justice',
    );
  });

  test('"Try this example" follows the example of the guide', async ({ page }) => {
    await expect(page.locator('.case')).toContainText('credit applications');
    await expect(page.locator('.step__example')).toHaveCount(3);
    await page.getByRole('button', { name: 'Try this example' }).click();
    await expect(page.locator(summary)).toHaveText('58 tools · Justice · Performance evaluation');
    await expect(openCard(page).getByRole('heading', { name: 'Fairlearn' })).toBeVisible();
    await expect(page).toHaveURL(/tool=116/);
  });

  test('explains the rings, the sections and the symbols of the cards', async ({ page }) => {
    const glossary = page.locator('[data-glossary]');
    await expect(glossary.locator('#glossary-principles + dl > div')).toHaveCount(6);
    await expect(glossary.locator('#glossary-stages + dl > div')).toHaveCount(6);
    await expect(glossary.locator('.task-pill')).toHaveCount(8);
    await expect(glossary).toContainText('Time Series');
  });

  test('cites the article in APA and BibTeX', async ({ page, context, browserName }) => {
    const apa = page.getByRole('tab', { name: 'APA' });
    const bibtex = page.getByRole('tab', { name: 'BibTeX' });
    await expect(apa).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#cite-apa')).toContainText('Artificial Intelligence Review, 57');
    await apa.focus();
    await page.keyboard.press('ArrowRight');
    await expect(bibtex).toBeFocused();
    await expect(bibtex).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#cite-bibtex')).toBeVisible();
    await expect(page.locator('#cite-apa')).toBeHidden();

    test.skip(browserName !== 'chromium', 'clipboard permissions are only scriptable in Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect(page.locator('.toast')).toHaveText('BibTeX citation copied');
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toMatch(/^@article\{OrtegaBolanos2024,/);
    expect(text.match(/\byear\s*=/g)).toHaveLength(1);
    expect(text).toContain('number  = {5}');
  });
});
