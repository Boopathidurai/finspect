import { useEffect, useMemo, useRef, useState } from 'react'
import { readStatement, type Report } from './device-report'
import { deviceHistory, readSaved, removeSaved, writeSaved } from './device-history'
import { descriptionLabel, formatStatementMoney, monthlyActivity, proportionWidth } from './device-overview'

const commonCurrencies = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD', 'CAD']
const currencyOptions = Intl.supportedValuesOf('currency').filter(c => !commonCurrencies.includes(c))
const monthLabel = (month: string) => new Intl.DateTimeFormat(undefined, {month:'short', year:'numeric', timeZone:'UTC'}).format(new Date(month + '-01T00:00:00Z'))

function MonthlyOverview({report,currency}: {report: Report; currency: string}) {
  const {months,totalMonths,undated} = useMemo(() => monthlyActivity(report.entries,currency),[report,currency])
  const maximum = months.reduce((max,month) => month.debit > max || month.credit > max ? (month.debit > month.credit ? month.debit : month.credit) : max,0n)
  return <figure className="device-monthly panel" aria-label={`Monthly debit and credit amounts in ${currency}`}>
    <div className="device-chart-heading"><figcaption><h3>Monthly cash movement</h3><p className="muted">Debits and credits by transaction month · {currency}</p></figcaption>
      <div className="device-legend"><span><i className="debit" /> Debits</span><span><i className="credit" /> Credits</span></div></div>
    {months.length ? <div className="device-month-rows">{months.map(month => <div className="device-month-row" key={month.month}>
      <strong>{monthLabel(month.month)}</strong><div className="device-month-bars">
        {([['debit',month.debit],['credit',month.credit]] as const).map(([kind,amount]) => <div className="device-month-track-row" key={kind}>
          <span className="device-month-track" aria-hidden="true"><span className={kind} style={{width:`${proportionWidth(amount,maximum)}%`}} /></span>
          <span className="device-chart-amount"><span className="sr-only">{kind === 'debit' ? 'Debits: ' : 'Credits: '}</span>{formatStatementMoney(currency,amount)}</span>
        </div>)}
      </div></div>)}</div> : <div className="device-empty"><strong>Monthly totals unavailable</strong><p>Choose the printed date format and import again to chart dated transactions.</p></div>}
    {totalMonths > 6 && <p className="muted device-chart-note">Latest 6 of {totalMonths} months with dated transactions.</p>}
    {undated > 0 && <p className="muted device-chart-note">{undated} transactions with unrecognized or ambiguous dates are excluded from this chart, but included in the imported totals.</p>}
  </figure>
}

function Description({value}: {value:string}) {
  const label = descriptionLabel(value)
  return <div className="device-description"><strong>{label}</strong>{label !== value.trim() && <details><summary>Original description</summary><p>{value}</p></details>}</div>
}

function Observations({items,onRows}: {items: Report['findings']; onRows: (rows: number[]) => void}) {
  const [count,setCount] = useState(20)
  return <><div className="device-findings-grid">{items.slice(0,count).map(item => <article className="device-finding" data-rule={item.rule} key={item.rule + '-' + item.rows.join('-')}>
    <div className="device-finding-top"><span className="device-finding-label">{item.rule === 'DEVICE-03' ? 'Pattern to review' : 'Needs review'}</span><span className="device-rule">{item.rule}</span></div>
    <h4>{item.title}</h4><p className="device-finding-merchant">{descriptionLabel(item.merchant)}</p>
    {item.difference && <strong className="device-finding-delta">{item.difference} per charge</strong>}
    <p className="device-finding-copy">{item.explanation}</p><button className="quiet-button" onClick={() => onRows(item.rows)}>Inspect {item.rows.length} source rows</button>
  </article>)}</div>{items.length > count && <button className="quiet-button" onClick={() => setCount(count+20)}>Show more results</button>}</>
}
function download(report: Report) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  const a = document.createElement('a')
  a.href=url; a.download='finspect-device-report.json'; a.click()
  setTimeout(() => URL.revokeObjectURL(url),1000)
}

