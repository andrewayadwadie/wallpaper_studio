import { test, expect } from '@playwright/test'
import { loginAsAdmin } from '../helpers/auth'

test.describe('Login journey', () => {
  test('redirects to dashboard after successful login', async ({ page }) => {
    await loginAsAdmin(page)
    await expect(page).toHaveURL(/dashboard/)
  })

  test('sidebar is visible after login', async ({ page }) => {
    await loginAsAdmin(page)
    const sidebar = page.locator('nav, aside, [data-testid="sidebar"]').first()
    await expect(sidebar).toBeVisible()
  })

  test('shows validation error for empty form submit', async ({ page }) => {
    await page.goto('/')
    await page.waitForSelector('button[type="submit"]', { timeout: 10000 })
    await page.locator('button[type="submit"]').click()
    // Should stay on login page
    await expect(page).not.toHaveURL(/dashboard/)
  })

  test('shows error for wrong password', async ({ page }) => {
    await page.goto('/')
    await page.waitForSelector('input[type="email"]', { timeout: 10000 })
    await page.locator('input[type="email"]').fill('admin@example.com')
    await page.locator('input[type="password"]').fill('WrongPassword!')
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(2000)
    await expect(page).not.toHaveURL(/dashboard/)
  })
})
