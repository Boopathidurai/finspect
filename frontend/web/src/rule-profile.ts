export type RuleProfile = {
  format: 'finspect-rule-profile'
  version: 1
  rules: {
    growth: string
    minimumInr: string
  }
}

function scaled(value: string, places: number): bigint | null {
  if (!/^(0|[1-9][0-9]*)(\.[0-9]+)?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  if (fraction.length > places) return null
  return BigInt(whole) * (10n ** BigInt(places)) + BigInt(fraction.padEnd(places, '0') || '0')
}

export function createRuleProfile(growth: string | number, minimumInr: string | number): RuleProfile {
  return {
    format: 'finspect-rule-profile',
    version: 1,
    rules: { growth: String(growth), minimumInr: String(minimumInr) },
  }
}

export function parseRuleProfile(content: string): RuleProfile {
  if (new TextEncoder().encode(content).byteLength > 16_384) throw new Error('Rule profile exceeds 16 KiB.')
  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new Error('Rule profile is not valid JSON.')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Rule profile must be a JSON object.')
  const profile = parsed as Record<string, unknown>
  if (profile.format !== 'finspect-rule-profile' || profile.version !== 1
    || Object.keys(profile).sort().join(',') !== 'format,rules,version'
    || !profile.rules || typeof profile.rules !== 'object' || Array.isArray(profile.rules)) {
    throw new Error('Unsupported rule profile format or version.')
  }
  const rules = profile.rules as Record<string, unknown>
  if (Object.keys(rules).sort().join(',') !== 'growth,minimumInr'
    || typeof rules.growth !== 'string' || typeof rules.minimumInr !== 'string') {
    throw new Error('Rule profile must include only growth and minimumInr strings.')
  }
  const growth = scaled(rules.growth, 4)
  const minimum = scaled(rules.minimumInr, 2)
  if (growth === null || growth > 10_000n) throw new Error('Growth must be between 0 and 1 with up to four decimal places.')
  if (minimum === null || minimum > 100_000_000n) throw new Error('Minimum INR increase must be between 0 and 1000000 with up to two decimal places.')
  return createRuleProfile(rules.growth, rules.minimumInr)
}

export function ruleProfileJson(profile: RuleProfile): string {
  return JSON.stringify(profile, null, 2) + '\n'
}
