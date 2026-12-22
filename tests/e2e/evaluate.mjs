import assert from 'node:assert/strict'
import { setTimeout } from 'node:timers/promises'

const base = new URL(process.env.FINSPECT_API_URL ?? 'http://127.0.0.1:8080')
assert.equal(base.hostname, '127.0.0.1', 'Evaluation expects an explicitly local API')
const endpoint = path => new URL('/api/v1' + path, base)
for (let attempt = 0; attempt < 120; attempt++) {
  if (await fetch(endpoint('/capabilities')).then(response => response.ok, () => false)) break
  await setTimeout(1000)
}
assert.equal((await (await fetch(endpoint('/capabilities'))).json()).localImport, true, 'Enable local import for evaluation')

const rules = ['LR-002', 'LR-003', 'LR-004', 'LR-005']
const matrix = Object.fromEntries(rules.map(rule => [rule, { tp: 0, fp: 0, fn: 0, tn: 0 }]))
const header = 'date,description,amount,currency,account,reference'
for (let scenario = 0; scenario < 10; scenario++) {
  const expected = [scenario % 2 === 0, scenario % 3 === 1, scenario % 4 < 2, scenario % 5 < 2]
  const baseline = 100 + 13 * scenario
  const rows = ['01-31', '02-28', '03-31', '04-30'].map((d, i) =>
    '2025-' + d + ',Media Demo,-' + (i === 3 && expected[0] ? baseline + 25 : baseline) + ',INR,demo,media' + i)
  rows.push('2025-05-03,Cloud Demo,-80,INR,demo,c1', '2025-05-03,Cloud Demo,-80,INR,demo,c2')
  if (!expected[1]) rows.push('2025-05-04,Cloud Demo,80,INR,demo,c3')
  rows.push('2025-05-19,Media Demo,' + (expected[3] ? '20' : '60') + ',INR,demo,refund')
  while (rows.length < 500) {
    const key = scenario * 500 + rows.length
    rows.push('2025-05-25,Control merchant ' + key + ',-' + (11 + key % 72) + ',INR,demo,f' + key)
  }

  const imported = await fetch(endpoint('/audits/import'), {
    method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: [header, ...rows].join('\n'),
  })
  assert.equal(imported.status, 200)
  const { token, audit } = await imported.json()
  assert.equal(audit.accepted, 500)
  const evaluated = await fetch(endpoint('/audits/' + audit.id + '/terms'), {
    method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({
      transactionId: audit.sources[0].id,
      cancellation: expected[2] ? '2025-04-01' : '2025-05-01',
      refundDue: '2025-05-20', refundAmount: '60',
    }),
  })
  assert.equal(evaluated.status, 200)
  const actual = new Set((await evaluated.json()).findings.map(finding => finding.rule))
  for (const [index, rule] of rules.entries()) {
    const hit = actual.has(rule)
    const bucket = expected[index] ? (hit ? 'tp' : 'fn') : (hit ? 'fp' : 'tn')
    matrix[rule][bucket]++
  }
}

console.log('5,000 synthetic rows across 10 labeled scenarios. Unit of evaluation: rule present in statement.')
const targets = { precision: 0.90, recall: 0.85 }
for (const [rule, values] of Object.entries(matrix)) {
  const { tp, fp, fn, tn } = values
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp)
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn)
  console.log(rule, { tp, fp, fn, tn, precision, recall, targets })
  assert.ok(precision >= targets.precision, rule + ' precision fell below 90%')
  assert.ok(recall >= targets.recall, rule + ' recall fell below 85%')
}
