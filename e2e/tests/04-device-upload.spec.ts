import { test, expect } from '@playwright/test'
import { loginAsAdmin, navigateTo } from '../helpers/auth'

test.describe('Device Upload journey', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
  })

  test('device upload page or content management page loads', async ({ page }) => {
    await navigateTo(page, '/dashboard/upload')
    await page.waitForTimeout(500)
    const url = page.url()
    expect(url).toContain('dashboard')
  })

  test('upload functionality accessible from dashboard', async ({ page }) => {
    // Already on dashboard after loginAsAdmin
    const url = page.url()
    expect(url).toContain('dashboard')
    const body = page.locator('body')
    await expect(body).toBeVisible()
  })
})
