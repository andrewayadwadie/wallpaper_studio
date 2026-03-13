import type { Page } from '@playwright/test'

const ADMIN_EMAIL = 'admin@example.com'
const ADMIN_PASSWORD = 'Admin1234!'

/**
 * Log in as the admin user. Fills the login form and waits for dashboard navigation.
 */
export async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto('/')
  await page.waitForSelector('input[type="email"]', { timeout: 10000 })
  await page.locator('input[type="email"]').fill(ADMIN_EMAIL)
  await page.locator('input[type="password"]').fill(ADMIN_PASSWORD)
  await page.locator('button[type="submit"]').click()
  await page.waitForURL('**/dashboard**', { timeout: 10000 })
  // Wait for auth state to settle
  await page.waitForLoadState('networkidle')
}

/**
 * Navigate within the SPA (client-side) to avoid losing Zustand auth state on full page reload.
 */
export async function navigateTo(page: Page, path: string): Promise<void> {
  // Use SPA link click instead of page.goto() to preserve auth state
  await page.evaluate((p: string) => {
    // TanStack Router listens to pushState changes
    window.history.pushState({}, '', p)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
  await page.waitForTimeout(500)
}

/**
 * Save the current authentication state to a file for reuse across tests.
 */
export async function saveAdminState(page: Page, storagePath: string): Promise<void> {
  await page.context().storageState({ path: storagePath })
}
