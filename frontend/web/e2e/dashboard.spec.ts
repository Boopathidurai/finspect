import { expect, test } from '@playwright/test'

test('exposes activity, case tracking, local import and automation views', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toContainText('Automation and quality targets')
  await page.getByRole('button', { name: 'Load sample statement' }).click()
  await expect(page.getByRole('heading', { name: 'Statement overview' })).toBeVisible()
  await expect(page.locator('.welcome')).toBeHidden()
  await expect(page.locator('.scope-note')).toBeHidden()

  const activity = page.locator('#activity')
  await expect(page.getByRole('navigation', { name: 'Audit navigation' })).toContainText('Transactions')
  await expect(activity.getByRole('heading', { name: 'Transaction register' })).toBeVisible()
  await expect(activity.locator('tbody tr')).toHaveCount(7)
  await activity.getByLabel('Search activity').fill('cloud desk')
  await expect(activity.locator('tbody tr')).toHaveCount(2)
  await activity.getByLabel('Direction').selectOption('CREDIT')
  await expect(activity.getByText('No transactions match these filters.')).toBeVisible()
  await activity.getByLabel('Direction').selectOption('ALL')
  await activity.getByLabel('Search activity').fill('')

  await expect(page.getByRole('heading', { name: 'Case desk' })).toBeVisible()
  await expect(page.locator('.case-table tbody tr')).toHaveCount(2)
  await expect(page.locator('.case-summary')).toContainText('Potential')

  await expect(page.getByRole('heading', { name: 'Automation and quality targets' })).toBeVisible()
  await expect(page.getByText('Held-out anomaly precision', { exact: false })).toBeVisible()
  await expect(page.getByText('Nightly synthetic regression')).toBeVisible()
  await expect(page.getByLabel('Statement file')).toHaveAttribute('accept', '.csv,text/csv,.pdf,application/pdf')
  await expect(page.getByText('No bank issuer format has been verified.')).toBeVisible()
})
