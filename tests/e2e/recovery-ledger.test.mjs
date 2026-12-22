import assert from 'node:assert/strict'
import test from 'node:test'
import { sumRecoveries, validateRecoveryAmount } from '../../frontend/web/src/recovery-ledger.ts'

test('validates recovery against selected credit with exact minor-unit arithmetic', () => {
  assert.deepEqual(validateRecoveryAmount('20.25', '30.25', 2), { valid: true, normalized: '20.25' })
  assert.equal(validateRecoveryAmount('30.26', '30.25', 2).valid, false)
  assert.equal(validateRecoveryAmount('20.251', '30.25', 2).valid, false)
  assert.equal(validateRecoveryAmount('0', '30.25', 2).valid, false)
})

test('sums partial credits without floating-point rounding', () => {
  const sum = sumRecoveries([
    { amount: '0.10', currency: 'INR', creditCaseKey: 'credit-1', recordedAt: '2026-12-05T00:00:00Z' },
    { amount: '0.20', currency: 'INR', creditCaseKey: 'credit-2', recordedAt: '2026-12-05T00:00:00Z' },
    { amount: '10.00', currency: 'USD', creditCaseKey: 'credit-3', recordedAt: '2026-12-05T00:00:00Z' },
  ], 'INR')
  assert.equal(sum, '0.30')
})
