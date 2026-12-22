import assert from 'node:assert/strict'
import test from 'node:test'
import { createRuleProfile, parseRuleProfile, ruleProfileJson } from '../../frontend/web/src/rule-profile.ts'

test('round trips supported price-rule settings as strings', () => {
  const profile = createRuleProfile('0.075', '25.50')
  assert.deepEqual(parseRuleProfile(ruleProfileJson(profile)), profile)
})

test('rejects unsupported, malformed, oversized, and out-of-range rule profiles', () => {
  assert.throws(() => parseRuleProfile('{'), /valid JSON/)
  assert.throws(() => parseRuleProfile(JSON.stringify({ format: 'other', version: 1, rules: {} })), /Unsupported/)
  assert.throws(() => parseRuleProfile(JSON.stringify(createRuleProfile('1.00001', '2'))), /Growth/)
  assert.throws(() => parseRuleProfile(JSON.stringify(createRuleProfile('0.05', '1000000.01'))), /Minimum INR/)
  assert.throws(() => parseRuleProfile(' '.repeat(16_385)), /16 KiB/)
})
