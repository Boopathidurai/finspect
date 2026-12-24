import assert from 'node:assert/strict'
import test from 'node:test'
import { readStatement } from '../../frontend/web/src/device-report.ts'

const statement = (rows, delimiter = ',') => new File([rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(delimiter)).join('\r\n')], 'synthetic-statement.csv', { type: 'text/csv' })
const transHeader = ['TRANS DATE', 'VALUE DATE', 'BRANCH', 'REF/CHQ.NO', 'DESCRIPTION', 'WITHDRAWS', 'DEPOSIT', 'BALANCE']
const txnHeader = ['Txn Date', 'Particulars / Narration', 'Ref / Chq No.', 'Withdrawal (Dr)', 'Deposit (Cr)', 'Balance (INR)']

test('trans-date CSV uses transaction dates, selected currency and exact debit/credit totals', async () => {
  const file = statement([
    ['Synthetic statement'],
    transHeader,
    ['31-Jan-26', '01-Feb-26', 'Demo', 'S1', 'Synthetic Music', '499.00', '-', '9501.00'],
    ['28-Feb-26', '01-Mar-26', 'Demo', 'S2', 'Synthetic Music', '499.00', '', '9002.00'],
    ['31-Mar-26', '01-Apr-26', 'Demo', 'S3', 'Synthetic Music', '499.00', '', '8503.00'],
    ['30-Apr-26', '01-May-26', 'Demo', 'S4', 'Synthetic Music', '599.00', '', '7904.00'],
    ['30-Apr-26', '01-May-26', 'Demo', 'S5', 'Synthetic Credit', '0.00', '100.00', '8004.00'],
  ])
  const report = await readStatement(file, 'INR')
  assert.equal(report.entries.length, 5)
  assert.deepEqual(report.totals, [['INR', '2096.00', '100.00']])
  assert.deepEqual(report.entries.map(row => row.date), ['31-Jan-26', '28-Feb-26', '31-Mar-26', '30-Apr-26', '30-Apr-26'])
  assert.equal(report.undated, 0)
  assert.equal(report.recurring.length, 1)
  assert.equal(report.findings.find(item => item.rule === 'DEVICE-04')?.difference, '+INR 100.00')
})

test('txn-date CSV recognizes punctuation, debit/credit aliases and explicit INR balance header', async () => {
  const file = statement([
    txnHeader,
    ['24/12/2026', 'Synthetic Video', 'R1', '1,499.00', '', '8501.00'],
    ['24/12/2026', 'Synthetic Video', 'R2', '1,499.00', '', '7002.00'],
    ['25/12/2026', 'Synthetic Credit', 'R3', '', '500.00', '7502.00'],
    ['25/12/2026', 'Invalid split', 'R4', '10.00', '20.00', '7512.00'],
  ])
  const report = await readStatement(file, '', 'DMY')
  assert.deepEqual(report.totals, [['INR', '2998.00', '500.00']])
  assert.equal(report.entries.length, 3)
  assert.equal(report.skipped, 1)
  assert.equal(report.findings.find(f => f.rule === 'DEVICE-02')?.title, 'Possible duplicate charge')
  assert.deepEqual(report.findings.find(f => f.rule === 'DEVICE-02')?.rows, [2, 3])
})

test('currencyless statement requests explicit selection instead of guessing INR', async () => {
  const file = statement([transHeader, ['24-Dec-26', '25-Dec-26', 'Demo', 'X1', 'Synthetic Music', '499.00', '', '1000.00']])
  await assert.rejects(readStatement(file, ''), /select.*currency/i)
  assert.equal((await readStatement(file, 'INR')).entries[0].currency, 'INR')
})

test('explicit header currency cannot be overridden by a conflicting selection', async () => {
  const file = statement([txnHeader, ['24/12/2026', 'Synthetic Video', 'X1', '499.00', '', '1000.00']])
  await assert.rejects(readStatement(file, 'USD', 'DMY'), /currency.*conflict|conflict.*currency/i)
})

test('recognizes a semicolon CSV after uneven preamble and ignores balance as an amount', async () => {
  const file = statement([
    ['Synthetic export'], ['Synthetic account', 'Demo'], ['Generated report'], txnHeader,
    ['24/12/2026', 'Synthetic Service', 'X1', '250.00', '-', '9750.00'],
  ], ';')
  const report = await readStatement(file, '', 'DMY')
  assert.deepEqual(report.totals, [['INR', '250.00', '0.00']])
  assert.equal(report.entries[0].row, 5)
})

test('keeps generic signed amount imports working and rejects unsupported headers', async () => {
  const generic = statement([['Date', 'Description', 'Amount', 'Currency'], ['2026-12-24', 'Synthetic Service', '-10.25', 'USD']])
  assert.deepEqual((await readStatement(generic, '')).totals, [['USD', '10.25', '0.00']])
  const unsupported = statement([['Date', 'Description', 'Balance (INR)'], ['2026-12-24', 'Synthetic Service', '10.25']])
  await assert.rejects(readStatement(unsupported, ''), /header|columns/i)
})

test('rejects malformed calendar dates when the date order is known', async () => {
  const file = statement([txnHeader, ['31/02/2026', 'Impossible date', 'X1', '100.00', '', '900.00'], ['28/02/2026', 'Synthetic Service', 'X2', '200.00', '', '700.00']])
  const report = await readStatement(file, '', 'DMY')
  assert.equal(report.skipped, 1)
  assert.deepEqual(report.totals, [['INR', '200.00', '0.00']])
})

test('does not guess the order of numeric dates for billing findings', async () => {
  const file = statement([txnHeader, ['01/02/2026', 'Synthetic Service', 'X1', '100.00', '', '900.00'], ['01/02/2026', 'Synthetic Service', 'X2', '100.00', '', '800.00']], '\t')
  const report = await readStatement(file, '')
  assert.equal(report.undated, 2)
  assert.equal(report.findings.length, 0)
  assert.deepEqual(report.totals, [['INR', '200.00', '0.00']])
})

test('preserves explicit row currency and rejects invalid currency rather than overriding it', async () => {
  const file = statement([['Date', 'Description', 'Amount', 'Currency'], ['2026-12-24', 'Synthetic Debit', '-10.00', 'USD'], ['2026-12-24', 'Unknown Currency', '-10.00', 'NOT-ISO']])
  const report = await readStatement(file, 'INR')
  assert.deepEqual(report.totals, [['USD', '10.00', '0.00']])
  assert.equal(report.skipped, 1)
})

test('rejects malformed quoted CSV input', async () => {
  const file = new File(['Date,Description,Amount,Currency\n2026-12-24,"Unclosed,-10,USD'], 'synthetic.csv')
  await assert.rejects(readStatement(file, ''), /unreadable delimiter or quoted field/i)
})
