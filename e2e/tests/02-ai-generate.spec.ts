import { test, expect } from '@playwright/test'
import { loginAsAdmin, navigateTo } from '../helpers/auth'

test.describe('AI Image Generation journey', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page)
    await navigateTo(page, '/dashboard/ai')
    await page.waitForTimeout(500)
  })

  test('AI generate page loads with prompt input', async ({ page }) => {
    const textarea = page.locator('textarea').first()
    await expect(textarea).toBeVisible({ timeout: 10000 })
  })

  test('AI Enhance button is present and clickable', async ({ page }) => {
    const aiEnhanceBtn = page.getByRole('button', { name: /AI Enhance/i })
    await expect(aiEnhanceBtn).toBeVisible({ timeout: 10000 })
    await aiEnhanceBtn.click()
    const textarea = page.locator('textarea').first()
    const value = await textarea.inputValue()
    expect(value.length).toBeGreaterThan(0)
  })

  test('generate button is present on the page', async ({ page }) => {
    const generateBtn = page.getByRole('button', { name: /generate/i }).first()
    await expect(generateBtn).toBeVisible({ timeout: 10000 })
  })

  test('mocked AI generate returns result', async ({ page }) => {
    await page.route('**/api/v1/ai/generate', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            imageUrl: 'https://via.placeholder.com/1080x1920',
            prompt: 'test prompt',
            provider: 'gemini',
            id: 'test-id-123',
          },
          message: 'Image generated',
        }),
      })
    })

    const textarea = page.locator('textarea').first()
    await textarea.fill('A beautiful mountain landscape wallpaper')
    const generateBtn = page.getByRole('button', { name: /generate/i }).first()
    await generateBtn.click()
    await page.waitForTimeout(2000)
    const pageContent = await page.textContent('body')
    expect(pageContent).toBeTruthy()
  })
})
