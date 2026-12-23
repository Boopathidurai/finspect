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
    {name:'synthetic.csv', mimeType:'text/csv', buffer:Buffer.from('Date,Description,Amount,Currency\n2025-01-01,SyntheticMarker,-9.95,USD\n2025-02-01,SyntheticMarker,-9.95,USD\n2025-03-01,SyntheticMarker,-9.95,USD\n2025-04-01,SyntheticMarker,-14.95,USD\n2025-04-15,Other,-5,USD\n2025-04-15,Other,-5,USD')},
    {name:'synthetic.pdf', mimeType:'application/pdf', buffer:pdf},
  ]) {
    await input.setInputFiles(file)
    await expect(page.getByRole('heading',{name:'Statement report'})).toBeVisible()
    await expect(page.locator('#upload table').first()).toContainText(file.name.endsWith('.csv') ? '54.80' : '9.95')
    await expect(page.locator('#upload table').last()).toContainText('SyntheticMarker')
    if (file.name.endsWith('.csv')) {
      await expect(page.getByRole('heading',{name:'Potential billing anomalies (2)'})).toBeVisible()
      await expect(page.getByText('Possible price increase',{exact:true})).toBeVisible()
      await expect(page.getByText('Repeated statement rows',{exact:true})).toBeVisible()
      await expect(page.getByRole('heading',{name:'Recurring patterns (1)'})).toBeVisible()
      const increase = page.locator('article[data-rule="DEVICE-04"]')
      await expect(increase).toContainText('+USD 5.00 per charge')
      await increase.getByRole('button',{name:'Inspect 4 source rows'}).click()
      await expect(page.getByRole('heading',{name:'Source transactions (4)'})).toBeFocused()
      await expect(page.locator('#upload table').last().locator('tbody tr')).toHaveCount(4)
      await page.getByRole('button',{name:'Show all transactions'}).click()
      await expect(page.locator('#upload table').last().locator('tbody tr')).toHaveCount(6)
      await page.getByRole('button',{name:'Save on this device'}).click()
      await expect(page.getByRole('button',{name:'Saved on this device'})).toBeDisabled()
      await page.getByRole('button',{name:'Clear report'}).click()
      await page.getByText('Saved on this device (1)',{exact:true}).click()
      await page.getByRole('button',{name:'Open report'}).click()
      await expect(increase).toContainText('+USD 5.00 per charge')
      page.once('dialog', dialog => dialog.accept())
      await page.getByRole('button',{name:'Delete',exact:true}).click()
      await expect(page.getByRole('heading',{name:'Statement report'})).toHaveCount(0)
      continue
    } else await expect(page.getByRole('heading',{name:'Potential billing anomalies (0)'})).toBeVisible()
    await page.getByRole('button',{name:'Clear report'}).click()
    await expect(page.getByRole('heading',{name:'Statement report'})).toHaveCount(0)
  }
  expect(unexpected).toEqual([])
})
