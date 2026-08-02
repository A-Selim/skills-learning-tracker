import { expect, test } from '@playwright/test';

// Each Playwright test runs in a fresh, isolated browser context, so localStorage is
// already empty at the start of every test — no explicit clearing needed.

test('landing → try as guest → dashboard shows seeded data', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByTestId('try-as-guest').click();

  await expect(page).toHaveURL(/\/app\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByText('6 skill(s) tracked.')).toBeVisible();
  await expect(page.getByText(/exploring as a guest/i)).toBeVisible();
});

test('sign up → sign out → sign in → data persists', async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  const password = 'hunter22222';

  await page.goto('/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign up free' }).click();

  await expect(page).toHaveURL(/\/app\/dashboard$/);

  // Sign out via the account menu.
  await page.getByRole('button', { name: email }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/');

  // Deep-linking into a guarded route while signed out redirects to sign-in with a
  // returnUrl, and signing in sends the user back to it.
  await page.goto('/app/dashboard');
  await expect(page).toHaveURL(/\/sign-in\?returnUrl=/);

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/app\/dashboard$/);
  await expect(page.getByText('0 skill(s) tracked.')).toBeVisible();
});
