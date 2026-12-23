import { test, expect } from '@playwright/test'

test('reads a synthetic CSV and PDF locally and clears each report', async ({ page, context }) => {
  const profile = { name: 'Reviewer', email: 'reviewer@example.test' }
  await page.addInitScript(email => {
    sessionStorage.setItem('finspect-account-token','synthetic')
    localStorage.setItem('finspect-tutorial-complete:' + email,'done')
  }, profile.email)
  await page.route('**/api/v1/**', route => route.fulfill({ json: route.request().url().endsWith('/profile') ? profile :
    route.request().url().endsWith('/history') ? [] : {localImport:false} }))
  await page.goto('/')
  await page.getByRole('link', {name:'Analyze my file'}).click()
  const maker = await context.newPage()
  await maker.setContent('<p>Date | Description | Amount | Currency</p><p>2025-01-01 | SyntheticMarker | -9.95 | USD</p>')
  const pdf = await maker.pdf()
  await maker.close()
  const unexpected: string[] = []
  context.on('request', req => {
    if (req.method() !== 'GET' || !new URL(req.url()).pathname.startsWith('/assets/') || req.url().includes('SyntheticMarker')) unexpected.push(req.method())
  })
  const input = page.getByLabel('Choose CSV or PDF')
  for (const file of [
    {name:'synthetic.csv', mimeType:'text/csv', buffer:Buffer.from('Date,Description,Amount,Currency\n2025-01-01,SyntheticMarker,-9.95,USD\n2025-02-01,SyntheticMarker,-9.95,USD')},
    {name:'synthetic.pdf', mimeType:'application/pdf', buffer:pdf},
  ]) {
    await input.setInputFiles(file)
    await expect(page.getByRole('heading',{name:'Statement report'})).toBeVisible()
    await expect(page.locator('#upload table').first()).toContainText(file.name.endsWith('.csv') ? '19.90' : '9.95')
    await expect(page.locator('#upload table').last()).toContainText('SyntheticMarker')
    await page.getByRole('button',{name:'Clear report'}).click()
    await expect(page.getByRole('heading',{name:'Statement report'})).toHaveCount(0)
  }
  expect(unexpected).toEqual([])
})
