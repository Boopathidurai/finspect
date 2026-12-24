import Papa from 'papaparse'

const currencies = new Set(Intl.supportedValuesOf('currency'))
export type Entry = { row: number; date: string; merchant: string; amount: string; direction: 'Debit' | 'Credit'; currency: string; month?: string }
type Observation = { title: string; merchant: string; explanation: string; rule: string; rows: number[]; difference?: string }
export type Report = { entries: Entry[]; totals: [string, string, string][]; repeats: [string, number[]][]; skipped: number; findings: Observation[]; recurring: Observation[]; undated: number }

type Columns = { date: number; merchant: number; currency: number; debit: number; credit: number; amount: number; account: number; reference: number; headerCurrency?: string }
const unsupportedHeader = 'Unsupported statement header. Include transaction date, description or narration, and debit/credit or signed amount columns.'

function columnsFor(fields: string[]): Columns | undefined {
  const headers = fields.map(value => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim())
  const col = (...names: string[]) => headers.findIndex(name => names.includes(name))
  const date = col('date', 'posted', 'day', 'transaction date', 'trans date', 'txn date', 'posted date')
  const merchant = col('description', 'merchant', 'payee', 'narration', 'particulars', 'particulars narration', 'narration particulars', 'details')
  const debit = col('debit', 'withdrawal', 'withdrawals', 'withdraws', 'withdrawal dr', 'withdrawals dr', 'debit amount', 'withdrawal amount', 'dr')
  const credit = col('credit', 'deposit', 'deposits', 'deposit cr', 'deposits cr', 'credit amount', 'deposit amount', 'cr')
  const amount = col('amount', 'value', 'total')
  if (date < 0 || merchant < 0 || (debit < 0 && credit < 0 && amount < 0)) return undefined
  // A currency-qualified balance header identifies the statement currency; its values are never transaction amounts.
  const headerCurrency = fields.map(value => /^\s*balance\s*\(\s*([a-z]{3})\s*\)\s*$/i.exec(value)?.[1].toUpperCase()).find(code => code && currencies.has(code))
  return { date, merchant, debit, credit, amount, headerCurrency, currency: col('currency', 'ccy', 'iso'), account: col('account', 'wallet', 'card'), reference: col('reference', 'id', 'txn', 'transaction id', 'ref chq no', 'ref cheque no', 'ref', 'chq no', 'utr', 'reference no') }
}

function calendarDate(text: string, order: string) {
  const parts = text.split(/[-/. ]/)
  let year: number, month: number, day: number
  if (parts[0].length === 4) [year,month,day] = parts.map(Number)
  else {
    year = Number(parts[2])
    const named = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(parts[1].toLowerCase()) + 1
    if (parts[2].length === 2 && (named || order === 'DMY' || order === 'MDY')) year += 2000
    if (named) { month = named; day = Number(parts[0]) }
    else if (order === 'DMY') [day,month] = parts.map(Number)
    else if (order === 'MDY') [month,day] = parts.map(Number)
    else return null
  }
  const date = new Date(Date.UTC(year,month-1,day))
  return year >= 1900 && date.getUTCFullYear() === year && date.getUTCMonth() === month-1 && date.getUTCDate() === day ? date : null
}

// Old saved reports can be charted only when the printed date is unambiguous.
export function statementMonth(text: string) {
  if (!/^\d{1,4}[-/. ](?:\d{1,2}|[A-Za-z]{3})[-/. ]\d{1,4}$/.test(text)) return undefined
  return calendarDate(text, '')?.toISOString().slice(0, 7)
}

