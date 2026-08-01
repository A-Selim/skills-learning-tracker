import { expect, test, type Page } from '@playwright/test';

const LIGHT_BG = '#fafaf8';
const DARK_BG = '#131614';

function readToken(page: Page, token: string): Promise<string> {
  return page.evaluate(
    (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    token,
  );
}

test('app boots without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');

  await expect(page.locator('app-root')).toBeAttached();
  expect(errors).toEqual([]);
});

test('brand fonts are applied', async ({ page }) => {
  await page.goto('/');

  const bodyFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(bodyFont).toContain('Inter Variable');
});

test.describe('theme tokens — system prefers light', () => {
  test.use({ colorScheme: 'light' });

  test('light tokens apply by default', async ({ page }) => {
    await page.goto('/');
    expect(await readToken(page, '--color-bg-primary')).toBe(LIGHT_BG);
  });

  test('an explicit dark choice overrides the system preference', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    expect(await readToken(page, '--color-bg-primary')).toBe(DARK_BG);
  });
});

test.describe('theme tokens — system prefers dark', () => {
  test.use({ colorScheme: 'dark' });

  test('dark tokens apply by default', async ({ page }) => {
    await page.goto('/');
    expect(await readToken(page, '--color-bg-primary')).toBe(DARK_BG);
  });

  // The case a manual toggle depends on: `:root:not([data-theme='light'])`.
  test('an explicit light choice overrides the system preference', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    expect(await readToken(page, '--color-bg-primary')).toBe(LIGHT_BG);
  });
});
