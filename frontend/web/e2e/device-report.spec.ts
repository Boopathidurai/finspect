import { test, expect } from '@playwright/test'

test('reads a synthetic CSV and PDF locally and clears each report', async ({ page, context }, testInfo) => {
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
    await expect(page.getByRole('region',{name:'Statement totals'})).toContainText(file.name.endsWith('.csv') ? '54.80' : '9.95')
    await expect(page.getByRole('figure',{name:'Monthly debit and credit amounts in USD'})).toBeVisible()
    await expect(page.locator('#upload table').last()).toContainText('SyntheticMarker')
    if (file.name.endsWith('.csv')) {
      await expect(page.getByRole('heading',{name:'Potential billing anomalies (2)'})).toBeVisible()
      await expect(page.getByText('Possible price increase',{exact:true})).toBeVisible()
      await expect(page.getByText('Repeated statement rows',{exact:true})).toBeVisible()
      await expect(page.getByRole('heading',{name:'Recurring patterns (1)'})).toBeVisible()
      const increase = page.locator('article[data-rule="DEVICE-04"]')
      await expect(increase).toContainText('+USD 5.00 per charge')
      await page.locator('.device-report-dashboard').screenshot({path:testInfo.outputPath('device-overview-desktop.png')})
      await increase.getByRole('button',{name:'Inspect 4 source rows'}).click()
      await expect(page.getByRole('heading',{name:'Source transactions (4)'})).toBeFocused()
      await expect(page.locator('#upload table').last().locator('tbody tr')).toHaveCount(4)
      await page.getByRole('button',{name:'Show all transactions'}).click()
      await expect(page.locator('#upload table').last().locator('tbody tr')).toHaveCount(6)
      await page.getByLabel('Search transactions').fill('Other')
      await expect(page.locator('#upload table').last().locator('tbody tr')).toHaveCount(2)
      await page.getByRole('combobox',{name:'Direction',exact:true}).selectOption('Credit')
      await expect(page.getByText('No matching transactions',{exact:true})).toBeVisible()
      await page.getByRole('button',{name:'Reset filters'}).click()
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

test('keeps bank narration expandable, separates currencies, and paginates on a narrow viewport', async ({page,context},testInfo) => {
  const profile = {name:'Reviewer',email:'reviewer@example.test'}
  await page.addInitScript(email=>{sessionStorage.setItem('finspect-account-token','synthetic');localStorage.setItem('finspect-tutorial-complete:'+email,'done')},profile.email)
  await page.route('**/api/v1/**', route=>route.fulfill({json:route.request().url().endsWith('/profile')?profile:route.request().url().endsWith('/history')?[]:{localImport:false}}))
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.getByRole('link',{name:'Analyze my file'}).click()
  const raw = 'UPI/DR/987654321/SYNTHETIC SHOP/DEMO/demo@sample/payref'
  const rows = ['Date,Description,Amount,Currency',`2026-01-01,${raw},-150,INR`, '2026-01-01,Synthetic USD,-20,USD', ...Array.from({length:26},(_,i)=>`2026-02-01,Synthetic entry ${i},1,INR`)]
  const unexpected:string[] = []
  context.on('request',req=>{if(req.method()!=='GET'||!new URL(req.url()).pathname.startsWith('/assets/')) unexpected.push(req.method())})
  await page.getByLabel('Choose CSV or PDF').setInputFiles({name:'synthetic.csv',mimeType:'text/csv',buffer:Buffer.from(rows.join('\n'))})
  await expect(page.getByRole('heading',{name:'Statement report'})).toBeVisible()
  await expect(page.getByRole('region',{name:'Statement totals'})).toContainText('INR 150.00')
  await page.locator('#device-overview').screenshot({path:testInfo.outputPath('device-overview-mobile.png')})
  await page.getByLabel('Overview currency').selectOption('USD')
  await expect(page.getByRole('region',{name:'Statement totals'})).toContainText('USD 20.00')
  const table=page.locator('.device-table')
  const payment=table.getByRole('row').filter({hasText:'UPI payment · SYNTHETIC SHOP'})
  await expect(payment.getByText(raw,{exact:true})).not.toBeVisible()
  await payment.getByText('Original description',{exact:true}).click()
  await expect(payment.getByText(raw,{exact:true})).toBeVisible()
  await expect(table.locator('tbody tr')).toHaveCount(25)
  await page.getByRole('button',{name:'Next',exact:true}).click()
  await expect(table.locator('tbody tr')).toHaveCount(3)
  await page.getByLabel('Search transactions').fill('987654321')
  await expect(table.locator('tbody tr')).toHaveCount(1)
  await expect(table).toContainText('UPI payment')
  const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)
  expect(fits).toBe(true)
  expect(unexpected).toEqual([])
})