export function DevicePanel({owner}: {owner:string}) {
  const [report, setReport] = useState<Report | null>(null)
  const [status, setStatus] = useState('')
  const [currency, setCurrency] = useState('')
  const [order,setOrder] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (report) heading.current?.focus() }, [report])
  const [page, setPage] = useState(0)
  const [query,setQuery] = useState('')
  const [direction,setDirection] = useState('All')
  const [transactionCurrency,setTransactionCurrency] = useState('All')
  const [overviewCurrency,setOverviewCurrency] = useState('')
  const [selected,setSelected] = useState<number[] | null>(null)
  const [saved,setSaved] = useState<string[]>([])
  const [savedId,setSavedId] = useState('')
  const [writing,setWriting] = useState(false)
  const register = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    let live = true
    deviceHistory(owner).then(ids => { if(live) setSaved(ids) }).catch(() => { if(live) setStatus('Device history is unavailable in this browser.') })
    return () => { live=false }
  },[owner])
  useEffect(() => { if (selected) register.current?.focus() },[selected])
  const generation = useRef(0)
  useEffect(() => () => { generation.current++ }, [])
  function resetFilters() { setPage(0); setQuery(''); setDirection('All'); setTransactionCurrency('All') }
  function clear() { generation.current++; setReport(null); setStatus(''); resetFilters(); setSelected(null); setSavedId(''); setOverviewCurrency('') }
  function inspectRows(ids: number[]) { resetFilters(); setSelected(ids) }
  async function save() {
    if (!report || writing || savedId) return
    const version = generation.current
    setWriting(true)
    try {
      const id = await writeSaved(owner,report)
      setSaved(ids => [id,...ids])
      if (generation.current === version) { setSavedId(id); setStatus('Saved on this device.') }
    } catch { setStatus('Could not save this report. Check browser storage permissions or download the JSON.') }
    finally { setWriting(false) }
  }
  async function reopen(id:string) {
    clear()
    const version = generation.current
    try {
      const entry = await readSaved(id)
      if (version !== generation.current) return
      if (!entry) throw new Error()
      setSavedId(id); setReport(entry.report)
    } catch { setStatus('This saved report could not be opened.') }
  }
  async function erase(id:string) {
    if (!window.confirm('Delete this saved report from this browser?')) return
    try { await removeSaved(id); setSaved(ids => ids.filter(key => key !== id)); if(savedId === id) clear() }
    catch { setStatus('Could not delete the saved report.') }
  }
  const entriesByRow = useMemo(() => new Map(report?.entries.map(entry => [entry.row,entry]) ?? []),[report])
  const rowIds = useMemo(() => selected && new Set(selected),[selected])
  const rows = useMemo(() => report?.entries.filter(e => !rowIds || rowIds.has(e.row)) ?? [],[report,rowIds])
  const filteredRows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter(e => (direction === 'All' || e.direction === direction) && (transactionCurrency === 'All' || e.currency === transactionCurrency) && (!needle || `${e.row} ${e.date} ${e.merchant} ${descriptionLabel(e.merchant)} ${e.amount} ${e.currency}`.toLowerCase().includes(needle)))
  },[rows,query,direction,transactionCurrency])
  const pageSize = 25
  const currentPage = Math.min(page,Math.max(0,Math.ceil(filteredRows.length/pageSize)-1))
  const activeCurrency = overviewCurrency || report?.totals[0]?.[0] || ''
  const totals = report?.totals.find(([currency]) => currency === activeCurrency)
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
  return <section id="upload" className="device-workspace" aria-labelledby="device-heading">
    <div className="panel device-import-panel">
      <div className="device-import-heading"><div><p className="section-label">Private local analysis</p><h2 id="device-heading">Analyze your statement</h2><p>Upload a CSV or text PDF. Your statement is processed in this browser, not sent to the server.</p></div><a className="quiet-button" href="/example-billing-review.csv" download>Download example CSV</a></div>
      <div className="device-import-fields">
        <label>Currency if missing from file <select value={currency} onChange={e => { if (!report) setStatus(''); setCurrency(e.target.value) }}>
          <option value="">Use the file's currency</option><optgroup label="Common currencies">{commonCurrencies.map(c => <option key={c}>{c}</option>)}</optgroup><optgroup label="All other currencies">{currencyOptions.map(c => <option key={c}>{c}</option>)}</optgroup>
        </select><small>Choose INR for an Indian rupee statement with no currency column.</small></label>
        <label>Numeric date format <select value={order} onChange={e => { if (!report) setStatus(''); setOrder(e.target.value) }}>
          <option value="">Year first or named month</option><option value="DMY">Day / month / year</option><option value="MDY">Month / day / year</option>
        </select><small>Match the dates printed in the next file.</small></label>
        <label className="device-file-label">Choose CSV or PDF <input type="file" accept=".csv,.pdf" onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void analyze(file) }} /><small>Up to 1 MiB · 10 PDF pages · 10,000 rows</small></label>
      </div>
      {status && <p role="status" className="notice">{status}</p>}
      <div className="device-import-footer"><details className="format-guide"><summary>Supported files</summary><p>UTF-8 CSV or selectable-text PDF with date, description and debit/credit columns or a signed amount (negative is debit). Common bank headings including TRANS DATE, WITHDRAWS, Txn Date, Particulars / Narration and Withdrawal (Dr) are accepted. Balance (INR) identifies the currency; otherwise select it if missing. PDF tables need aligned columns or pipe separators. Scans and locked PDFs are unsupported.</p></details>
        {!!saved.length && <details className="device-saved"><summary>Saved on this device ({saved.length})</summary>{saved.map(id => <div key={id} className="device-actions"><span>{new Date(Number(id.split('/').at(-2))).toLocaleString()}</span><button className="quiet-button" onClick={() => void reopen(id)}>Open report</button><button className="quiet-button" onClick={() => void erase(id)}>Delete</button></div>)}</details>}</div>
    </div>
    {report && <section className="device-report-dashboard" aria-labelledby="device-report-title">
      <header className="device-report-heading"><div><p className="section-label">Statement overview</p><h2 ref={heading} tabIndex={-1} id="device-report-title">Statement report</h2><p className="muted">{report.entries.length.toLocaleString()} rows analyzed · {report.skipped.toLocaleString()} skipped</p></div>
        <div className="device-report-actions"><button className="secondary" disabled={writing || !!savedId} onClick={() => void save()}>{savedId ? 'Saved on this device' : 'Save on this device'}</button><button className="quiet-button" onClick={() => download(report)}>Download full report (JSON)</button><button className="quiet-button" onClick={clear}>Clear report</button></div>
      </header>
      <nav className="device-report-nav" aria-label="Statement report sections"><a href="#device-overview">Overview</a><a href="#device-anomalies">Billing review <span>{report.findings.length}</span></a><a href="#device-recurring">Recurring patterns <span>{report.recurring.length}</span></a><a href="#device-register">Transactions</a></nav>
      {report.skipped > 0 || report.undated > 0 ? <div className="notice device-quality-warning" role="status"><strong>Review import quality</strong><p>{report.skipped > 0 && `${report.skipped} nonempty rows were skipped. `}{report.undated > 0 && `${report.undated} debit rows have unrecognized or ambiguous dates and cannot be checked for calendar-based patterns. `}Check the printed date, currency and amount columns against your original statement.</p></div> : <p className="device-quality-ok"><span aria-hidden="true">✓</span> No nonempty rows skipped after the header. Check dates, directions and amounts against the original.</p>}
      <section id="device-overview" className="device-overview-section" aria-label="Statement totals">
        {report.totals.length > 1 && <label className="device-currency-filter">Overview currency <select value={activeCurrency} onChange={e=>setOverviewCurrency(e.target.value)}>{report.totals.map(([c])=><option key={c}>{c}</option>)}</select></label>}
        <dl className="device-kpis">
          <div className="device-kpi device-kpi-debit"><dt>Total debits</dt><dd>{totals && formatStatementMoney(totals[0],totals[1])}</dd><small>Money out · {activeCurrency}</small></div>
          <div className="device-kpi device-kpi-credit"><dt>Total credits</dt><dd>{totals && formatStatementMoney(totals[0],totals[2])}</dd><small>Money in · {activeCurrency}</small></div>
          <div className="device-kpi device-kpi-review"><dt>Potential anomalies</dt><dd>{report.findings.length}</dd><small>Review signals, not confirmed errors</small></div>
          <div className="device-kpi device-kpi-recurring"><dt>Recurring patterns</dt><dd>{report.recurring.length}</dd><small>Possible monthly charges</small></div>
        </dl>
        <MonthlyOverview report={report} currency={activeCurrency} />
      </section>
      <div className="device-review-layout">
        <section id="device-anomalies" className="panel device-review-section"><div className="device-review-heading"><div><p className="section-label">Billing review</p><h3>Potential billing anomalies ({report.findings.length})</h3></div></div>
          {report.findings.length ? <Observations items={report.findings} onRows={inspectRows} /> : <div className="device-empty"><strong>No matching anomalies in the rows checked</strong><p>Recheck new statements for changes or repeated charges. This is not a guarantee that billing is correct.</p></div>}
        </section>
        <section id="device-recurring" className="panel device-review-section"><div className="device-review-heading"><div><p className="section-label">Monthly patterns</p><h3>Recurring patterns ({report.recurring.length})</h3></div></div>
          {report.recurring.length ? <Observations items={report.recurring} onRows={inspectRows} /> : <div className="device-empty"><strong>No monthly pattern detected</strong><p>Matching descriptions and dates across three consecutive months are required. Different transaction IDs in bank narration can hide a recurring payment.</p></div>}
        </section>
      </div>
      <details className="panel device-method"><summary>How these findings are detected</summary><p>Checks match exact descriptions, currency and account (when present). Recognized transfer, reversal, refund and payment processor labels and credits are excluded from calendar-based anomaly checks. Price increases require four consecutive monthly debits; same-day repeats require two equal debits. Missing or shared references cannot establish separate duplicate charges. Recurring timing is a review signal, not a confirmed subscription.</p></details>
      <details className="panel device-repeats"><summary>Repeated debits ({report.repeats.length})</summary><p className="muted">Exact repeated descriptions and amounts, including ordinary purchases and transfers. Review the source before deciding whether a charge is incorrect.</p>
        {report.repeats.length ? <ul>{report.repeats.slice(0,50).map(([label, ids]) => { const first = entriesByRow.get(ids[0]); return <li key={ids[0]}><div><strong>{first ? descriptionLabel(first.merchant) : descriptionLabel(label)}</strong><small>{first ? formatStatementMoney(first.currency,first.amount) : ''} · {ids.length} matching rows · DEVICE-01</small></div><button className="quiet-button" onClick={()=>inspectRows(ids)}>Inspect {ids.length} rows</button></li>})}</ul> : <p>No exact repeats found.</p>}
        {report.repeats.length > 50 && <p className="muted">Showing the first 50 groups.</p>}
      </details>
      <section id="device-register" className="panel device-register"><div className="device-register-heading"><div><p className="section-label">Transaction register</p><h3 tabIndex={-1} ref={register}>{selected ? `Source transactions (${rows.length})` : 'Transaction rows'}</h3><p className="muted">Dates are shown as printed. Expand original descriptions when needed.</p></div>{selected && <button className="quiet-button" onClick={() => {setSelected(null);resetFilters()}}>Show all transactions</button>}</div>
        <div className="device-table-filters"><label>Search transactions <input type="search" placeholder="Description, date, row or amount" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}} /></label><label>Direction <select value={direction} onChange={e=>{setDirection(e.target.value);setPage(0)}}><option value="All">All directions</option><option>Debit</option><option>Credit</option></select></label>{report.totals.length > 1 && <label>Currency <select value={transactionCurrency} onChange={e=>{setTransactionCurrency(e.target.value);setPage(0)}}><option value="All">All currencies</option>{report.totals.map(([c])=><option key={c}>{c}</option>)}</select></label>}<button className="quiet-button" onClick={resetFilters}>Reset filters</button></div>
        <div className="table-wrap device-table-wrap"><table className="activity-table device-table"><thead><tr>{['Row','Date','Description','Direction','Amount'].map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{filteredRows.slice(currentPage*pageSize,(currentPage+1)*pageSize).map(e => <tr key={e.row}><td>{e.row}</td><td>{e.date}</td><td><Description value={e.merchant}/></td><td><span className={`direction-chip ${e.direction.toLowerCase()}`}>{e.direction}</span></td><td className="amount-cell">{formatStatementMoney(e.currency,e.amount)}</td></tr>)}</tbody></table></div>
        {!filteredRows.length && <div className="device-empty"><strong>No matching transactions</strong><p>Try a different search or reset the filters.</p></div>}
        <div className="device-pagination"><span>{filteredRows.length ? `${currentPage*pageSize+1}–${Math.min((currentPage+1)*pageSize,filteredRows.length)} of ${filteredRows.length.toLocaleString()} transactions` : '0 transactions'}</span><div><button className="quiet-button" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</button><button className="quiet-button" disabled={(currentPage+1)*pageSize>=filteredRows.length} onClick={()=>setPage(currentPage+1)}>Next</button></div></div>
      </section>
      <p className="muted device-privacy-note">This report stays in tab memory unless you save it on this device. Saving or downloading includes parsed transaction details: use a trusted device. Clearing the view does not delete saved copies.</p>
    </section>}
  </section>
}
