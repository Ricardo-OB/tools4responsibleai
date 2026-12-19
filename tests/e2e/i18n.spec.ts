import { expect, test, tools } from './fixtures.ts';

test.describe('Spanish version', () => {
  test('the home page is in Spanish, with the same data', async ({ page }) => {
    await page.goto('./es/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page).toHaveTitle(/Herramientas para una IA responsable/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Herramientas para desarrollar');
    await expect(page.locator('#site-nav a[data-nav="index"]')).toHaveText('Inicio');
    await expect(page.locator('.badge text')).toHaveText(['E', 'J', 'No M', 'B', 'A', 'G']);
    await expect(page.locator('.dot')).toHaveCount(tools.reduce((sum, tool) => sum + tool.placements.length, 0));

    await page.selectOption('#filter-stage', 'evaluation');
    await page.selectOption('#filter-principle', 'justice');
    await expect(page.locator('[data-summary]')).toHaveText('58 herramientas · Justicia · Evaluación del desempeño');
    await page.locator('[data-results] [data-open]').first().click();
    const card = page.locator('.panel .tool-card, dialog[open] .tool-card').first();
    await expect(card).toContainText('Nivel de desarrollo');
    await expect(card.getByRole('button', { name: 'Fijar', exact: true })).toBeVisible();
  });

  test('searches the translated values too', async ({ page }) => {
    await page.goto('./es/all-tools.html');
    await page.getByLabel('Buscar').fill('privacidad');
    const privacy = tools.filter((tool) => tool.associatedPrinciples.includes('Privacy')).length;
    await expect(page.locator('tbody tr[data-tool]')).toHaveCount(privacy);
    await expect(page.locator('[data-table-summary]')).toHaveText(`${privacy} de ${tools.length} herramientas`);
  });

  test('the language switcher keeps the page and the selection', async ({ page }) => {
    await page.goto('./?stage=evaluation&principle=justice');
    await page.locator('[data-lang-link="es"]').click();
    await expect(page).toHaveURL(/\/es\/\?stage=evaluation&principle=justice/);
    await expect(page.locator('[data-summary]')).toContainText('58 herramientas');
    await expect(page.locator('[data-lang-link="es"]')).toHaveAttribute('aria-current', 'true');

    await page.goto('./es/about.html');
    await expect(page.getByRole('heading', { level: 1, name: 'Equipo' })).toBeVisible();
    await expect(page.locator('.member__role').first()).toHaveText('Ingeniero biomédico · Científico de datos');
    await page.locator('[data-lang-link="en"]').click();
    await expect(page).toHaveURL(/\/about\.html$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Team' })).toBeVisible();
  });

  test('both versions announce each other to search engines', async ({ page }) => {
    for (const path of ['./', './es/all-tools.html']) {
      await page.goto(path);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="es"]')).toHaveAttribute('href', /\/es\//);
    }
  });
});
