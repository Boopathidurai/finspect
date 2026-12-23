import Papa from 'papaparse'

const currencies = new Set(Intl.supportedValuesOf('currency'))
type Entry = { row: number; date: string; merchant: string; amount: string; direction: 'Debit' | 'Credit'; currency: string }
export type Report = { entries: Entry[]; totals: [string, string, string][]; repeats: [string, number[]][]; skipped: number }

function units(value: string) {
  const match = /^([+-]?)(\d{1,16}|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.(\d{1,4}))?$/.exec(value)
  if (!match || value.length > 25) throw new Error('amount')
  return BigInt(match[2].replaceAll(',', '') + (match[3] ?? '').padEnd(4, '0')) * (match[1] === '-' ? -1n : 1n)
}
function decimal(value: bigint) {
  return (value / 10000n).toString() + '.' + (value % 10000n).toString().padStart(4, '0').replace(/0{1,2}$/, '')
}

export function summarize(table: string[][], fallback: string): Report {
  const entries: Entry[] = []
  const totals = new Map<string, [bigint, bigint]>()
  const repeats = new Map<string, number[]>()
  let columns: { date: number; merchant: number; currency: number; debit: number; credit: number; amount: number; account: number } | undefined
  let skipped = 0
  if (table.length > 10001) throw new Error('Choose a statement with 10,000 rows or fewer.')
  table.forEach((cells, i) => {
    const fields = cells.map(c => c.trim())
    const headers = fields.map(c => c.toLowerCase())
    const col = (...names: string[]) => headers.findIndex(x => names.includes(x))
    const date = col('date', 'posted', 'day', 'transaction date', 'trans date')
    const merchant = col('description', 'merchant', 'payee', 'narration', 'particulars')
    if (date >= 0 && merchant >= 0) {
      columns = { date, merchant, currency: col('currency','ccy','iso'), amount: col('amount','value','total'), debit: col('debit','withdrawal','withdrawals','withdraws'), credit: col('credit','deposit','deposits'), account: col('account','wallet','card') }
      return
    }
    if (!columns || fields.every(x => !x)) return
    const c = columns
    try {
      const currency = c.currency >= 0 ? fields[c.currency]?.toUpperCase() : fallback
      if (!currencies.has(currency) || !fields[c.merchant] || !/^\d{1,4}[-/. ](?:\d{1,2}|[A-Za-z]{3})[-/. ]\d{1,4}$/.test(fields[c.date])) throw new Error('row')
      let amount: bigint
      if (c.debit >= 0 || c.credit >= 0) {
        const side = (n: number) => !fields[n] || fields[n] === '-' ? 0n : units(fields[n])
        const debit = side(c.debit), credit = side(c.credit)
        if (debit < 0n || credit < 0n || (debit > 0n && credit > 0n)) throw new Error('direction')
        amount = credit - debit
      } else amount = units(fields[c.amount] ?? '')
      if (!amount) throw new Error('zero')
      const isDebit = amount < 0n
      const magnitude = isDebit ? -amount : amount
      const sum = totals.get(currency) ?? [0n, 0n]
      sum[isDebit ? 0 : 1] += magnitude
      totals.set(currency, sum)
      const entry: Entry = { row: i + 1, date: fields[c.date], merchant: fields[c.merchant], amount: decimal(magnitude), currency, direction: isDebit ? 'Debit' : 'Credit' }
      entries.push(entry)
      if (isDebit) {
        const key = JSON.stringify([entry.merchant, currency, entry.amount, fields[c.account] ?? ''])
        const group = repeats.get(key) ?? []
        group.push(entry.row)
        repeats.set(key, group)
      }
    } catch { skipped++ }
  })
  if (!entries.length) throw new Error('No supported transaction rows found. Check the format and currency, or try a CSV export.')
  return { entries, skipped, totals: [...totals].map(([ccy, [d,c]]) => [ccy, decimal(d), decimal(c)]), repeats: [...repeats].filter(([,rows]) => rows.length >= 2).map(([key,rows]) => [JSON.parse(key).slice(0,3).join(' · '),rows]) }
}

export async function readStatement(file: File, currency: string): Promise<Report> {
  if (!file.size || file.size > 1048576) throw new Error('Choose a nonempty file up to 1 MiB.')
  const data = new Uint8Array(await file.arrayBuffer())
  const pdf = new TextDecoder().decode(data.slice(0,5)) === '%PDF-'
  if (pdf && /\.pdf$/i.test(file.name)) {
    const { pdfTable } = await import('./device-pdf')
    return summarize(await pdfTable(data), currency)
  }
  if (pdf || !/\.csv$/i.test(file.name) || data.includes(0)) throw new Error('Choose a UTF-8 CSV or a supported text PDF.')
  let csv: string
  try { csv = new TextDecoder('utf-8', { fatal: true }).decode(data) } catch { throw new Error('Save the CSV as UTF-8 and try again.') }
  const parsed = Papa.parse<string[]>(csv, { delimitersToGuess: [',',';','\t'], skipEmptyLines: false })
  if (parsed.errors.length) throw new Error('The CSV has an unreadable delimiter or quoted field.')
  return summarize(parsed.data, currency)
}
