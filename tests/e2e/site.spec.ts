import { expect, expectNoHorizontalOverflow, isWide, test } from './fixtures.ts';

test.describe('navigation', () => {
  test('the header shows the logo of the tab before the name and links to every page', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.navbar__brand')).toHaveText('Ethical Tools 4 AI');
    await expect(page.locator('.navbar__brand .brand-mark')).toBeVisible();
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', 'favicon.svg');
    const icon = await page.request.get('./favicon.svg');
    expect(icon.ok()).toBe(true);
    const toggle = page.getByRole('button', { name: 'Open menu' });
    if (await toggle.isVisible()) await toggle.click();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Table' }).click();
    await expect(page).toHaveURL(/all-tools\.html/);
    // Checked through the DOM: on phones the collapsed menu is not in the accessibility tree.
    await expect(page.locator('#site-nav a[data-nav="all-tools"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#site-nav a[data-nav="about"]')).not.toHaveAttribute('aria-current', 'page');
  });

  test('the mobile menu opens, closes with Escape and returns focus', async ({ page }) => {
    await page.goto('./');
    const toggle = page.getByRole('button', { name: 'Open menu' });
    test.skip(!(await toggle.isVisible()), 'the menu is always visible on wide screens');
    await toggle.click();
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
  });

  test('the skip link moves to the main content', async ({ page, browserName, isMobile }) => {
    test.skip(browserName === 'webkit' || isMobile, 'Safari does not focus links with Tab by default');
    await page.goto('./about.html');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await skip.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  test('the custom 404 page is self-contained and links back home', async ({ page }) => {
    // GitHub Pages serves 404.html for any missing path; the preview server does not emulate that.
    await page.goto('./404.html');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to the typology' })).toHaveAttribute('href', '/');
  });
});

test.describe('about page', () => {
  test('presents the six members, the project and the article', async ({ page }) => {
    await page.goto('./about.html');
    await expect(page.getByRole('heading', { level: 1, name: 'Team' })).toBeVisible();
    const members = page.locator('.member');
    await expect(members).toHaveCount(6);
    for (const image of await page.locator('img.member__photo').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    }
    if (isWide(page)) {
      // Three cards per row, like the original two rows of three.
      const tops = await members.evaluateAll((items) =>
        items.map((item) => Math.round(item.getBoundingClientRect().top)),
      );
      expect(new Set(tops.slice(0, 3)).size).toBe(1);
      expect(tops[3]).toBeGreaterThan(tops[0]!);
    }
    await expect(page.getByRole('link', { name: 'ricardo.ortegab@autonoma.edu.co' }).first()).toHaveAttribute(
      'href',
      'mailto:ricardo.ortegab@autonoma.edu.co',
    );
    await expect(page.getByRole('heading', { name: 'Suggest a tool' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Read the article' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.1007/s10462-024-10740-3',
    );
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('about page layout', () => {
  test('keeps the contact of the members aligned and the photos undistorted', async ({ page }) => {
    await page.goto('./about.html');
    const tops = await page
      .locator('.member__contact')
      .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top + window.scrollY)));
    const perRow = isWide(page, 960) ? 3 : isWide(page, 680) ? 2 : 1;
    // The separators and icons of the cards of a row are at the same height.
    for (let start = 0; start < tops.length; start += perRow) {
      expect(new Set(tops.slice(start, start + perRow)).size, `row starting at member ${start + 1}`).toBe(1);
    }
    // One member per row: square photos, never stretched to the height of the card.
    if (perRow === 1) {
      const sizes = await page
        .locator('img.member__photo')
        .evaluateAll((items) => items.map((item) => [item.clientWidth, item.clientHeight]));
      for (const [width, height] of sizes) expect(Math.abs(width! - height!)).toBeLessThanOrEqual(1);
    }
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('assets', () => {
  test('the original CSV can be downloaded from the site', async ({ request }) => {
    const response = await request.get('./csv/final_resources_v2.csv');
    expect(response.ok()).toBe(true);
    expect((await response.text()).startsWith('ID,Name,Article / Other Name')).toBe(true);
  });

  test('the footer links to the repository, not to the website itself', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('footer').getByRole('link', { name: 'Source code on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/Ricardo-OB/tools4responsibleai',
    );
  });
});
