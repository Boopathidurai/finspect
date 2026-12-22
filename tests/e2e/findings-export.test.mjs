import assert from 'node:assert/strict'
import test from 'node:test'
import { buildFindingsReport, findingsCsv, findingsJson, findingsMarkdown } from '../../frontend/web/src/findings-export.ts'

test('exports source evidence and protects formula-like merchant and explanation cells', () => {
  const csv = findingsCsv([{
    id: 'finding-1', rule: 'LR-002', version: 1, merchant: '=HYPERLINK("https://example")',
    currency: 'INR', amount: '40.00', impact: 'POTENTIAL', explanation: '=2+2',
    limitation: 'Review the service terms.', sources: ['tx-1'],
    verifiedRecoveredAmount: '20.25', verifiedRecoveredCurrency: 'INR', recoveryEvidence: 'credit row 9',
  }], [{
    id: 'tx-1', importNumber: 2, row: 4, date: '2025-01-31', currency: 'INR', amount: '499.00', direction: 'DEBIT',
  }], { 'finding-1': 'REVIEWED' })

  assert.match(csv, /^"case_status","rule_id","rule_version"/)
  assert.ok(csv.includes('"potential_amount","verified_recovered_amount","verified_recovered_currency"'))
  assert.ok(csv.includes('"INR","40.00","20.25","INR","credit row 9"'))
  assert.ok(csv.includes('"REVIEWED","LR-002","1"'))
  assert.ok(csv.includes('"\'=HYPERLINK(""https://example"")"'))
  assert.ok(csv.includes('"\'=2+2"'))
  assert.ok(csv.includes('transaction_id=tx-1;statement=2;row=4;date=2025-01-31;direction=DEBIT;amount=499.00;currency=INR'))
  assert.ok(!csv.includes(',=2+2,'))
})

test('JSON and Markdown reports preserve exact values, source evidence and separate recoveries', () => {
  const finding = {
    id: 'finding-2', rule: 'LR-002', version: 2, merchant: 'Plan | Plus',
    currency: 'INR', amount: '125000000000000.10', impact: 'POTENTIAL',
    explanation: 'Observed price change <review>', limitation: 'Statement evidence only.',
    sources: ['tx-2'], verifiedRecoveredAmount: '25.50',
    verifiedRecoveredCurrency: 'INR', recoveryEvidence: 'credit row 8',
  }
  const source = {
    id: 'tx-2', importNumber: 3, row: 8, date: '2025-02-28',
    currency: 'INR', amount: '25.50', direction: 'CREDIT',
  }
  const report = buildFindingsReport([finding], [source], { 'finding-2': 'CONFIRMED' }, {
    statementCount: 3, rowsAnalyzed: 120, overlapRowsSuppressed: 2,
    from: '2024-12-01', through: '2025-02-28',
  })
  const json = findingsJson(report)
  const markdown = findingsMarkdown(report)

  assert.equal(JSON.parse(json).findings[0].potentialAmount, '125000000000000.10')
  assert.equal(JSON.parse(json).findings[0].verifiedRecoveredAmount, '25.50')
  assert.equal(JSON.parse(json).findings[0].sourceTransactions[0].row, 8)
  assert.ok(json.includes('"impactType": "POTENTIAL"'))
  assert.match(markdown, /Potential amount:\*\* INR 125000000000000\.10/)
  assert.match(markdown, /User-recorded recovered amount:\*\* INR 25\.50/)
  assert.match(markdown, /Recovery evidence:\*\* credit row 8/)
  assert.match(markdown, /Plan \\\| Plus/)
  assert.match(markdown, /Observed price change &lt;review&gt;/)
  assert.match(markdown, /Statement 3; row 8; 2025-02-28; CREDIT; INR 25\.50/)
})
