import { expect, test } from '@playwright/test'

test('separates synthetic demo from the local statement workflow', async ({ page }) => {
  await page.route('**/api/v1/capabilities', route => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({ localImport: true }),
  }))
  await page.goto('/')

  const synthetic = page.getByRole('button', { name: 'Synthetic demo' })
  const local = page.getByRole('button', { name: 'Analyze my statement locally' })
  await expect(synthetic).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Load sample statement' })).toBeVisible()
  await expect(local).toBeEnabled()

  await local.click()
  await expect(local).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('link', { name: 'Choose statement file' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Audit a statement' })).toBeVisible()
  await expect(page.getByLabel('Statement file')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Load sample statement' })).toHaveCount(0)
  await expect(page.getByText('No live bank connection. Bank-specific layouts are not verified.')).toBeVisible()
})

test('keeps private imports disabled when the local API has not opted in', async ({ page }) => {
  await page.route('**/api/v1/capabilities', route => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({ localImport: false }),
  }))
  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Analyze my statement locally' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Load sample statement' })).toBeVisible()
  await expect(page.getByText(/To enable statement files, run the API in explicit loopback import mode/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Audit a statement' })).toHaveCount(0)
})

test('explains the PDF limitation and CSV workaround after a rejected import', async ({ page }) => {
  await page.route('**/api/v1/capabilities', route => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({ localImport: true }),
  }))
  await page.route('**/api/v1/audits/import', route => route.fulfill({
    status: 400, contentType: 'application/problem+json', body: JSON.stringify({ status: 400 }),
  }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Analyze my statement locally' }).click()
  await page.getByLabel('Statement file').setInputFiles({
    name: 'statement.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test-only placeholder'),
  })
  await page.getByRole('button', { name: 'Audit statement' }).click()

  await expect(page.getByText(/supports only two prototype PDF layouts/)).toBeVisible()
  await expect(page.getByText(/download a CSV export and use “Map another CSV layout”/)).toBeVisible()
})