function inspect(group: {entry: Entry; date: Date; reference: string}[], findings: Observation[], recurring: Observation[]) {
  group.sort((a,b) => +a.date - +b.date || a.entry.row-b.entry.row)
  const sameDay = new Map<string, typeof group>()
  for (const item of group) {
    const key = item.date.toISOString() + '/' + item.entry.amount
    const matches = sameDay.get(key) ?? []
    matches.push(item)
    sameDay.set(key,matches)
  }
  for (const matches of sameDay.values()) {
    if (matches.length < 2) continue
    const { merchant, currency, amount } = matches[0].entry
    const refs = matches.map(x => x.reference)
    const distinct = refs.every(Boolean) && new Set(refs).size === refs.length
    findings.push({title: distinct ? 'Possible duplicate charge' : 'Repeated statement rows', rule:'DEVICE-02', merchant,
      explanation: `${matches.length} debits of ${currency} ${amount} on the same date. ${distinct ? 'References differ. Check whether these were separate purchases.' : 'Missing or shared references make duplicate records indistinguishable from separate charges.'}`,
      rows: matches.map(x => x.entry.row) })
  }
  let run: typeof group = []
  function finish() {
    if (run.length < 3) return
    const { merchant, currency } = run[0].entry
    recurring.push({title:'Possible monthly charge', rule:'DEVICE-03', merchant, explanation:`${run.length} consecutive months with a debit near the same calendar day in ${currency}. Timing alone cannot confirm a subscription.`,rows:run.map(x => x.entry.row)})
    for (let i=3; i<run.length; i++) {
      const baseline = run.slice(i-3,i).map(x => units(x.entry.amount)).sort((a,b) => a<b ? -1 : a>b ? 1 : 0)[1]
      const current = units(run[i].entry.amount)
      if (current * 100n <= baseline * 110n) continue
      findings.push({title:'Possible price increase', rule:'DEVICE-04', merchant, difference: '+' + currency + ' ' + decimal(current-baseline), explanation:`Debit rose from a three-charge median of ${currency} ${decimal(baseline)} to ${currency} ${decimal(current)} (+${currency} ${decimal(current-baseline)}). This exceeds the 10% review threshold. Usage or plan changes can also explain it.`, rows:run.slice(i-3,i+1).map(x=>x.entry.row)})
    }
  }
  for (const item of group) {
    if (run.length) {
      const prev = run[run.length-1].date
      const expectedDay = Math.min(run[0].date.getUTCDate(), new Date(Date.UTC(item.date.getUTCFullYear(),item.date.getUTCMonth()+1,0)).getUTCDate())
      const months = (item.date.getUTCFullYear()-prev.getUTCFullYear())*12 + item.date.getUTCMonth()-prev.getUTCMonth()
      if (months !== 1 || Math.abs(item.date.getUTCDate()-expectedDay)>3) { finish(); run=[] }
    }
    run.push(item)
  }
  finish()
}

function units(value: string) {
  const match = /^([+-]?)(\d{1,16}|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.(\d{1,4}))?$/.exec(value)
  if (!match || value.length > 25) throw new Error('amount')
  return BigInt(match[2].replaceAll(',', '') + (match[3] ?? '').padEnd(4, '0')) * (match[1] === '-' ? -1n : 1n)
}
function decimal(value: bigint) {
  return (value / 10000n).toString() + '.' + (value % 10000n).toString().padStart(4, '0').replace(/0{1,2}$/, '')
}

