import { expect, test } from '@playwright/test'

test('loads the synthetic statement and reviews a price finding', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Load sample statement' }).click()
  await expect(page.getByRole('heading', { name: 'Statement overview' })).toBeVisible()
  const finding = page.getByRole('article').filter({ hasText: 'Price increase' })
  await finding.getByText('View evidence', { exact: true }).click()
  await expect(finding.getByText(/median of three prior charges/)).toBeVisible()
  await expect(finding.getByText(/Row 2/)).toBeVisible()
  const saved = page.waitForResponse(response => response.url().endsWith('/case') && response.request().method() === 'PATCH')
  await finding.getByLabel('Case status').selectOption('REVIEWED')
  expect((await saved).ok()).toBe(true)
  await expect(finding.getByLabel('Case status')).toHaveValue('REVIEWED')
  await page.screenshot({ path: testInfo.outputPath('sample-audit.png'), fullPage: true })
})
