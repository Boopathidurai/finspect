import { useEffect, useRef, useState } from 'react'
import { readStatement, type Report } from './device-report'

function Observations({items}: {items: Report['findings']}) {
  const [count,setCount] = useState(20)
  return <><div className="history-list">{items.slice(0,count).map(item => <article className="history-finding" key={item.rule + '-' + item.rows.join('-')}>
    <div><strong>{item.title}</strong><span className="status-chip">{item.merchant}</span></div>
    <p>{item.explanation}</p><details><summary>View evidence · {item.rows.length} rows</summary><p>{item.rule} · Source rows {item.rows.join(', ')}</p></details>
  </article>)}</div>{items.length > count && <button className="quiet-button" onClick={() => setCount(count+20)}>Show more results</button>}</>
}
function download(report: Report) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  const a = document.createElement('a')
  a.href=url; a.download='finspect-device-report.json'; a.click()
  setTimeout(() => URL.revokeObjectURL(url),1000)
}

export function DevicePanel() {
  const [report, setReport] = useState<Report | null>(null)
  const [status, setStatus] = useState('')
  const [currency, setCurrency] = useState('')
  const [order,setOrder] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (report) heading.current?.focus() }, [report])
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
      const next = await readStatement(file, currency, order)
      if (generation.current === id) { setReport(next); setStatus('') }
    } catch (error) { if (generation.current === id) setStatus(error instanceof Error ? error.message : 'Could not read this statement.') }
  }
  return <section id="upload" className="panel" aria-labelledby="device-heading">
    <p className="section-label">On this device</p><h2 id="device-heading">Analyze your statement</h2>
    <p>Your file stays in this tab. Closing the tab or clearing the report removes it from this view.</p>
    <p><a href="/example-billing-review.csv" download>Download an example CSV</a> to try a report with a monthly price increase and a possible duplicate charge.</p>
    <details className="format-guide"><summary>Supported files</summary><p>Choose a UTF-8 CSV or selectable-text PDF with a date, description or merchant, and debit/credit columns or a signed amount (negative for debits). PDF tables need aligned columns or pipe separators. Scans and locked PDFs are unsupported. Limit 1 MiB, 10 PDF pages and 10,000 rows.</p></details>
    <label>Currency if missing from file <select value={currency} onChange={e => { clear(); setCurrency(e.target.value) }}>
      <option value="">Use the file’s currency</option>{Intl.supportedValuesOf('currency').map(c => <option key={c}>{c}</option>)}
    </select></label>
    <label>Numeric date format <select value={order} onChange={e => { clear(); setOrder(e.target.value) }}>
      <option value="">Year first or named month</option><option value="DMY">Day / month / year</option><option value="MDY">Month / day / year</option>
    </select></label>
    <label>Choose CSV or PDF <input type="file" accept=".csv,.pdf" onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void analyze(file) }} /></label>
    <p role="status">{status}</p>
    {report && <><div className="section-title-row"><h2 ref={heading} tabIndex={-1}>Statement report</h2><div><button className="quiet-button" onClick={() => download(report)}>Download full report (JSON)</button> <button className="quiet-button" onClick={clear}>Clear report</button></div></div>
      <p>{report.entries.length} transaction rows analyzed · {report.skipped} nonempty rows skipped after the header. Check the dates, amounts and directions against your statement.</p>
      <h3>Potential billing anomalies ({report.findings.length})</h3>
      {report.undated > 0 && <p role="status">{report.undated} debit rows have dates that could not be interpreted. Check the date format above and choose the file again.</p>}
      {report.findings.length ? <Observations items={report.findings} /> : <p>No matching anomalies in the rows checked. Same-day repeats need two equal debits. A price increase needs four monthly charges with the same description, currency and account.</p>}
      <h3>Recurring patterns ({report.recurring.length})</h3>
      {report.recurring.length ? <Observations items={report.recurring} /> : <p>No monthly pattern found across three consecutive months. A single statement may cover too little history.</p>}
      <p className="muted">Checks use exact descriptions and exclude credits and recognized transfer, reversal, refund and payment processor labels. Account separation depends on the file including an account column.</p>
      <h3>Debit and credit totals</h3>
      <div className="table-wrap"><table><thead><tr><th>Currency</th><th>Total debits</th><th>Total credits</th></tr></thead><tbody>{report.totals.map(([c,d,v]) => <tr key={c}><td>{c}</td><td>{d}</td><td>{v}</td></tr>)}</tbody></table></div>
      <h3>Repeated debits</h3><p>Exact matches on description, amount, currency and account when present. These can include transfers and ordinary purchases. They do not establish a billing error or subscription.</p>
      {report.repeats.length ? <ul>{report.repeats.slice(0,50).map(([label, rows]) => <li key={rows[0]}>{label} · Rule DEVICE-01 · {rows.length} matching rows <details><summary>Source rows</summary>{rows.join(', ')}</details></li>)}</ul> : <p>No exact repeats found.</p>}
      {report.repeats.length > 50 && <p>Showing the first 50 groups.</p>}
      <h3>Transaction rows</h3><p>Dates are shown as printed. PDF row numbers refer to extracted text lines.</p>
      <div className="table-wrap"><table className="activity-table"><thead><tr>{['Row','Date','Description','Direction','Amount'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{report.entries.slice(0,limit).map(e => <tr key={e.row}><td>{e.row}</td><td>{e.date}</td><td>{e.merchant}</td><td>{e.direction}</td><td>{e.currency} {e.amount}</td></tr>)}</tbody></table></div>
      {limit < report.entries.length && <button className="quiet-button" onClick={() => setLimit(limit + 100)}>Show more rows</button>}</>}
  </section>
}
