import { expect, test, type Page } from '@playwright/test';

async function register(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await page.locator('input[type="text"]').fill('Appearance E2E User');
  await page.locator('input[type="email"]').fill(
    `e2e-appearance-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`,
  );
  await page.locator('input[type="password"]').nth(0).fill('e2e-password');
  await page.locator('input[type="password"]').nth(1).fill('e2e-password');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByTestId('sidebar')).toBeVisible();
}

test('[appearance] dark mode persists across reload; the phone drawer and Settings stay usable', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));

  await register(page);
  await page.keyboard.press('Control+k');
  await page.getByTestId('global-quick-capture-input').fill('Kiểm tra giao diện tiếng Việt');
  await page.getByTestId('global-quick-capture-submit').click();
  await expect(page.getByTestId('global-quick-capture')).toBeHidden();
  await expect(page.getByText('Kiểm tra giao diện tiếng Việt', { exact: true })).toBeVisible();

  // The header toggle flips the *resolved* appearance on every click, so at
  // most two clicks land on dark whatever the browser's OS preference is.
  const themeToggle = page.getByTestId('theme-toggle');
  const html = page.locator('html');
  await themeToggle.click();
  if (!(await html.evaluate(el => el.classList.contains('dark')))) await themeToggle.click();
  await expect(html).toHaveClass(/dark/);
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');

  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await expect(page.getByTestId('sidebar')).toBeVisible();

  // Settings → Appearance offers light / dark / system and the density.
  await page.getByTestId('user-menu').click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByTestId('settings-tab-appearance').click();
  await page.getByTestId('theme-switcher').getByText('Light', { exact: true }).click();
  await expect(html).not.toHaveClass(/dark/);
  await page.getByTestId('density-toggle').getByText('Compact', { exact: true }).click();
  await expect(html).toHaveAttribute('data-density', 'compact');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Phones: the sidebar becomes a drawer behind the menu button.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByTestId('menu-toggle').click();
  await expect(page.getByRole('dialog').getByTestId('sidebar')).toBeVisible();
  await page.getByRole('dialog').getByRole('link', { name: /Calendar/ }).click();
  await expect(page).toHaveURL(/\/calendar/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(pageErrors).toEqual([]);
});