export function summarize(table: string[][], fallback: string, order = ''): Report {
  const groups = new Map<string, Parameters<typeof inspect>[0]>()
  const findings: Observation[] = [], recurring: Observation[] = []
  let undated = 0
  const entries: Entry[] = []
  const totals = new Map<string, [bigint, bigint]>()
  const repeats = new Map<string, number[]>()
  let columns: Columns | undefined
  let skipped = 0
  if (table.length > 10001) throw new Error('Choose a statement with 10,000 rows or fewer.')
  table.forEach((cells, i) => {
    const fields = cells.map(c => c.trim())
    const header = columnsFor(fields)
    if (header) {
      if (header.currency < 0 && header.headerCurrency && fallback && fallback !== header.headerCurrency) throw new Error(`Currency conflict: the statement header specifies ${header.headerCurrency}, but ${fallback} was selected. Choose the file's currency or ${header.headerCurrency}.`)
      if (header.currency < 0 && !header.headerCurrency && !currencies.has(fallback)) throw new Error('Select the statement currency in “Currency if missing from file”, then choose the file again.')
      columns = header
      return
    }
    if (!columns || fields.every(x => !x)) return
    const c = columns
    try {
      const currency = (c.currency >= 0 ? fields[c.currency]?.toUpperCase() : undefined) || c.headerCurrency || fallback
      if (!currencies.has(currency) || !fields[c.merchant] || !/^\d{1,4}[-/. ](?:\d{1,2}|[A-Za-z]{3})[-/. ]\d{1,4}$/.test(fields[c.date])) throw new Error('row')
      const dateText = fields[c.date]
      const calendar = calendarDate(dateText, order)
      const knownOrder = /^\d{4}[-/. ]/.test(dateText) || /[A-Za-z]/.test(dateText) || order === 'DMY' || order === 'MDY'
      if (knownOrder && !calendar) throw new Error('date')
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
      const entry: Entry = { row: i + 1, date: fields[c.date], merchant: fields[c.merchant], amount: decimal(magnitude), currency, direction: isDebit ? 'Debit' : 'Credit', ...(calendar ? {month: calendar.toISOString().slice(0,7)} : {}) }
      entries.push(entry)
      if (isDebit) {
        if (!calendar) undated++
        else if (!/\b(transfer|reversal|refund|paypal|razorpay|paytm|billdesk)\b/i.test(entry.merchant)) {
          const identity = JSON.stringify([entry.merchant, currency, fields[c.account] ?? ''])
          const history = groups.get(identity) ?? []
          history.push({entry, date:calendar, reference:fields[c.reference] ?? ''})
          groups.set(identity, history)
        }
        const key = JSON.stringify([entry.merchant, currency, entry.amount, fields[c.account] ?? ''])
        const group = repeats.get(key) ?? []
        group.push(entry.row)
        repeats.set(key, group)
      }
    } catch { skipped++ }
  })
  if (!columns) throw new Error(unsupportedHeader)
  if (!entries.length) throw new Error('No supported transaction rows found. Check transaction dates, debit/credit amounts and currency.')
  for (const group of groups.values()) inspect(group, findings, recurring)
  return { entries, skipped, findings, recurring, undated, totals: [...totals].map(([ccy, [d,c]]) => [ccy, decimal(d), decimal(c)]), repeats: [...repeats].filter(([,rows]) => rows.length >= 2).map(([key,rows]) => [JSON.parse(key).slice(0,3).join(' · '),rows]) }
}

export async function readStatement(file: File, currency: string, order = ''): Promise<Report> {
  if (!file.size || file.size > 1048576) throw new Error('Choose a nonempty file up to 1 MiB.')
  const data = new Uint8Array(await file.arrayBuffer())
  const pdf = new TextDecoder().decode(data.slice(0,5)) === '%PDF-'
  if (pdf && /\.pdf$/i.test(file.name)) {
    const { pdfTable } = await import('./device-pdf')
    return summarize(await pdfTable(data), currency, order)
  }
  if (pdf || !/\.csv$/i.test(file.name) || data.includes(0)) throw new Error('Choose a UTF-8 CSV or a supported text PDF.')
  let csv: string
  try { csv = new TextDecoder('utf-8', { fatal: true }).decode(data) } catch { throw new Error('Save the CSV as UTF-8 and try again.') }
  const delimiters = [',', ';', '\t']
  const parsed = Papa.parse<string[]>(csv, { delimitersToGuess: delimiters, skipEmptyLines: false })
  const hasHeader = (rows: string[][]) => rows.some(row => columnsFor(row))
  if (!parsed.errors.length && hasHeader(parsed.data)) return summarize(parsed.data, currency, order)
  // Uneven bank export preambles can defeat delimiter guessing. Look for a recognized header instead.
  const candidates = delimiters.map(delimiter => Papa.parse<string[]>(csv, { delimiter, skipEmptyLines: false }))
    .filter(candidate => hasHeader(candidate.data))
  const valid = candidates.filter(candidate => !candidate.errors.length)
  if (valid.length === 1) return summarize(valid[0].data, currency, order)
  if (valid.length > 1) throw new Error('The CSV delimiter is ambiguous. Save the statement as a comma-separated CSV.')
  if (candidates.length || parsed.errors.some(error => error.type === 'Quotes')) throw new Error('The CSV has an unreadable delimiter or quoted field.')
  throw new Error(unsupportedHeader)
}
