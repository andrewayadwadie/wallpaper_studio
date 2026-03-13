import { test, expect } from '@playwright/test'
import { loginAsAdmin, navigateTo } from '../helpers/auth'

const TEST_APP_NAME = `E2E Test App ${Date.now()}`

test.describe('App Management journey', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
    await navigateTo(page, '/dashboard/manage')
    await page.waitForTimeout(500)
  })

  test('manage apps page loads', async ({ page }) => {
    // Page should still be on dashboard (auth preserved via SPA nav)
    const url = page.url()
    expect(url).toContain('dashboard')
    const body = page.locator('body')
    await expect(body).toBeVisible()
  })

  test('create app button is present', async ({ page }) => {
    // Button text is "Add New App" from i18n
    const createBtn = page.getByRole('button', { name: /Add New App|New App|Create App|Add App/i }).first()
    await expect(createBtn).toBeVisible({ timeout: 10000 })
  })

  test('can create a new app and see it in the list', async ({ page }) => {
    const createBtn = page.getByRole('button', { name: /Add New App|New App|Create App|Add App/i }).first()
    await createBtn.click()

    const nameInput = page.locator('input[placeholder*="name" i], input[name="name"]').first()
    await nameInput.fill(TEST_APP_NAME)

    const platformSelect = page.locator('select').first()
    if (await platformSelect.isVisible()) {
      await platformSelect.selectOption({ index: 1 })
    }

    const submitBtn = page.getByRole('button', { name: /create|save|submit|confirm/i }).last()
    await submitBtn.click()

    await page.waitForTimeout(1500)
    const appEntry = page.getByText(TEST_APP_NAME)
    await expect(appEntry).toBeVisible({ timeout: 5000 })
  })
})
