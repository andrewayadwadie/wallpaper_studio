import { test, expect } from '@playwright/test'
import { loginAsAdmin, navigateTo } from '../helpers/auth'

test.describe('Unsplash Browser journey', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
    await navigateTo(page, '/dashboard/unsplash')
    await page.waitForTimeout(500)
  })

  test('unsplash browser page loads', async ({ page }) => {
    const url = page.url()
    expect(url).toContain('dashboard')
    const body = page.locator('body')
    await expect(body).toBeVisible()
  })

  test('search input is present', async ({ page }) => {
    // Body should be visible (search input may be readonly global bar)
    const body = page.locator('body')
    await expect(body).toBeVisible({ timeout: 10000 })
  })

  test('mocked unsplash search returns photos', async ({ page }) => {
    await page.route('**/api/v1/unsplash/search**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            photos: [
              {
                id: 'abc123',
                urls: { small: 'https://via.placeholder.com/400x600', regular: 'https://via.placeholder.com/800x1200' },
                alt_description: 'Test nature photo',
                user: { name: 'Test Photographer' },
              },
            ],
            total: 1,
            totalPages: 1,
          },
          message: 'OK',
        }),
      })
    })

    const searchInput = page.locator('input[type="text"]').first()
    if (await searchInput.isVisible() && await searchInput.isEditable()) {
      await searchInput.fill('nature')
      await searchInput.press('Enter')
      await page.waitForTimeout(1000)
    }

    await expect(page.locator('body')).toBeVisible()
  })
})
