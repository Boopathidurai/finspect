import { StrictMode, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

type Source = { id: string; row: number; date: string; merchant: string; currency: string; amount: string; direction: string }
type Finding = { id: string; rule: string; version: number; merchant: string; currency: string; amount: string; explanation: string; limitation: string; sources: string[] }
type Audit = {
  id: string; accepted: number; from: string | null; through: string | null
  warnings: { row: number; code: string }[]
  series: { merchant: string; cadence: string; confidence: string; sources: string[] }[]
  findings: Finding[]; sources: Source[]; statuses: Record<string, string>
  settings: { growth: number; minimumInr: number }
}
type Session = { token: string; audit: Audit }

const previewCharges = [
  { month: 'Jan', amount: 199 }, { month: 'Feb', amount: 199 },
  { month: 'Mar', amount: 199 }, { month: 'Apr', amount: 239 },
]

function SamplePreview() {
  return <figure className="preview">
    <figcaption><span className="preview-dot" aria-hidden="true" /> Sample preview</figcaption>
    <div className="preview-heading">
      <div><span>Recurring charge</span><strong>Streamhouse</strong></div>
      <span className="preview-change">↑ {money('40', 'INR')}</span>
    </div>
    <ul className="preview-chart" aria-label="Streamhouse sample charges from January to April">
      {previewCharges.map(charge => <li key={charge.month} title={money(String(charge.amount), 'INR')}>
        <span className="chart-track" aria-hidden="true"><span /></span>
        <span className="sr-only">{money(String(charge.amount), 'INR')} in </span><span>{charge.month}</span>
      </li>)}
    </ul>
  </figure>
}

const labels: Record<string, string> = {
  'LR-002': 'Price increase', 'LR-003': 'Possible duplicate debit',
  'LR-004': 'Debit after cancellation', 'LR-005': 'Expected refund shortfall',
  rejected_row: 'Check the date, amount, currency and number of columns.',
  ambiguous_payment_merchant: 'Payment processor descriptor needs merchant confirmation.',
  balance_mismatch: 'Signed amount does not match the running balance change.',
}
const date = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z'))
const money = (value: string, currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value as unknown as number)

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api/v1' + path, { ...init, cache: 'no-store' })
  if (!response.ok) {
    const error = await response.json().catch(() => ({})) as { code?: string }
    const messages: Record<number, string> = {
      400: 'Check the statement format or submitted fields.',
      403: 'Statement upload is disabled in sample mode.',
      404: 'This audit has expired. Start a new audit.',
      415: 'Select a supported UTF-8 CSV file.',
    }
    throw new Error(error.code === 'unsupported_header' ? 'The CSV header does not match a supported profile.' :
      messages[response.status] ?? 'The service could not complete this request. Try again.')
  }
  return response.json() as Promise<T>
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [local, setLocal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const audit = session?.audit
  const auditId = audit?.id
  const overview = useRef<HTMLHeadingElement>(null)
  const sources = new Map(audit?.sources.map(source => [source.id, source]))
  const recurring = audit?.series.filter(item => item.cadence !== 'INSUFFICIENT_DATA') ?? []
  const reviewed = audit?.findings.filter(finding => audit.statuses[finding.id]).length ?? 0

  useEffect(() => {
    api<{ localImport: boolean }>('/capabilities').then(result => setLocal(result.localImport)).catch(() => {})
  }, [])

  useEffect(() => {
    if (auditId) overview.current?.focus()
  }, [auditId])

  async function perform(action: () => Promise<Session>) {
    setBusy(true)
    setError('')
    try { setSession(await action()) }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'The request failed.') }
    finally { setBusy(false) }
  }

  function update(path: string, method: string, body: unknown) {
    if (!session) return
    void perform(async () => ({
      token: session.token,
      audit: await api<Audit>('/audits/' + session.audit.id + path, {
        method, headers: { Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    }))
  }

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const file = new FormData(event.currentTarget).get('statement')
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith('.csv') || file.size === 0 || file.size > 1048576) {
      setError('Select a UTF-8 CSV file up to 1 MiB.')
      return
    }
    void perform(() => api<Session>('/audits/import', { method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: file }))
  }

  return <div className="shell" id="home">
    <header className="topbar">
      <a className="brand" href="#home"><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span> FinSpect</a>
      {audit && <nav aria-label="Audit navigation"><a href="#overview">Overview</a><a href="#findings">Findings</a></nav>}
      <span className="privacy-label">{local ? 'Local import enabled' : 'Synthetic demo'}</span>
    </header>
    <main>
    <section className="welcome" aria-labelledby="welcome-title">
      <div className="hero-copy">
        <p className="section-label">Statement intelligence</p>
        <h1 id="welcome-title">See what<br /> <em>keeps adding up.</em></h1>
        <p className="intro">Find recurring charges and understand what changed, with the statement rows behind each finding.</p>
        <div className="hero-actions">
          <button className="primary" disabled={busy} onClick={() => void perform(() => api<Session>('/audits/sample', { method: 'POST' }))}>Load sample statement <span aria-hidden="true">↗</span></button>
          {local && <a className="upload-link" href="#upload">Upload CSV</a>}
        </div>
      </div>
      <SamplePreview />
    </section>
    {local && <section className="upload-panel" id="upload" aria-labelledby="upload-title">
      <div><h2 id="upload-title">Audit a CSV</h2><p>Local upload · UTF-8 CSV up to 1 MiB</p></div>
      <form onSubmit={upload} className="upload-form">
        <label>Statement CSV <input type="file" accept=".csv,text/csv" name="statement" required /></label>
        <button className="secondary" disabled={busy}>Audit CSV</button>
      </form>
    </section>}
    {busy && <p className="notice" role="status">Working…</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {audit && <section className="dashboard" aria-label="Audit results" aria-busy={busy} key={audit.id}>
      <header className="section-heading" id="overview">
        <div><p className="section-label">Audit results</p><h2 ref={overview} tabIndex={-1}>Statement overview</h2></div>
        {audit.from && audit.through && <p className="coverage">{date(audit.from)} – {date(audit.through)}</p>}
      </header>
      <dl className="stats">
        <div><dt>Rows analyzed</dt><dd>{audit.accepted}</dd></div>
        <div><dt>Recurring series</dt><dd>{recurring.length}</dd></div>
        <div><dt>Findings</dt><dd>{audit.findings.length}</dd></div>
        <div><dt>Cases assessed</dt><dd>{reviewed}</dd></div>
      </dl>
      {audit.warnings.length > 0 && <details className="panel warnings"><summary>Import warnings ({audit.warnings.length})</summary>
        <ul>{audit.warnings.map((warning, index) => <li key={index}>Row {warning.row} · {labels[warning.code] ?? warning.code}</li>)}</ul>
      </details>}
      <section className="recurring">
        <h2>Recurring spend</h2>
        {recurring.length === 0 && <p>More matching charges are needed to identify a recurring schedule.</p>}
        {!!recurring.length && <ul className="series-list">{recurring.map(item =>
          <li key={item.sources[0]}><strong>{item.merchant}</strong><span>{item.cadence.toLowerCase()}</span><span className="confidence">{item.confidence.toLowerCase()} confidence</span></li>)}</ul>}
      </section>
      <section className="findings" id="findings">
        <h2>Findings to review</h2>
        <p className="muted">Potential amounts are estimates. Verified recovery requires separate evidence.</p>
        {audit.findings.length === 0 && <p className="empty">No findings for the current rules and statement coverage.</p>}
        {!!audit.findings.length && <div className="finding-grid">{audit.findings.map(finding => <article className="finding-card" key={finding.id}>
        <div className="finding-top"><span className="finding-icon" aria-hidden="true">{finding.rule === 'LR-002' ? '↗' : '◈'}</span><span className="merchant">{finding.merchant}</span></div>
        <h3>{labels[finding.rule] ?? finding.rule}</h3>
        <p className="finding-amount"><strong>{money(finding.amount, finding.currency)}</strong> potential</p>
        <p className="muted">{finding.explanation}</p>
        <details className="evidence"><summary>View evidence</summary>
          <p className="muted">{finding.rule} v{finding.version} · {finding.limitation}</p>
          <ul className="source-list">{finding.sources.map(id => {
            const source = sources.get(id)
            return source && <li key={id}><span>Row {source.row} · {date(source.date)}</span><strong>{source.direction.toLowerCase()} {money(source.amount, source.currency)}</strong></li>
          })}</ul>
        </details>
        <label className="case-status">Case status <select disabled={busy} value={audit.statuses[finding.id] ?? 'POTENTIAL'}
          onChange={event => update('/case', 'PATCH', { findingId: finding.id, status: event.target.value })}>
          <option value="POTENTIAL" disabled>Potential issue</option>
          <option value="REVIEWED">Reviewed</option><option value="CONFIRMED">User confirmed</option>
          <option value="DISMISSED">Dismissed</option><option value="RESOLVED">User resolved</option>
        </select></label>
      </article>)}</div>}
      </section>
      <div className="audit-tools">
      {audit.sources.some(source => source.direction === 'DEBIT') && <details className="panel">
        <summary>Cancellation or expected refund</summary>
        <form onSubmit={event => {
          event.preventDefault()
          const fields = new FormData(event.currentTarget)
          update('/terms', 'PUT', {
            transactionId: fields.get('transaction'), cancellation: fields.get('cancellation') || null,
            refundDue: fields.get('due') || null, refundAmount: fields.get('refund') || null,
          })
        }}>
          <label>Original debit <select name="transaction">{audit.sources.filter(source => source.direction === 'DEBIT').map(source =>
            <option key={source.id} value={source.id}>Row {source.row} · {source.merchant} · {money(source.amount, source.currency)}</option>)}</select></label>
          <label>Effective cancellation date <input type="date" name="cancellation" /></label>
          <label>Promised refund date <input type="date" name="due" /></label>
          <label>Expected refund in debit currency <input inputMode="decimal" name="refund" pattern="[0-9]+([.][0-9]+)?" /></label>
          <button className="secondary" disabled={busy}>Check terms</button>
        </form>
      </details>}
      <details className="panel"><summary>Price rule settings</summary>
        <form onSubmit={event => {
          event.preventDefault()
          const fields = new FormData(event.currentTarget)
          update('/settings', 'PUT', { growth: fields.get('growth'), minimumInr: fields.get('minimum') })
        }}>
          <label>Relative increase (0.05 = 5%) <input name="growth" type="number" min="0" max="1" step="0.0001" defaultValue={audit.settings.growth} required /></label>
          <label>Minimum increase (INR) <input name="minimum" type="number" min="0" max="1000000" step="0.01" defaultValue={audit.settings.minimumInr} required /></label>
          <button className="secondary" disabled={busy}>Apply settings</button>
        </form>
      </details>
      </div>
    </section>}
    </main>
    <footer><a href="#home">FinSpect</a><span>{local ? 'Local statement analysis' : 'Sample data only'}</span></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
