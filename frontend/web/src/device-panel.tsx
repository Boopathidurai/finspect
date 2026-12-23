import { useEffect, useRef, useState } from 'react'
import { readStatement, type Report } from './device-report'

export function DevicePanel() {
  const [report, setReport] = useState<Report | null>(null)
  const [status, setStatus] = useState('')
  const [currency, setCurrency] = useState('')
  const [limit, setLimit] = useState(50)
  const generation = useRef(0)
  useEffect(() => () => { generation.current++ }, [])
  function clear() { generation.current++; setReport(null); setStatus(''); setLimit(50) }
  async function analyze(file?: File) {
    clear()
    if (!file) return
    const id = generation.current
    setStatus('Reading your statement on this device…')
    try {
      const next = await readStatement(file, currency)
      if (generation.current === id) { setReport(next); setStatus('') }
    } catch (error) { if (generation.current === id) setStatus(error instanceof Error ? error.message : 'Could not read this statement.') }
  }
  return <section id="upload" className="panel" aria-labelledby="device-heading">
    <p className="section-label">On this device</p><h2 id="device-heading">Analyze your statement</h2>
    <p>Your file stays in this tab. Closing the tab or clearing the report removes it from this view.</p>
    <details className="format-guide"><summary>Supported files</summary><p>Choose a UTF-8 CSV or selectable-text PDF with a date, description or merchant, and debit/credit columns or a signed amount (negative for debits). PDF tables need aligned columns or pipe separators. Scans and locked PDFs are unsupported. Limit 1 MiB, 10 PDF pages and 10,000 rows.</p></details>
    <label>Currency if missing from file <select value={currency} onChange={e => { clear(); setCurrency(e.target.value) }}>
      <option value="">Use the file’s currency</option>{Intl.supportedValuesOf('currency').map(c => <option key={c}>{c}</option>)}
    </select></label>
    <label>Choose CSV or PDF <input type="file" accept=".csv,.pdf" onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void analyze(file) }} /></label>
    <p role="status">{status}</p>
    {report && <><div className="section-title-row"><h2>Statement report</h2><button className="quiet-button" onClick={clear}>Clear report</button></div>
      <p>{report.entries.length} transaction rows analyzed · {report.skipped} nonempty rows skipped after the header. Check the dates, amounts and directions against your statement.</p>
      <div className="table-wrap"><table><thead><tr><th>Currency</th><th>Total debits</th><th>Total credits</th></tr></thead><tbody>{report.totals.map(([c,d,v]) => <tr key={c}><td>{c}</td><td>{d}</td><td>{v}</td></tr>)}</tbody></table></div>
      <h3>Repeated debits</h3><p>Exact matches on description, amount, currency and account when present. These can include transfers and ordinary purchases. They do not establish a billing error or subscription.</p>
      {report.repeats.length ? <ul>{report.repeats.slice(0,50).map(([label, rows]) => <li key={rows[0]}>{label} · Rule DEVICE-01 · {rows.length} matching rows <details><summary>Source rows</summary>{rows.join(', ')}</details></li>)}</ul> : <p>No exact repeats found.</p>}
      {report.repeats.length > 50 && <p>Showing the first 50 groups.</p>}
      <h3>Transaction rows</h3><p>Dates are shown as printed. PDF row numbers refer to extracted text lines.</p>
      <div className="table-wrap"><table className="activity-table"><thead><tr>{['Row','Date','Description','Direction','Amount'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{report.entries.slice(0,limit).map(e => <tr key={e.row}><td>{e.row}</td><td>{e.date}</td><td>{e.merchant}</td><td>{e.direction}</td><td>{e.currency} {e.amount}</td></tr>)}</tbody></table></div>
      {limit < report.entries.length && <button className="quiet-button" onClick={() => setLimit(limit + 100)}>Show more rows</button>}</>}
  </section>
}
