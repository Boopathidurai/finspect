import { statementMonth, type Entry } from './device-report.ts'

// Display only. Never use these shortened labels as merchant matching keys.
export function descriptionLabel(description: string) {
  const text = description.trim()
  if (/^UPI(?:[\s/:-]|$)/i.test(text)) {
    const payee = /^UPI\/(?:DR|CR)\/\d+\/([A-Za-z][A-Za-z .&'-]{1,39})(?:\/|$)/i.exec(text)?.[1].trim()
    return payee ? `UPI payment · ${payee}` : 'UPI payment'
  }
  const channel = /^(NEFT|RTGS|IMPS)(?:[\s/:-]|$)/i.exec(text)?.[1]
  if (channel) return `${channel.toUpperCase()} transfer`
  return text.length > 60 ? `${text.slice(0, 52).trimEnd()}…` : text
}

export function statementUnits(value: string) {
  const [integer, fraction = ''] = value.split('.')
  return BigInt(integer) * 10000n + BigInt(fraction.padEnd(4, '0'))
}

export function formatStatementMoney(currency: string, value: bigint | string) {
  const units = typeof value === 'bigint' ? value : statementUnits(value)
  const whole = (units / 10000n).toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US')
  const fraction = (units % 10000n).toString().padStart(4, '0').replace(/0{1,2}$/, '')
  return `${currency} ${whole}.${fraction}`
}

export function monthlyActivity(entries: Entry[], currency: string) {
  const grouped = new Map<string, { month: string; debit: bigint; credit: bigint }>()
  let undated = 0
  for (const entry of entries) {
    if (entry.currency !== currency) continue
    const month = entry.month ?? statementMonth(entry.date)
    if (!month) { undated++; continue }
    const bucket = grouped.get(month) ?? {month, debit:0n, credit:0n}
    bucket[entry.direction === 'Debit' ? 'debit' : 'credit'] += statementUnits(entry.amount)
    grouped.set(month, bucket)
  }
  const all = [...grouped.values()].sort((a,b) => a.month.localeCompare(b.month))
  return { months: all.slice(-6), totalMonths: all.length, undated }
}

export function proportionWidth(value: bigint, maximum: bigint) {
  return maximum === 0n ? 0 : Number(value * 1000n / maximum) / 10
}
