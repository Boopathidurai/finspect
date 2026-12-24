import assert from 'node:assert/strict'
import test from 'node:test'
import { readStatement } from '../../frontend/web/src/device-report.ts'
import { descriptionLabel, formatStatementMoney, monthlyActivity, proportionWidth } from '../../frontend/web/src/device-overview.ts'

test('keeps statement display labels concise without changing the original description', () => {
  const raw = 'UPI/DR/123456789/SYNTHETIC SHOP/DEMO/test@sample/extra-reference'
  assert.equal(descriptionLabel(raw), 'UPI payment · SYNTHETIC SHOP')
  assert.equal(descriptionLabel('UPI/CR/123456789/9876543210/DEMO'), 'UPI payment')
  assert.equal(descriptionLabel('Synthetic streaming'), 'Synthetic streaming')
  assert.equal(descriptionLabel('NEFT/123456789/SYNTHETIC'), 'NEFT transfer')
})

test('uses exact money formatting and proportional visual widths without mixing currencies', async () => {
  const report = await readStatement(new File(['Date,Description,Amount,Currency\n2026-01-01,Synthetic fee,-0.1234,INR\n2026-01-02,Synthetic fee,-0.0001,INR\n2026-01-03,Synthetic credit,10.25,INR\n2026-02-01,Synthetic fee,-500,USD'], 'synthetic.csv'), '')
  const activity = monthlyActivity(report.entries, 'INR')
  assert.equal(activity.months.length, 1)
  assert.deepEqual(activity.months[0], { month: '2026-01', debit: 1235n, credit: 102500n })
  assert.equal(formatStatementMoney('INR', 12345678901234567890n), 'INR 1,23,45,67,89,01,23,456.789')
  assert.equal(formatStatementMoney('USD', 1235n), 'USD 0.1235')
  assert.equal(proportionWidth(0n, 5n), 0)
  assert.equal(proportionWidth(2n, 5n), 40)
})

test('keeps explicit numeric date order for saved reports and excludes unknown date order from charts', async () => {
  const file = new File(['Date,Description,Amount,Currency\n01/02/2026,Synthetic charge,-10,INR\n02/03/2026,Synthetic credit,50,INR'], 'synthetic.csv')
  const selected = await readStatement(file, '', 'DMY')
  assert.deepEqual(monthlyActivity(selected.entries, 'INR').months.map(row => row.month), ['2026-02', '2026-03'])
  const ambiguous = await readStatement(file, '')
  assert.equal(monthlyActivity(ambiguous.entries, 'INR').months.length, 0)
  assert.equal(monthlyActivity(ambiguous.entries, 'INR').undated, 2)
  // Historical reports do not have a normalized month field; only infer a month from a safe printed date.
  assert.equal(monthlyActivity([{...selected.entries[0], date:'24-Dec-26', month:undefined}], 'INR').months[0].month, '2026-12')
})
