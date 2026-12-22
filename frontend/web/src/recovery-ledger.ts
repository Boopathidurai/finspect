export type VerifiedRecovery = {
  amount: string
  currency: string
  creditCaseKey: string
  recordedAt: string
}

export function currencyFractionDigits(currency: string): number {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
  } catch {
    return 2
  }
}

function toMinorUnits(value: string, fractionDigits: number): bigint | null {
  if (!/^[0-9]{1,16}(?:\.[0-9]+)?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  if (fraction.length > fractionDigits) return null
  const scale = 10n ** BigInt(fractionDigits)
  const fractional = fractionDigits === 0 ? 0n : BigInt(fraction.padEnd(fractionDigits, '0') || '0')
  try {
    return BigInt(whole) * scale + fractional
  } catch {
    return null
  }
}

function fromMinorUnits(value: bigint, fractionDigits: number): string {
  const scale = 10n ** BigInt(fractionDigits)
  const whole = value / scale
  if (fractionDigits === 0) return whole.toString()
  const fraction = (value % scale).toString().padStart(fractionDigits, '0')
  return `${whole}.${fraction}`
}

export function validateRecoveryAmount(
  amount: string,
  creditAmount: string,
  fractionDigits: number,
): { valid: true; normalized: string } | { valid: false; reason: string } {
  const recovered = toMinorUnits(amount, fractionDigits)
  const credited = toMinorUnits(creditAmount, fractionDigits)
  if (recovered === null || credited === null) {
    return { valid: false, reason: `Enter a positive amount with at most ${fractionDigits} decimal places.` }
  }
  if (recovered <= 0n) return { valid: false, reason: 'Recovered amount must be greater than zero.' }
  if (recovered > credited) return { valid: false, reason: 'Recovered amount cannot exceed the selected credit.' }
  return { valid: true, normalized: fromMinorUnits(recovered, fractionDigits) }
}

export function sumRecoveries(entries: VerifiedRecovery[], currency: string): string {
  const fractionDigits = currencyFractionDigits(currency)
  const total = entries.reduce((sum, entry) => {
    if (entry.currency !== currency) return sum
    const amount = toMinorUnits(entry.amount, fractionDigits)
    return amount === null ? sum : sum + amount
  }, 0n)
  return fromMinorUnits(total, fractionDigits)
}
