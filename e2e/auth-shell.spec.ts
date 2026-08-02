import { expect, test } from '@playwright/test';

// Each Playwright test runs in a fresh, isolated browser context, so localStorage is
// already empty at the start of every test — no explicit clearing needed.

test.describe('mobile nav fallback', () => {
  // Forces a narrow viewport regardless of project, so this exercises the
  // $bp-cards-2col breakpoint below which the topbar's inline nav is hidden.
  test.use({ viewport: { width: 375, height: 800 } });

  test('Dashboard/Sessions are reachable from the account menu below the nav breakpoint', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByTestId('try-as-guest').click();
    await expect(page).toHaveURL(/\/app\/dashboard$/);

    // The inline topbar nav is CSS-hidden below the breakpoint at this viewport width...
    await expect(page.locator('nav[aria-label="Main"]')).toHaveCSS('display', 'none');

    // ...but the same links are reachable via the account menu.
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sessions' }).click();
    await expect(page).toHaveURL(/\/app\/sessions$/);

    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Dashboard' }).click();
    await expect(page).toHaveURL(/\/app\/dashboard$/);
  });
});

test('landing → try as guest → dashboard shows seeded data', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByTestId('try-as-guest').click();

  await expect(page).toHaveURL(/\/app\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByText('6 skill(s) tracked.')).toBeVisible();
  await expect(page.getByText(/exploring as a guest/i)).toBeVisible();
});

test('sign up → sign out → sign in → per-account data persists', async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  const password = 'hunter22222';

  await page.goto('/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign up free' }).click();

  await expect(page).toHaveURL(/\/app\/dashboard$/);
  await expect(page.getByText('0 skill(s) tracked.')).toBeVisible();

  // Seed a skill directly into this account's namespaced localStorage key (`Auth` scopes
  // each account's `LocalStorageAdapter` under `slt:<accountId>:*` — see
  // src/app/core/services/auth.ts and src/app/core/storage/local-storage-adapter.ts) to
  // prove data written under one account survives a sign-out/sign-in round trip, rather
  // than only re-checking the empty state a broken store would also produce.
  const accountId: string = await page.evaluate((accountEmail: string) => {
    const accounts = JSON.parse(localStorage.getItem('slt:_auth:accounts') ?? '[]') as Array<{
      id: string;
      email: string;
    }>;
    const account = accounts.find((candidate) => candidate.email === accountEmail);
    if (!account) throw new Error('Signed-up account not found in accounts list');

    const skill = {
      id: crypto.randomUUID(),
      name: 'E2E Seeded Skill',
      color: '#059669',
      goal: null,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(`slt:${account.id}:skills`, JSON.stringify([skill]));
    return account.id;
  }, email);
  expect(accountId).toBeTruthy();

  // Reload so SkillsStore re-reads the seeded skill from storage into its in-memory
  // signal — otherwise sign-out's pre-swap flush (see Auth.switchStorage) would
  // overwrite the seeded key with the stale empty in-memory state.
  await page.reload();
  await expect(page.getByText('1 skill(s) tracked.')).toBeVisible();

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
  await expect(page.getByText('1 skill(s) tracked.')).toBeVisible();
});
