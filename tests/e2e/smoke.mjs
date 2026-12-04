import assert from 'node:assert/strict'
import { setTimeout } from 'node:timers/promises'

const base = process.env.FINSPECT_API_URL ?? 'http://127.0.0.1:8080'
let ready = false
for (let attempt = 0; attempt < 120 && !ready; attempt++) {
  ready = await fetch(base + '/health').then(response => response.ok, () => false)
  if (!ready) await setTimeout(1000)
}
assert(ready, 'Spring Boot health endpoint did not become ready')
const sample = await fetch(base + '/api/v1/audits/sample', { method: 'POST' })
assert.equal(sample.status, 200)
assert.equal(sample.headers.get('Cache-Control'), 'no-store')
const { token, audit } = await sample.json()
assert.equal(audit.accepted, 7)
assert.deepEqual(audit.findings.map(finding => finding.rule).sort(), ['LR-002', 'LR-003'])
const path = base + '/api/v1/audits/' + audit.id
assert.equal((await fetch(path)).status, 404)
const auth = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
const updated = await fetch(path + '/case', {
  method: 'PATCH',
  headers: auth,
  body: JSON.stringify({ findingId: audit.findings[0].id, status: 'REVIEWED' }),
})
assert.equal(updated.status, 200)
assert.equal((await updated.json()).statuses[audit.findings[0].id], 'REVIEWED')
const terms = await fetch(path + '/terms', {
  method: 'PUT', headers: auth,
  body: JSON.stringify({ transactionId: audit.sources[0].id, cancellation: '2025-04-01', refundDue: '2025-05-01', refundAmount: '30.25' }),
})
assert.equal(terms.status, 200)
assert((await terms.json()).findings.some(finding => finding.rule === 'LR-005' && finding.amount === '30.25'))
const settings = await fetch(path + '/settings', {
  method: 'PUT', headers: auth, body: JSON.stringify({ growth: '0.50', minimumInr: '10' }),
})
assert.equal(settings.status, 200)
assert(!(await settings.json()).findings.some(finding => finding.rule === 'LR-002'))
const blocked = await fetch(base + '/api/v1/audits/import', {
  method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: 'synthetic',
})
assert.equal(blocked.status, 403)
console.log('Sample workflow, audit isolation and upload gate passed')
