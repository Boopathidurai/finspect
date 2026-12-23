import { DevicePanel } from './device-panel'
const hostedDemo = import.meta.env.MODE === 'hosted'
import { StrictMode, useEffect, useRef, useState } from 'react'
import type { FormEvent, MouseEvent as ReactMouseEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { clearLocalCases, findingCaseKey, listLocalCases, saveLocalCase } from './local-cases'
import { buildFindingsReport, findingsCsv, findingsJson, findingsMarkdown } from './findings-export'
import { createRuleProfile, parseRuleProfile, ruleProfileJson } from './rule-profile'
import { currencyFractionDigits, sumRecoveries, validateRecoveryAmount } from './recovery-ledger'
import type { VerifiedRecovery } from './recovery-ledger'
import { AuditMenu, auditLinks, Icon, initials, WorkspaceMenu } from './workspace-menu'
import './style.css'

type Source = { id: string; caseKey: string; importNumber: number; row: number; date: string; merchant: string; currency: string; amount: string; direction: string }
type Finding = { id: string; rule: string; version: number; merchant: string; currency: string; amount: string; impact: string; explanation: string; limitation: string; sources: string[]; verifiedRecoveries?: VerifiedRecovery[] }
type Audit = {
  id: string; accepted: number; importCount: number; suppressedImports: number; from: string | null; through: string | null
  warnings: { importNumber: number; row: number; code: string }[]
  series: { merchant: string; cadence: string; confidence: string; sources: string[] }[]
  findings: Finding[]; sources: Source[]; statuses: Record<string, string>
  settings: { growth: number; minimumInr: number }
}
type Session = { token: string; audit: Audit }
type AccountProfile = { name: string; email: string }
type AccountSession = { token: string; profile: AccountProfile }
type HistorySummary = { id: string; createdAt: string; updatedAt: string; from: string | null; through: string | null; accepted: number; importCount: number; findingCount: number }
type AnalysisMode = 'SYNTHETIC' | 'LOCAL'
type TutorialView = 'WELCOME' | 'TOUR' | null

const tutorialSteps = [
  { label: '01 · Choose a view', title: 'Start with a sample or your own statement', body: 'Use the top-right mode buttons to choose a synthetic sample or analyze a CSV or supported text PDF on your computer.', icons: [
    { symbol: <Icon name="demo" />, title: 'Synthetic demo', detail: 'Explore sample transactions' },
    { symbol: <Icon name="local" />, title: 'Local statement', detail: 'Import your own file' },
  ] },
  { label: '02 · Explore your review', title: 'Open the Audit menu', body: 'Once a review starts, use the grid at the top right to jump to a section.', icons: auditLinks.map(link => ({
    ...link, symbol: <Icon name={link.id} />,
  })) },
  { label: '03 · My workspace', title: 'Your profile, history and help', body: 'Select your initials to edit your profile or show the help bar. The clock beside them opens saved reviews without leaving your current page.', icons: [
    { symbol: null, title: 'Profile', detail: 'Edit your details or log out' },
    { symbol: <Icon name="history" />, title: 'Analysis history', detail: 'Open saved reviews' },
    { symbol: '?', title: 'Quick tour', detail: 'Replay the guide from the bottom right' },
  ] },
]

const tutorialStorageKey = (email: string) => `finspect-tutorial-complete:${email.trim().toLowerCase()}`
const helpHiddenKey = 'finspect-help-hidden'
const helpDeskEmail = 'boopath.durai@gmail.com'
const footerTagline = 'Private spending insights'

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

function ActivityChart({ sources }: { sources: Source[] }) {
  const latest = sources.reduce((max, source) => source.date > max ? source.date : max, '')
  const anchorDate = latest ? new Date(`${latest}T00:00:00Z`) : new Date()
  const months = Array.from({ length: 6 }, (_, offset) => {
    const anchor = new Date(anchorDate)
    anchor.setUTCDate(1)
    anchor.setUTCMonth(anchor.getUTCMonth() - 5 + offset)
    const key = `${anchor.getUTCFullYear()}-${String(anchor.getUTCMonth() + 1).padStart(2, '0')}`
    return { key, label: new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' }).format(anchor), count: 0 }
  })
  for (const source of sources) {
    if (source.direction !== 'DEBIT') continue
    const month = months.find(item => item.key === source.date.slice(0, 7))
    if (month) month.count += 1
  }
  const max = Math.max(1, ...months.map(item => item.count))
  return <figure className="activity-chart" aria-label="Monthly debit transaction count">
    <figcaption>Debits by month <span>transaction count</span></figcaption>
    <div className="activity-bars">{months.map(month => <div className="activity-bar" key={month.key}>
      <span className="bar-value">{month.count}</span>
      <span className="bar-track"><span style={{ height: `${Math.max(4, month.count / max * 100)}%` }} /></span>
      <span className="bar-label">{month.label}</span>
    </div>)}</div>
  </figure>
}

const labels: Record<string, string> = {
  'LR-002': 'Price increase', 'LR-003': 'Possible duplicate debit',
  'LR-004': 'Debit after cancellation', 'LR-005': 'Expected refund shortfall',
  rejected_row: 'Check the date, amount, currency and number of columns.',
  ambiguous_payment_merchant: 'Payment processor descriptor needs merchant confirmation.',
  balance_mismatch: 'Signed amount does not match the running balance change.',
}
const statusLabels: Record<string, string> = {
  POTENTIAL: 'Potential', REVIEWED: 'Reviewed', CONFIRMED: 'User confirmed', LEGITIMATE: 'Legitimate',
  UNRESOLVED: 'Unresolved', DISMISSED: 'Dismissed', RESOLVED: 'Resolved',
}
const powershellQuote = (value: string) => `'${value.replace(/'/g, "''")}'`
const date = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z'))
const money = (value: string, currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value as unknown as number)

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if ((path.startsWith('/audits/') || path.startsWith('/history')) && !headers.has('X-Finspect-Account')) {
    const accountToken = sessionStorage.getItem('finspect-account-token')
    if (accountToken) headers.set('X-Finspect-Account', accountToken)
  }
  const response = await fetch('/api/v1' + path, { ...init, headers, cache: 'no-store' })
  if (!response.ok) {
    const error = await response.json().catch(() => ({})) as { code?: string }
    if (error.code === 'authentication_required') {
      window.dispatchEvent(new Event('finspect:auth-expired'))
      throw new Error('Your sign-in session expired. Sign in again to continue.')
    }
    if (path.startsWith('/auth/') && response.status === 400) {
      throw new Error(path.includes('password-reset') ? 'The recovery code is invalid or expired, or the new password does not meet the requirements.' : 'Check the name, email, and password fields, then try again.')
    }
    const messages: Record<number, string> = {
      400: 'FinSpect could not read this file automatically. Common bank headers, dates and quoted multi-line descriptions are detected for you. If needed, open Advanced CSV options to choose the columns. Scanned PDFs need a CSV export.',
      403: 'Statement upload is disabled in sample mode.',
      404: 'This audit has expired. Start a new audit.',
      415: 'Select a supported UTF-8 CSV or text-based PDF file.',
      401: 'Email or password was not accepted. Check your details and try again.',
      409: 'That email is already registered. Sign in or use another email.',
    }
    throw new Error(error.code === 'authentication_required' ? 'Your sign-in session expired. Sign in again to continue.' : error.code === 'history_unavailable' ? 'That saved analysis was not found or has been deleted.' : error.code === 'unsupported_header' ? 'The CSV header does not match a supported profile.' :
      error.code === 'invalid_registration' ? 'Enter a name, a valid email, and a password with at least 12 characters.' :
      error.code === 'invalid_profile' ? 'Enter a name and a valid email address.' :
      messages[response.status] ?? 'The service could not complete this request. Try again.')
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

function WorkspaceHelp({ onTour, onHide }: { onTour: () => void; onHide: () => void }) {
  return <div className="workspace-help" role="group" aria-label="Workspace help">
    <button type="button" className="help-tour" aria-label="Open the FinSpect quick tour" onClick={onTour}>
      <span aria-hidden="true">?</span> Quick tour
    </button>
    <button type="button" className="help-support" popoverTarget="support-panel">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 14v-3a9 9 0 0 1 18 0v6a4 4 0 0 1-4 4h-4" />
        <rect x="3" y="11" width="4" height="7" rx="2" /><rect x="17" y="11" width="4" height="7" rx="2" />
      </svg>
      Support
    </button>
    <section id="support-panel" popover="auto" aria-labelledby="support-title">
      <header>
        <h2 id="support-title">FinSpect support</h2>
        <button type="button" popoverTarget="support-panel" popoverTargetAction="hide" aria-label="Close support">×</button>
      </header>
      <div className="help-contact">
        <h3>Help desk</h3>
        <a href={`mailto:${helpDeskEmail}`}>{helpDeskEmail}</a>
      </div>
      <h3>Can’t import a statement?</h3>
      <p>{hostedDemo ? 'Choose Analyze my file on the home page. Use a CSV or a selectable-text PDF with labeled transaction columns.' : 'Choose local mode on the home page. If it’s disabled, enable local imports on your FinSpect service and refresh.'}</p>
      <h3>File won’t open?</h3>
      <p>For a scanned or locked PDF, try a CSV export. If the columns don’t match, use Advanced CSV options to map them.</p>
      <h3>Keep your data private</h3>
      <p>Use sample data to reproduce problems. Never share statements, account numbers, passwords or recovery codes.</p>
    </section>
    <button type="button" className="help-hide" aria-label="Hide help until next sign-in" title="Hide help until next sign-in" onClick={onHide}>×</button>
  </div>
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [local, setLocal] = useState(false)
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('SYNTHETIC')
  const [account, setAccount] = useState<AccountSession | null>(null)
  const [accountReady, setAccountReady] = useState(false)
  const historyDialog = useRef<HTMLDialogElement>(null)
  const historyRequest = useRef<AbortController | null>(null)
  const [accountMode, setAccountMode] = useState<'LOGIN' | 'REGISTER' | 'FORGOT' | 'RESET'>('LOGIN')
  const [accountMessage, setAccountMessage] = useState('')
  const [analysisHistory, setAnalysisHistory] = useState<HistorySummary[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [historyDetail, setHistoryDetail] = useState<{ summary: HistorySummary; audit: Audit } | null>(null)
  const [historyDetailLoading, setHistoryDetailLoading] = useState(false)
  const [tutorial, setTutorial] = useState<TutorialView>(null)
  const [tutorialStep, setTutorialStep] = useState(0)
  const [helpHidden, setHelpHidden] = useState(() => sessionStorage.getItem(helpHiddenKey) === '1')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [resetEmail, setResetEmail] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [transactionQuery, setTransactionQuery] = useState('')
  const [transactionDirection, setTransactionDirection] = useState('ALL')
  const [transactionLimit, setTransactionLimit] = useState(25)
  const [findingStatusFilter, setFindingStatusFilter] = useState('ACTIVE')
  const [findingRuleFilter, setFindingRuleFilter] = useState('ALL')
  const [caseSummaryFilter, setCaseSummaryFilter] = useState('ALL')
  const [copyMessage, setCopyMessage] = useState('')
  const [ruleProfileMessage, setRuleProfileMessage] = useState('')
  const [watchDirectory, setWatchDirectory] = useState(() => localStorage.getItem('finspect-watch-folder') ?? 'C:\\Statements')
  const [watchApiUrl, setWatchApiUrl] = useState(() => {
    const saved = localStorage.getItem('finspect-watch-api')
    return !saved || saved === 'http://127.0.0.1:8081' ? 'http://127.0.0.1:8080' : saved
  })
  const [watchPollSeconds, setWatchPollSeconds] = useState(() => Number(localStorage.getItem('finspect-watch-poll') ?? 5))
  const [mandateStatuses, setMandateStatuses] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem('finspect-mandate-review') ?? '{}') as Record<string, string> } catch { return {} }
  })
  const [mappingFile, setMappingFile] = useState<File | null>(null)
  const [mappingLines, setMappingLines] = useState<string[]>([])
  const [mappingHeaderLine, setMappingHeaderLine] = useState(1)
  const [mappingDelimiter, setMappingDelimiter] = useState(',')
  const [mappingMode, setMappingMode] = useState('SIGNED')
  const audit = session?.audit
  const auditId = audit?.id
  const overview = useRef<HTMLHeadingElement>(null)
  const mappedColumns = (mappingLines[mappingHeaderLine - 1] ?? '').split(mappingDelimiter).map(value => value.trim())

  useEffect(() => {
    localStorage.setItem('finspect-mandate-review', JSON.stringify(mandateStatuses))
  }, [mandateStatuses])
  useEffect(() => {
    localStorage.setItem('finspect-watch-folder', watchDirectory)
    localStorage.setItem('finspect-watch-api', watchApiUrl)
    localStorage.setItem('finspect-watch-poll', String(watchPollSeconds))
  }, [watchDirectory, watchApiUrl, watchPollSeconds])

  async function wipeSession() {
    if (!session || !account || busy) return
    setBusy(true)
    try {
      const response = await fetch(`/api/v1/audits/${session.audit.id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${session.token}`, 'X-Finspect-Account': account.token }, cache: 'no-store',
      })
      if (!response.ok && response.status !== 404) {
        const result = await response.json().catch(() => ({})) as { code?: string }
        if (result.code === 'authentication_required') window.dispatchEvent(new Event('finspect:auth-expired'))
        throw new Error(result.code === 'authentication_required' ? 'Your sign-in session expired. Sign in again, then retry.' : 'Could not wipe the active audit. Please try again.')
      }
      setSession(null)
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not wipe the active audit.')
    } finally {
      setBusy(false)
    }
  }
  const sources = new Map(audit?.sources.map(source => [source.id, source]))
  const recurring = audit?.series.filter(item => item.cadence !== 'INSUFFICIENT_DATA') ?? []
  const reviewed = audit?.findings.filter(finding => audit.statuses[finding.id]).length ?? 0
  const transactionRows = (audit?.sources ?? []).filter(source => {
    const query = transactionQuery.trim().toLocaleLowerCase()
    const textMatch = !query || source.merchant.toLocaleLowerCase().includes(query) ||
      String(source.row).includes(query) || source.date.includes(query)
    return textMatch && (transactionDirection === 'ALL' || source.direction === transactionDirection)
  }).sort((left, right) => right.date.localeCompare(left.date) || left.row - right.row)
  const visibleTransactionRows = transactionRows.slice(0, transactionLimit)
  const findingRules = [...new Set((audit?.findings ?? []).map(finding => finding.rule))].sort()
  const visibleFindings = (audit?.findings ?? []).filter(finding => {
    const status = audit?.statuses[finding.id] ?? 'POTENTIAL'
    const active = !['LEGITIMATE', 'DISMISSED', 'RESOLVED'].includes(status)
    return (findingStatusFilter === 'ALL' || (findingStatusFilter === 'ACTIVE' ? active : status === findingStatusFilter)) &&
      (findingRuleFilter === 'ALL' || finding.rule === findingRuleFilter)
  })
  const caseCounts = (audit?.findings ?? []).reduce<Record<string, number>>((counts, finding) => {
    const status = audit?.statuses[finding.id] ?? 'POTENTIAL'
    counts[status] = (counts[status] ?? 0) + 1
    return counts
  }, {})
  const caseRows = (audit?.findings ?? []).filter(finding => caseSummaryFilter === 'ALL' ||
    (audit?.statuses[finding.id] ?? 'POTENTIAL') === caseSummaryFilter)

  async function clearSavedCases() {
    try {
      await clearLocalCases()
      if (session) setSession({ ...session, audit: {
        ...session.audit, statuses: {},
        findings: session.audit.findings.map(finding => ({ ...finding, verifiedRecoveries: [] })),
      } })
    } catch {
      setError('Saved local case records could not be cleared in this browser.')
    }
  }

  function findingsForExport() {
    if (!audit || audit.findings.length === 0) return
    return audit.findings.map(finding => {
      const recoveries = finding.verifiedRecoveries ?? []
      const recoveryEvidence = recoveries.map(recovery => {
        const credit = audit.sources.find(source => source.caseKey === recovery.creditCaseKey)
        return credit
          ? `user-verified credit row=${credit.row};date=${credit.date};amount=${credit.amount};currency=${credit.currency}`
          : 'user-recorded credit evidence; source row is outside the current import'
      }).join(' | ')
      return {
        ...finding,
        verifiedRecoveredAmount: recoveries.length ? sumRecoveries(recoveries, finding.currency) : '',
        verifiedRecoveredCurrency: recoveries.length ? finding.currency : '',
        recoveryEvidence,
      }
    })
  }

  function downloadReport(filename: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function reportForExport() {
    if (!audit) return
    const findings = findingsForExport()
    if (!findings) return
    return buildFindingsReport(findings, audit.sources, audit.statuses, {
      statementCount: audit.importCount,
      rowsAnalyzed: audit.accepted,
      overlapRowsSuppressed: audit.suppressedImports,
      from: audit.from,
      through: audit.through,
    })
  }

  function exportFindingsCsv() {
    if (!audit) return
    const findings = findingsForExport()
    if (!findings) return
    downloadReport('finspect-findings.csv', '\uFEFF' + findingsCsv(findings, audit.sources, audit.statuses), 'text/csv;charset=utf-8')
  }

  function exportFindingsJson() {
    const report = reportForExport()
    if (report) downloadReport('finspect-findings.json', findingsJson(report), 'application/json;charset=utf-8')
  }

  function exportFindingsMarkdown() {
    const report = reportForExport()
    if (report) downloadReport('finspect-findings.md', findingsMarkdown(report), 'text/markdown;charset=utf-8')
  }

  function exportRuleProfile() {
    if (!audit) return
    const profile = createRuleProfile(audit.settings.growth, audit.settings.minimumInr)
    downloadReport('finspect-rule-profile.json', ruleProfileJson(profile), 'application/json;charset=utf-8')
  }

  async function importRuleProfile(file: File | null) {
    if (!file || !session || busy) return
    setRuleProfileMessage('')
    setError('')
    setBusy(true)
    try {
      const profile = parseRuleProfile(await file.text())
      const nextAudit = await api<Audit>('/audits/' + session.audit.id + '/settings', {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ growth: profile.rules.growth, minimumInr: profile.rules.minimumInr }),
      })
      setSession(await restoreCases({ token: session.token, audit: nextAudit }))
      setRuleProfileMessage('Rule profile applied to this audit.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The rule profile could not be imported.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    api<{ localImport: boolean }>('/capabilities').then(result => setLocal(result.localImport)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!account) {
      setAnalysisHistory([])
      setHistoryDetail(null)
      return
    }
    let active = true
    setHistoryLoading(true)
    setHistoryError('')
    api<HistorySummary[]>('/history', { headers: { Authorization: `Bearer ${account.token}` } })
      .then(items => { if (active) setAnalysisHistory(items) })
      .catch(cause => { if (active) setHistoryError(cause instanceof Error ? cause.message : 'Analysis history could not be loaded.') })
      .finally(() => { if (active) setHistoryLoading(false) })
    return () => { active = false }
  }, [account?.token, audit])

  useEffect(() => {
    const token = sessionStorage.getItem('finspect-account-token')
    if (!token) { setAccountReady(true); return }
    api<AccountProfile>('/auth/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then(profile => {
        const restored = { token, profile }
        setAccount(restored)
        if (localStorage.getItem(tutorialStorageKey(profile.email)) !== 'done') setTutorial('WELCOME')
      })
      .catch(() => sessionStorage.removeItem('finspect-account-token'))
      .finally(() => setAccountReady(true))
  }, [])

  useEffect(() => {
    const expireAccountSession = () => {
      sessionStorage.removeItem('finspect-account-token')
      setAccount(null)
      setSession(null)
      setAccountMode('LOGIN')
      setTutorial(null)
      setAnalysisHistory([])
      setHistoryDetail(null)
      setAccountMessage('Your sign-in session expired. Please sign in again.')
    }
    window.addEventListener('finspect:auth-expired', expireAccountSession)
    return () => window.removeEventListener('finspect:auth-expired', expireAccountSession)
  }, [])

  useEffect(() => {
    if (auditId) overview.current?.focus()
  }, [auditId])

  async function perform(action: () => Promise<Session>) {
    setBusy(true)
    setError('')
    try { setSession(await restoreCases(await action())) }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'The request failed.') }
    finally { setBusy(false) }
  }

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setAccountMessage('')
    try {
      if (accountMode === 'FORGOT') {
        const email = String(fields.get('email') ?? '')
        const result = await api<{ code: string }>('/auth/password-reset/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
        setResetEmail(email)
        setRecoveryCode(result.code)
        setAccountMode('RESET')
        setAccountMessage('Recovery code created. It expires in 10 minutes.')
        return
      }
      if (accountMode === 'RESET') {
        await api<void>('/auth/password-reset/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: fields.get('email'), code: fields.get('code'), newPassword: fields.get('password') }) })
        setAccountMode('LOGIN')
        setRecoveryCode('')
        setAccountMessage('Password updated. Sign in with your new password.')
        return
      }
      if (accountMode === 'REGISTER' && fields.get('password') !== fields.get('confirmPassword')) {
        setAccountMessage('Passwords do not match.')
        return
      }
      const path = accountMode === 'LOGIN' ? '/auth/login' : '/auth/register'
      const body = accountMode === 'LOGIN'
        ? { email: fields.get('email'), password: fields.get('password') }
        : { name: fields.get('name'), email: fields.get('email'), password: fields.get('password') }
      const result = await api<AccountSession>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      sessionStorage.setItem('finspect-account-token', result.token)
      changeHelpVisibility(false)
      setAccount(result)
      setSession(null)
      if (localStorage.getItem(tutorialStorageKey(result.profile.email)) !== 'done') setTutorial('WELCOME')
      setAccountMessage('')
    } catch (cause) {
      setAccountMessage(cause instanceof Error ? cause.message : 'Account request failed.')
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!account) return
    const fields = new FormData(event.currentTarget)
    try {
      const profile = await api<AccountProfile>('/auth/profile', {
        method: 'PUT', headers: { Authorization: `Bearer ${account.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: fields.get('name'), email: fields.get('email') }),
      })
      if (sessionStorage.getItem('finspect-account-token') !== account.token) return
      setAccount({ token: account.token, profile })
      setAccountMessage('Profile saved.')
    } catch (cause) {
      if (sessionStorage.getItem('finspect-account-token') === account.token) {
        setAccountMessage(cause instanceof Error ? cause.message : 'Profile could not be saved.')
      }
    }
  }

  async function logout() {
    if (account) {
      try { await api<void>('/auth/session', { method: 'DELETE', headers: { Authorization: `Bearer ${account.token}` } }) } catch { /* clear the local session even if the service restarted */ }
    }
    sessionStorage.removeItem('finspect-account-token')
    setAccount(null)
    setSession(null)
    setTutorial(null)
    setAccountMode('LOGIN')
    setRecoveryCode('')
    setResetEmail('')
    setShowPassword(false)
    setAnalysisHistory([])
    setHistoryDetail(null)
    setAccountMessage('Signed out.')
  }

  function update(path: string, method: string, body: unknown) {
    if (!session) return
    void perform(async () => {
      const next = {
        token: session.token,
        audit: await api<Audit>('/audits/' + session.audit.id + path, {
        method, headers: { Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        }),
      }
      const timestamp = new Date().toISOString()
      if (path === '/case') {
        const decision = body as { findingId: string; status: 'REVIEWED' | 'CONFIRMED' | 'LEGITIMATE' | 'UNRESOLVED' | 'DISMISSED' | 'RESOLVED' }
        const finding = session.audit.findings.find(item => item.id === decision.findingId)
        if (finding) await saveLocalCase({
          key: await findingCaseKey(finding.rule, finding.sources.map(id => sources.get(id)?.caseKey ?? id)),
          status: decision.status, updatedAt: timestamp,
        })
      }
      if (path === '/terms') {
        const terms = body as { transactionId: string; cancellation: string | null; refundDue: string | null; refundAmount: string | null }
        const source = sources.get(terms.transactionId)
        if (source) await saveLocalCase({
          key: 'source:' + source.caseKey, cancellation: terms.cancellation,
          refundDue: terms.refundDue, refundAmount: terms.refundAmount, updatedAt: timestamp,
        })
      }
      return next
    })
  }

  function changeHelpVisibility(hidden: boolean) {
    if (hidden) sessionStorage.setItem(helpHiddenKey, '1')
    else sessionStorage.removeItem(helpHiddenKey)
    setHelpHidden(hidden)
  }

  function completeTutorial() {
    if (account) localStorage.setItem(tutorialStorageKey(account.profile.email), 'done')
    setTutorial(null)
    setTutorialStep(0)
  }

  async function openHistory(item: HistorySummary) {
    if (!account) return
    const request = new AbortController()
    historyRequest.current = request
    setHistoryDetailLoading(true)
    setHistoryError('')
    try {
      const saved = await api<Audit>(`/history/${item.id}`, { signal: request.signal, headers: { Authorization: `Bearer ${account.token}` } })
      if (!request.signal.aborted && historyDialog.current?.open) setHistoryDetail({ summary: item, audit: saved })
    } catch (cause) {
      if (!request.signal.aborted) setHistoryError(cause instanceof Error ? cause.message : 'Saved analysis could not be opened.')
    } finally {
      if (historyRequest.current === request) {
        historyRequest.current = null
        setHistoryDetailLoading(false)
      }
    }
  }

  async function deleteHistory(item: HistorySummary) {
    if (!account || !window.confirm('Delete this saved analysis from your local history?')) return
    try {
      await api<void>(`/history/${item.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${account.token}` } })
      setAnalysisHistory(items => items.filter(existing => existing.id !== item.id))
      setHistoryDetail(current => current?.summary.id === item.id ? null : current)
      setHistoryError('')
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : 'Saved analysis could not be deleted.')
    }
  }

  function goHome(event: ReactMouseEvent<HTMLAnchorElement>) {
    event.preventDefault()
    setSession(null)
    setHistoryDetail(null)
    setAnalysisMode('SYNTHETIC')
    setError('')
    setHistoryError('')
    window.history.replaceState(null, '', '#home')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function recordVerifiedRecovery(findingId: string, creditId: string, amount: string) {
    if (!session) return
    setBusy(true)
    setError('')
    try {
      const finding = session.audit.findings.find(item => item.id === findingId)
      const credit = sources.get(creditId)
      if (!finding || !credit || credit.direction !== 'CREDIT' || credit.currency !== finding.currency) {
        throw new Error('Select a credited transaction in the finding currency.')
      }
      const validation = validateRecoveryAmount(amount, credit.amount, currencyFractionDigits(credit.currency))
      if (!validation.valid) throw new Error(validation.reason)
      const key = await findingCaseKey(finding.rule, finding.sources.map(id => sources.get(id)?.caseKey ?? id))
      const existing = (await listLocalCases()).find(item => item.key === key)
      const recoveries = (existing?.verifiedRecoveries ?? []).filter(item => item.creditCaseKey !== credit.caseKey)
      recoveries.push({
        amount: validation.normalized, currency: credit.currency,
        creditCaseKey: credit.caseKey, recordedAt: new Date().toISOString(),
      })
      await saveLocalCase({ ...(existing ?? {}), key, verifiedRecoveries: recoveries, updatedAt: new Date().toISOString() })
      setSession(await restoreCases(session))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The recovery record could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  async function copyWatchCommand() {
    const command = `.\\scripts\\watch-statement-folder.ps1 -Directory ${powershellQuote(watchDirectory)} -ApiUrl ${powershellQuote(watchApiUrl)} -PollSeconds ${watchPollSeconds}`
    try {
      await navigator.clipboard.writeText(command)
      setCopyMessage('Setup command copied. Run it in PowerShell to start watching this folder.')
    } catch {
      setCopyMessage('Copy is unavailable here. Select and copy the command shown below.')
    }
  }

  async function restoreCases(current: Session): Promise<Session> {
    try {
      const saved = await listLocalCases()
      const byKey = new Map(saved.map(item => [item.key, item]))
      const sourceWithTerms = current.audit.sources.find(source => source.direction === 'DEBIT' &&
        byKey.has('source:' + source.caseKey))
      const terms = sourceWithTerms && byKey.get('source:' + sourceWithTerms.caseKey)
      let restored = current
      if (sourceWithTerms && terms && (terms.cancellation || terms.refundDue || terms.refundAmount)) {
        const audit = await api<Audit>('/audits/' + current.audit.id + '/terms', {
          method: 'PUT', headers: { Authorization: 'Bearer ' + current.token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ transactionId: sourceWithTerms.id, cancellation: terms.cancellation ?? null,
            refundDue: terms.refundDue ?? null, refundAmount: terms.refundAmount ?? null }),
        })
        restored = { ...current, audit }
      }
      const statuses = { ...restored.audit.statuses }
      const findings = await Promise.all(restored.audit.findings.map(async finding => {
        const key = await findingCaseKey(finding.rule, finding.sources.map(id =>
          restored.audit.sources.find(source => source.id === id)?.caseKey ?? id))
        const savedCase = byKey.get(key)
        if (savedCase?.status) statuses[finding.id] = savedCase.status
        return { ...finding, verifiedRecoveries: savedCase?.verifiedRecoveries ?? [] }
      }))
      return { ...restored, audit: { ...restored.audit, statuses, findings } }
    } catch {
      // Keep the audit usable if this browser does not provide IndexedDB.
      return current
    }
  }

  function importStatementFile(file: File | null) {
    if (!(file instanceof File) || file.size === 0 || file.size > 1048576 ||
      !/\.(csv|pdf)$/i.test(file.name)) {
      setError('Select a CSV or text PDF file up to 1 MiB.')
      return
    }
    const pdf = file.name.toLowerCase().endsWith('.pdf')
    if (session) {
      void perform(async () => ({ token: session.token, audit: await api<Audit>(`/audits/${session.audit.id}/imports`, {
        method: 'PUT', headers: { Authorization: 'Bearer ' + session.token,
          'Content-Type': pdf ? 'application/pdf' : 'text/csv' }, body: file,
      }) }))
    } else {
      void perform(() => api<Session>('/audits/import', {
        method: 'POST', headers: { 'Content-Type': pdf ? 'application/pdf' : 'text/csv' }, body: file,
      }))
    }
  }

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const file = new FormData(event.currentTarget).get('statement')
    importStatementFile(file instanceof File ? file : null)
  }

  async function chooseMappingFile(file: File | null) {
    setMappingFile(null)
    setMappingLines([])
    if (!file || file.size === 0 || file.size > 1_048_576 || !file.name.toLowerCase().endsWith('.csv')) {
      setError('Select a UTF-8 CSV file up to 1 MiB for mapping.')
      return
    }
    try {
      const content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()).replace(/^\uFEFF/, '')
      const lines = content.split(/\r\n|\n|\r/).slice(0, 40)
      setMappingLines(lines)
      setMappingFile(file)
      setMappingHeaderLine(Math.max(1, lines.findIndex(line => line.split(',').length >= 3) + 1))
      setError('')
    } catch {
      setError('The mapping file must use valid UTF-8 text.')
    }
  }

  function uploadMapped(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!mappingFile) return
    const fields = new FormData(event.currentTarget)
    const column = (name: string) => Number(fields.get(name) ?? -1)
    const mapping = {
      headerLine: mappingHeaderLine, delimiter: mappingDelimiter, datePattern: String(fields.get('datePattern')),
      dateColumn: column('dateColumn'), descriptionColumn: column('descriptionColumn'),
      amountColumn: mappingMode === 'SIGNED' ? column('amountColumn') : -1,
      debitColumn: mappingMode === 'SPLIT' ? column('debitColumn') : -1,
      creditColumn: mappingMode === 'SPLIT' ? column('creditColumn') : -1,
      currencyColumn: column('currencyColumn'), accountColumn: column('accountColumn'),
      referenceColumn: column('referenceColumn'), defaultCurrency: String(fields.get('defaultCurrency') ?? '').trim().toUpperCase(),
      accountLabel: String(fields.get('accountLabel') ?? '').trim(),
    }
    if (mapping.dateColumn < 0 || mapping.descriptionColumn < 0 ||
      (mappingMode === 'SIGNED' ? mapping.amountColumn < 0 : mapping.debitColumn < 0 || mapping.creditColumn < 0)) {
      setError('Select the date, description and amount columns before importing.')
      return
    }
    void perform(async () => {
      const csv = new TextDecoder('utf-8', { fatal: true }).decode(await mappingFile.arrayBuffer())
      const body = JSON.stringify({ csv, mapping })
      if (session) return { token: session.token, audit: await api<Audit>(`/audits/${session.audit.id}/imports/mapped`, {
        method: 'PUT', headers: { Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json' }, body,
      }) }
      return api<Session>('/audits/import/mapped', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
    })
  }

  if (!accountReady) return <main className="auth-loading" aria-live="polite">Opening your private FinSpect workspace…</main>

  if (!account) return <div className="auth-shell">
    <header className="auth-topbar"><a className="brand brand-lockup" href="#home"><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span className="brand-copy"><strong>FinSpect</strong><small>Understand spending. Spot patterns.</small></span></a></header>
    <main className="auth-layout">
      <section className="auth-story" aria-labelledby="auth-welcome">
        <p className="section-label">Your money, clearly understood</p>
        <h1 id="auth-welcome">Know what<br /><em>keeps adding up.</em></h1>
        <p>Review recurring charges and unusual changes from your own statements, with every insight linked to its source rows.</p>
        <ul><li>Import CSV or supported text PDF statements</li><li>Keep statement analysis on your local FinSpect service</li><li>Review possible subscriptions and anomalies with clear explanations</li></ul>
        <div className="auth-assurance"><span aria-hidden="true">✳</span><p><strong>Built for private review</strong><br />Your statements are not sent to an external AI service.</p></div>
      </section>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-heading"><span className="auth-eyebrow">Welcome to FinSpect</span><h2 id="auth-title">{accountMode === 'REGISTER' ? 'Create your account' : accountMode === 'FORGOT' ? 'Recover your password' : accountMode === 'RESET' ? 'Choose a new password' : 'Sign in to continue'}</h2><p>{accountMode === 'REGISTER' ? 'Set up a private workspace to review your statements.' : accountMode === 'FORGOT' ? 'Create a short lived recovery code for your local account.' : accountMode === 'RESET' ? 'Enter your recovery code and set a new password.' : 'Your statement workspace is available after you sign in.'}</p></div>
        {(accountMode === 'LOGIN' || accountMode === 'REGISTER') && <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button type="button" role="tab" aria-selected={accountMode === 'LOGIN'} className={accountMode === 'LOGIN' ? 'selected' : ''} onClick={() => { setAccountMode('LOGIN'); setAccountMessage('') }}>Sign in</button>
          <button type="button" role="tab" aria-selected={accountMode === 'REGISTER'} className={accountMode === 'REGISTER' ? 'selected' : ''} onClick={() => { setAccountMode('REGISTER'); setAccountMessage('') }}>Create account</button>
        </div>}
        <form key={accountMode} onSubmit={submitAccount} className="auth-form">
          {accountMode === 'REGISTER' && <label>Full name<input name="name" autoComplete="name" maxLength={80} placeholder="Your name" required /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" defaultValue={accountMode === 'RESET' ? resetEmail : ''} required /></label>
          {accountMode === 'RESET' && <label>Recovery code<input name="code" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" placeholder="6 digit code" required /></label>}
          {(accountMode === 'LOGIN' || accountMode === 'REGISTER' || accountMode === 'RESET') && <label>Password<div className="auth-password"><input name="password" type={showPassword ? 'text' : 'password'} autoComplete={accountMode === 'LOGIN' ? 'current-password' : 'new-password'} minLength={accountMode === 'LOGIN' ? 1 : 12} maxLength={128} placeholder={accountMode === 'LOGIN' ? 'Enter your password' : 'At least 12 characters'} required /><button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button></div></label>}
          {accountMode === 'REGISTER' && <label>Confirm password<input name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={12} maxLength={128} placeholder="Enter it again" required /></label>}
          {accountMode === 'FORGOT' && <p className="recovery-info">FinSpect is running locally and does not send email. It will show a 10 minute recovery code on this screen.</p>}
          {accountMode === 'RESET' && <p className="recovery-code">Your local recovery code: <strong>{recoveryCode}</strong></p>}
          {import.meta.env.MODE === 'hosted'
            ? <p className="recovery-info">Sample demo. Use a fictional email and a disposable password. Accounts and saved reviews expire when the service restarts.</p>
            : accountMode === 'LOGIN' && <div className="auth-options"><span>Session expires after 12 hours</span><button type="button" className="text-button" onClick={() => { setAccountMode('FORGOT'); setAccountMessage('') }}>Forgot password?</button></div>}
          <button className="auth-submit" type="submit">{accountMode === 'LOGIN' ? 'Sign in' : accountMode === 'REGISTER' ? 'Create account' : accountMode === 'FORGOT' ? 'Create recovery code' : 'Reset password'}<span aria-hidden="true">→</span></button>
        </form>
        {accountMessage && <p className="account-message" role="status">{accountMessage}</p>}
        {(accountMode === 'FORGOT' || accountMode === 'RESET') && <button className="text-button auth-back" type="button" onClick={() => { setAccountMode('LOGIN'); setAccountMessage(''); setRecoveryCode('') }}>← Back to sign in</button>}
        <p className="auth-footnote">Your account is stored in the local FinSpect database. Statement review stays on your computer.</p>
      </section>
    </main>
    <footer className="auth-footer"><span>© {new Date().getFullYear()} FinSpect</span><span>{footerTagline}</span></footer>
  </div>

  return <div className="shell" id="home">
    <header className="topbar">
      <a className="brand brand-lockup" href="#home" onClick={goHome} aria-label="FinSpect home"><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span className="brand-copy"><strong>FinSpect</strong><small>Understand spending. Spot patterns.</small></span></a>
      <div className="top-controls">
        {audit ? <><span className="privacy-label">{analysisMode === 'LOCAL' ? 'Local' : 'Demo'}</span><AuditMenu /></> :
          <div className="mode-selector" role="group" aria-label="Choose analysis mode">
            <button type="button" aria-label="Synthetic demo" title="Synthetic demo" aria-pressed={analysisMode === 'SYNTHETIC'} onClick={() => setAnalysisMode('SYNTHETIC')}>
              <Icon name="demo" size={17} /><span>Demo</span>
            </button>
            <button type="button" aria-label="Analyze my statement locally" title="Analyze my statement locally" aria-pressed={analysisMode === 'LOCAL'} disabled={!local && !hostedDemo} onClick={() => setAnalysisMode('LOCAL')}>
              <Icon name="local" size={17} /><span>Local</span>
            </button>
          </div>}
        <WorkspaceMenu profile={account.profile} savedCount={historyLoading || historyError ? null : analysisHistory.length} message={accountMessage} helpHidden={helpHidden}
          onOpen={() => setAccountMessage('')} onSave={saveProfile} onLogout={logout}
          onHelp={() => changeHelpVisibility(!helpHidden)} onHistory={() => historyDialog.current?.showModal()} />
      </div>
    </header>
    {!helpHidden && !tutorial && <WorkspaceHelp onTour={() => { setTutorial('WELCOME'); setTutorialStep(0) }} onHide={() => changeHelpVisibility(true)} />}
    {tutorial && <div className="tutorial-backdrop">
      <section className="tutorial-dialog" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
        <button autoFocus className="tutorial-close" type="button" aria-label="Skip tutorial" title="Skip tutorial" onClick={completeTutorial}>×</button>
        {tutorial === 'WELCOME' ? <>
          <span className="tutorial-icon" aria-hidden="true">✦</span>
          <p className="section-label">A quick introduction</p>
          <h2 id="tutorial-title">Make your first FinSpect review with confidence.</h2>
          <p className="tutorial-copy">Take a short tour of statement import, recurring charges, and findings. You can skip it and explore the home page right away.</p>
          <div className="tutorial-preview-steps"><span><b>1</b> Choose demo or local</span><span><b>2</b> Add a statement</span><span><b>3</b> Review findings</span></div>
          <div className="tutorial-actions"><button className="quiet-button" type="button" onClick={completeTutorial}>Skip for now</button><button className="secondary" type="button" onClick={() => { setTutorial('TOUR'); setTutorialStep(0) }}>Start quick tour <span aria-hidden="true">→</span></button></div>
        </> : <>
          <p className="section-label">{tutorialSteps[tutorialStep].label}</p>
          <h2 id="tutorial-title">{tutorialSteps[tutorialStep].title}</h2>
          <p className="tutorial-copy">{tutorialSteps[tutorialStep].body}</p>
          <div className="tutorial-icon-grid" aria-label="FinSpect controls explained">
            {tutorialSteps[tutorialStep].icons.map(item => <article className="tutorial-icon-card" key={item.title}>
              <span className={item.title === 'Profile' ? 'tutorial-symbol profile-symbol' : 'tutorial-symbol'} aria-hidden="true">{item.title === 'Profile' ? initials(account.profile.name) : item.symbol}</span>
              <div><h3>{item.title}</h3><p>{item.detail}</p></div>
            </article>)}
          </div>
          <div className="tutorial-progress" aria-label={`Step ${tutorialStep + 1} of ${tutorialSteps.length}`}>
            {tutorialSteps.map((step, index) => <span key={step.label} className={index === tutorialStep ? 'current' : index < tutorialStep ? 'done' : ''} />)}
          </div>
          <div className="tutorial-actions"><button className="quiet-button" type="button" onClick={completeTutorial}>Skip tour</button><div className="tutorial-next-actions">{tutorialStep > 0 && <button className="quiet-button" type="button" onClick={() => setTutorialStep(step => step - 1)}>Back</button>}{tutorialStep < tutorialSteps.length - 1 ? <button className="secondary" type="button" onClick={() => setTutorialStep(step => step + 1)}>Next <span aria-hidden="true">→</span></button> : <button className="secondary" type="button" onClick={completeTutorial}>Finish tour <span aria-hidden="true">✓</span></button>}</div></div>
        </>}
      </section>
    </div>}
    <main>
    {!audit && <section className="welcome" aria-labelledby="welcome-title">
      <div className="hero-copy">
        <p className="section-label">Statement intelligence</p>
        <h1 id="welcome-title">See what<br /> <em>keeps adding up.</em></h1>
        <p className="intro">Find recurring charges and understand what changed, with the statement rows behind each finding.</p>
        <div className="hero-actions">
          {analysisMode === 'SYNTHETIC'
            ? <button className="primary" disabled={busy} onClick={() => void perform(() => api<Session>('/audits/sample', { method: 'POST' }))}>Load sample statement <span aria-hidden="true">↗</span></button>
            : <a className="primary local-start" href="#upload">Choose statement file <span aria-hidden="true">↗</span></a>}{hostedDemo && analysisMode === 'SYNTHETIC' && <a className="primary local-start" href="#upload" onClick={() => setAnalysisMode('LOCAL')}>Analyze my file</a>}
        </div>
      </div>
      {analysisMode === 'SYNTHETIC' ? <SamplePreview /> : <aside className="local-preview" aria-label="Local statement analysis">
        <span className="feature-kicker">Private local analysis</span>
        <h2>Your bank statement</h2>
        <p>Upload a CSV or supported text PDF. {hostedDemo ? 'Your browser reads the file on this device.' : 'Files are processed by the local FinSpect service.'}</p>
        {!hostedDemo && <p className="muted">For automatic CSV loading, open the refresh icon after starting an audit.</p>}
      </aside>}
    </section>}
    {!audit && hostedDemo && analysisMode === 'LOCAL' && <DevicePanel owner={account.profile.email} key={account.profile.email} />}
    {!audit && !hostedDemo && !local && <p className="local-mode-help">To enable statement files, run the API in explicit loopback import mode: <code>java -jar backend/api/target/api-0.1.0-SNAPSHOT.jar --finspect.local-import=true</code>, then open or refresh this page.</p>}
    {!hostedDemo && local && analysisMode === 'LOCAL' && <section className="upload-panel" id="upload" aria-labelledby="upload-title">
      <div><h2 id="upload-title">{session ? 'Add a statement to this audit' : 'Audit a statement'}</h2><p>Local only · up to 10 statements, each CSV or text PDF up to 1 MiB. PDFs: 10 pages max; no OCR. The columnar bank-table profile assumes INR; verify before relying on findings.</p></div>
      <form onSubmit={upload} className="upload-form">
        <label>Statement file <input type="file" accept=".csv,text/csv,.pdf,application/pdf" name="statement" required /></label>
        <button className="secondary" disabled={busy || (audit?.importCount ?? 0) >= 10}>{session ? 'Add to audit' : 'Audit statement'}</button>
      </form>
      <details className="format-guide"><summary>Advanced CSV options (optional)</summary>
        <p>Try the main statement upload first. FinSpect automatically detects common bank CSV headers, comma/semicolon/tab separators, date formats, debit and credit columns, and quoted descriptions that wrap across lines. Use this section only if automatic detection cannot read your file; you can then review or override the column choices.</p>
        <label>CSV file <input type="file" accept=".csv,text/csv" onChange={event => void chooseMappingFile(event.target.files?.[0] ?? null)} /></label>
        {mappingFile && <>
          <button type="button" className="secondary" disabled={busy || (audit?.importCount ?? 0) >= 10}
            onClick={() => importStatementFile(mappingFile)}>Auto-detect and import this CSV</button>
          <label>Header line <select value={mappingHeaderLine} onChange={event => setMappingHeaderLine(Number(event.target.value))}>
            {mappingLines.map((line, index) => <option key={index} value={index + 1}>Line {index + 1}: {line.slice(0, 90)}</option>)}
          </select></label>
          <label>Delimiter <select value={mappingDelimiter} onChange={event => setMappingDelimiter(event.target.value)}>
            <option value=",">Comma</option><option value=";">Semicolon</option><option value={'\t'}>Tab</option>
          </select></label>
          <form className="upload-form" key={`${mappingHeaderLine}:${mappingDelimiter}:${mappingMode}`} onSubmit={uploadMapped}>
            <label>Date format <select name="datePattern"><option value="uuuu-MM-dd">YYYY-MM-DD</option><option value="dd/MM/uuuu">DD/MM/YYYY</option><option value="dd-MM-uuuu">DD-MM-YYYY</option><option value="MM/dd/uuuu">MM/DD/YYYY</option><option value="dd MMM uuuu">DD Mon YYYY</option><option value="dd-MMM-yy">DD-MMM-YY</option><option value="dd-MMM-uuuu">DD-MMM-YYYY</option><option value="d/M/uuuu">D/M/YYYY</option></select></label>
            <label>Amount layout <select value={mappingMode} onChange={event => setMappingMode(event.target.value)}><option value="SIGNED">One signed amount column (negative debit)</option><option value="SPLIT">Separate debit and credit columns</option></select></label>
            {([['dateColumn', 'Date'], ['descriptionColumn', 'Description'],
              ...(mappingMode === 'SIGNED' ? [['amountColumn', 'Signed amount']] : [['debitColumn', 'Debit'], ['creditColumn', 'Credit']]),
              ['currencyColumn', 'Currency (optional)'], ['accountColumn', 'Account (optional)'],
              ['referenceColumn', 'Reference (optional)']] as string[][]).map(([name, title]) =>
              <label key={name}>{title} <select name={name} defaultValue="-1">
                <option value="-1">{name === 'currencyColumn' || name === 'accountColumn' || name === 'referenceColumn' ? 'Use default / none' : 'Select column'}</option>
                {mappedColumns.map((columnName, index) => <option key={index} value={index}>{index + 1}: {columnName || '(blank header)'}</option>)}
              </select></label>)}
            <label>Default currency (if no column) <input name="defaultCurrency" defaultValue="INR" maxLength={3} required /></label>
            <label>Account label (if no column) <input name="accountLabel" defaultValue="local-account" maxLength={80} required /></label>
            <button className="secondary" disabled={busy || (audit?.importCount ?? 0) >= 10}>Import with mapping</button>
          </form>
        </>}
      </details>
      <details className="format-guide"><summary>Supported formats and limits</summary>
        <p>CSV: five built-in layouts plus automatic mapping for common date, description, signed amount, debit/credit and reference headers; quoted descriptions may span lines. PDF: two pipe-delimited prototypes plus text-based Indian bank table layouts with split or combined headers and common date formats. The columnar PDF profile assumes INR and has not been issuer-verified; check parsed rows and balance warnings. Scanned/image PDFs, OCR, encrypted PDFs, and unknown layouts are unsupported. Wrapped descriptions are combined within a transaction row.</p>
        <p className="muted">Files are sent only to this loopback service for the active audit. Raw files are not retained by the app. Parsed rows stay in memory for the active review; saved case notes live in this browser.</p>
      </details>
    </section>}
    {busy && <p className="notice" role="status">Working…</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {audit && <section className="dashboard" aria-label="Audit results" aria-busy={busy} key={audit.id}>
      <header className="section-heading" id="overview">
        <div><p className="section-label">Audit results</p><h2 ref={overview} tabIndex={-1}>Statement overview</h2></div>
        <div>{audit.from && audit.through && <p className="coverage">{date(audit.from)} – {date(audit.through)}</p>}
          <button className="quiet-button" type="button" disabled={busy} onClick={() => void wipeSession()}>Wipe active session</button></div>
      </header>
      <dl className="stats">
        <div><dt>Rows analyzed</dt><dd>{audit.accepted}</dd></div>
        <div><dt>Statements</dt><dd>{audit.importCount}</dd></div>
        <div><dt>Overlap rows suppressed</dt><dd>{audit.suppressedImports}</dd></div>
        <div><dt>Recurring series</dt><dd>{recurring.length}</dd></div>
        <div><dt>Findings</dt><dd>{audit.findings.length}</dd></div>
        <div><dt>Cases assessed</dt><dd>{reviewed}</dd></div>
      </dl>
      {audit.warnings.length > 0 && <details className="panel warnings"><summary>Import warnings ({audit.warnings.length})</summary>
        <ul>{audit.warnings.map((warning, index) => <li key={index}>Statement {warning.importNumber}, row {warning.row} · {labels[warning.code] ?? warning.code}</li>)}</ul>
      </details>}
      <section className="recurring">
        <div className="section-title-row"><div><p className="section-label">Patterns</p><h2>Recurring spend</h2></div><a href="#activity">Browse transactions ↓</a></div>
        <ActivityChart sources={audit.sources} />
        {recurring.length === 0 && <p>More matching charges are needed to identify a recurring schedule.</p>}
        {!!recurring.length && <ul className="series-list">{recurring.map(item =>
          <li key={item.sources[0]}><strong>{item.merchant}</strong><span>{item.cadence.toLowerCase()}</span><span className="confidence">{item.confidence.toLowerCase()} confidence</span></li>)}</ul>}
        <p className="muted">A recurring pattern is a signal to review, not proof of a subscription or contract.</p>
      </section>
      <section className="mandate-panel panel" id="mandates" aria-labelledby="mandate-title">
        <div className="section-title-row"><div><p className="section-label">UPI mandate watch</p><h2 id="mandate-title">Review recurring payments</h2></div><span className="count-chip">Manual tracking</span></div>
        <p className="muted">Check mandate status in your bank or UPI app. FinSpect cannot see or change mandates.</p>
        {recurring.length ? <ul className="mandate-list">{recurring.map(item => {
          const key = item.sources[0]
          return <li key={key}><div><strong>{item.merchant}</strong><span>{item.cadence.toLowerCase()} · {item.confidence.toLowerCase()} confidence</span></div>
            <label className="mandate-select"><span className="sr-only">UPI mandate status for {item.merchant}</span><select value={mandateStatuses[key] ?? 'CHECK'} onChange={event => setMandateStatuses(current => ({ ...current, [key]: event.target.value }))}>
              <option value="CHECK">Needs checking</option><option value="CONFIRMED">Confirmed in my app</option><option value="NOT_MANDATE">Not a mandate</option>
            </select></label></li>
        })}</ul> : <p className="empty">Recurring patterns will appear here after enough matching payments are found.</p>}
      </section>
      <section className="activity-section panel" id="activity" aria-labelledby="activity-title">
        <div className="section-title-row"><div><p className="section-label">Statement activity</p><h2 id="activity-title">Transaction register</h2></div><span className="count-chip">{transactionRows.length} matching rows</span></div>
        <p className="muted">Search uses the normalized merchant, date, and source row. Account identifiers and raw files are not shown here.</p>
        <div className="table-filters">
          <label>Search activity <input type="search" value={transactionQuery} placeholder="Merchant, date, or row number" onChange={event => { setTransactionQuery(event.target.value); setTransactionLimit(25) }} /></label>
          <label>Direction <select value={transactionDirection} onChange={event => { setTransactionDirection(event.target.value); setTransactionLimit(25) }}><option value="ALL">Debits and credits</option><option value="DEBIT">Debits</option><option value="CREDIT">Credits and refunds</option></select></label>
        </div>
        {transactionRows.length === 0 ? <p className="empty">No transactions match these filters.</p> : <>
          <div className="table-wrap"><table className="activity-table"><thead><tr><th scope="col">Source row</th><th scope="col">Date</th><th scope="col">Merchant</th><th scope="col">Type</th><th scope="col">Amount</th></tr></thead>
            <tbody>{visibleTransactionRows.map(source => <tr key={source.id}><td>Statement {source.importNumber}, row {source.row}</td><td><time dateTime={source.date}>{date(source.date)}</time></td><td>{source.merchant}</td><td><span className={`direction-chip ${source.direction.toLowerCase()}`}>{source.direction === 'CREDIT' ? 'Credit' : 'Debit'}</span></td><td className="amount-cell">{money(source.amount, source.currency)} <span>{source.currency}</span></td></tr>)}</tbody>
          </table></div>
          {transactionRows.length > transactionLimit && <button className="quiet-button" type="button" onClick={() => setTransactionLimit(limit => Math.min(limit + 25, transactionRows.length))}>Show next {Math.min(25, transactionRows.length - transactionLimit)} rows</button>}
        </>}
      </section>
      <section className="findings" id="findings">
        <div className="section-title-row"><div><p className="section-label">Rule-based review</p><h2>Potential anomalies</h2></div><span className="count-chip">{visibleFindings.length} shown · {audit.findings.length} total</span></div>
        <p className="muted">Potential amounts are estimates. Verified recovery requires separate evidence.</p>
        <div className="finding-toolbar"><label>Case status <select value={findingStatusFilter} onChange={event => setFindingStatusFilter(event.target.value)}><option value="ACTIVE">Active cases</option><option value="ALL">All cases</option><option value="POTENTIAL">Potential</option><option value="REVIEWED">Reviewed</option><option value="CONFIRMED">User confirmed</option><option value="LEGITIMATE">Legitimate</option><option value="UNRESOLVED">Unresolved</option><option value="DISMISSED">Dismissed</option><option value="RESOLVED">Resolved</option></select></label>
          <label>Rule <select value={findingRuleFilter} onChange={event => setFindingRuleFilter(event.target.value)}><option value="ALL">All rules</option>{findingRules.map(rule => <option key={rule} value={rule}>{labels[rule] ?? rule}</option>)}</select></label>
          <button className="secondary" type="button" disabled={audit.findings.length === 0} onClick={exportFindingsCsv}>Export CSV</button>
          <button className="secondary" type="button" disabled={audit.findings.length === 0} onClick={exportFindingsJson}>Export JSON</button>
          <button className="secondary" type="button" disabled={audit.findings.length === 0} onClick={exportFindingsMarkdown}>Export Markdown</button>
        </div>
        {audit.findings.length === 0 && <p className="empty">No findings for the current rules and statement coverage.</p>}
        {audit.findings.length > 0 && visibleFindings.length === 0 && <p className="empty">No findings match these filters.</p>}
        {!!visibleFindings.length && <div className="finding-grid">{visibleFindings.map(finding => <article className="finding-card" id={`finding-${finding.id}`} key={finding.id}>
        <div className="finding-top"><span className="finding-icon" aria-hidden="true">{finding.rule === 'LR-002' ? '↗' : '◈'}</span><span className="merchant">{finding.merchant}</span><span className={`status-chip ${((audit.statuses[finding.id] ?? 'POTENTIAL').toLowerCase())}`}>{statusLabels[audit.statuses[finding.id] ?? 'POTENTIAL']}</span></div>
        <h3>{labels[finding.rule] ?? finding.rule}</h3>
        <p className="finding-amount"><strong>{money(finding.amount, finding.currency)}</strong> potential</p>
        {!!finding.verifiedRecoveries?.length && <div className="panel">
          <p><strong>Verified recovered: {finding.currency} {sumRecoveries(finding.verifiedRecoveries, finding.currency)}</strong></p>
          <ul className="source-list">{finding.verifiedRecoveries.map(recovery => {
            const credit = audit.sources.find(source => source.caseKey === recovery.creditCaseKey)
            return <li key={recovery.creditCaseKey}><span>{credit ? `Credit row ${credit.row} · ${date(credit.date)}` : 'Credit from a previous import'}</span><strong>{recovery.currency} {recovery.amount}</strong></li>
          })}</ul>
          <p className="muted">Recorded by you as verified; FinSpect does not independently establish that the credit belongs to this finding.</p>
        </div>}
        <p className="muted">{finding.explanation}</p>
        <details className="evidence"><summary>View evidence</summary>
          <p className="muted">{finding.rule} v{finding.version} · {finding.limitation}</p>
          <ul className="source-list">{finding.sources.map(id => {
            const source = sources.get(id)
            return source && <li key={id}><span>Statement {source.importNumber}, row {source.row} · {date(source.date)}</span><strong>{source.direction.toLowerCase()} {money(source.amount, source.currency)}</strong></li>
          })}</ul>
        </details>
        <label className="case-status">Case status <select disabled={busy} value={audit.statuses[finding.id] ?? 'POTENTIAL'}
          onChange={event => update('/case', 'PATCH', { findingId: finding.id, status: event.target.value })}>
          <option value="POTENTIAL" disabled>Potential issue</option>
          <option value="REVIEWED">Reviewed</option><option value="CONFIRMED">User confirmed</option>
          <option value="LEGITIMATE">Legitimate</option><option value="UNRESOLVED">Unresolved</option>
          <option value="DISMISSED">Dismissed</option><option value="RESOLVED">User resolved</option>
        </select></label>
        <details className="evidence">
          <summary>Record verified recovery</summary>
          <p className="muted">Choose a credit you have confirmed belongs to this finding. The amount is stored separately from the potential impact.</p>
          {audit.sources.some(source => source.direction === 'CREDIT' && source.currency === finding.currency) ? <form onSubmit={event => {
            event.preventDefault()
            const fields = new FormData(event.currentTarget)
            void recordVerifiedRecovery(finding.id, String(fields.get('creditTransaction')), String(fields.get('recoveredAmount')))
          }}>
            <label>Credited transaction <select name="creditTransaction" required>
              {audit.sources.filter(source => source.direction === 'CREDIT' && source.currency === finding.currency).map(source =>
                <option key={source.id} value={source.id}>Row {source.row} · {date(source.date)} · {finding.currency} {source.amount}</option>)}
            </select></label>
            <label>Verified recovered amount ({finding.currency}) <input name="recoveredAmount" inputMode="decimal" pattern={currencyFractionDigits(finding.currency) === 0 ? '[0-9]+' : `[0-9]+([.][0-9]{1,${currencyFractionDigits(finding.currency)}})?`} required /></label>
            <button className="secondary" disabled={busy}>Save verified recovery</button>
          </form> : <p>No same-currency credit transactions are available in this import.</p>}
        </details>
      </article>)}</div>}
      </section>
      <section className="case-desk panel" id="cases" aria-labelledby="case-desk-title">
        <div className="section-title-row"><div><p className="section-label">Investigation workflow</p><h2 id="case-desk-title">Case desk</h2></div><span className="count-chip">{audit.findings.length} tracked cases</span></div>
        <p className="muted">A finding stays potential until you review it. FinSpect does not determine fraud, cancellation, or refund causality.</p>
        <div className="case-summary" aria-label="Case counts by status">
          {Object.entries(statusLabels).map(([status, title]) => <button type="button" key={status} className={`case-count ${caseSummaryFilter === status ? 'selected' : ''}`} onClick={() => setCaseSummaryFilter(caseSummaryFilter === status ? 'ALL' : status)}><span>{title}</span><strong>{caseCounts[status] ?? 0}</strong></button>)}
          <button type="button" className={`case-count ${caseSummaryFilter === 'ALL' ? 'selected' : ''}`} onClick={() => setCaseSummaryFilter('ALL')}><span>All</span><strong>{audit.findings.length}</strong></button>
        </div>
        <div className="table-wrap"><table className="case-table"><thead><tr><th scope="col">Merchant</th><th scope="col">Finding</th><th scope="col">Status</th><th scope="col">Potential amount</th><th scope="col">Review</th></tr></thead>
          <tbody>{caseRows.map(finding => <tr key={finding.id}><td>{finding.merchant}</td><td>{labels[finding.rule] ?? finding.rule}</td><td><span className={`status-chip ${(audit.statuses[finding.id] ?? 'POTENTIAL').toLowerCase()}`}>{statusLabels[audit.statuses[finding.id] ?? 'POTENTIAL']}</span></td><td>{money(finding.amount, finding.currency)} potential</td><td><a href={`#finding-${finding.id}`}>Open finding</a></td></tr>)}</tbody>
        </table></div>
        {caseRows.length === 0 && <p className="empty">No cases have this status.</p>}
      </section>
      <section className="workspace-grid" id="settings" aria-labelledby="settings-title">
      <div className="workspace-heading"><p className="section-label">Controls</p><h2 id="settings-title">Settings and privacy</h2></div>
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
        <div className="profile-actions">
          <button className="secondary" type="button" disabled={busy} onClick={exportRuleProfile}>Export rule profile</button>
          <label>Import rule profile (JSON) <input type="file" accept="application/json,.json" disabled={busy} onChange={event => {
            const file = event.currentTarget.files?.[0] ?? null
            event.currentTarget.value = ''
            void importRuleProfile(file)
          }} /></label>
        </div>
        {ruleProfileMessage && <p role="status" className="muted">{ruleProfileMessage}</p>}
      </details>
      <details className="panel"><summary>Local case privacy</summary>
        <p>Case decisions, cancellation/refund terms, and user-recorded verified recoveries are saved in this browser. Statement files and merchant descriptions are not saved in this case history.</p>
        <button className="secondary" type="button" onClick={() => void clearSavedCases()}>Clear saved local case records</button>
      </details>
      </section>
    </section>}
    <section className="automation-section" id="automation" aria-labelledby="automation-title">
      <div className="workspace-heading"><p className="section-label">Lifecycle coverage</p><h2 id="automation-title">Automation and quality targets</h2></div>
      <div className="automation-grid">
        <article className="panel"><span className="feature-kicker">Engineering automation</span><h3>Nightly synthetic regression</h3><p>GitHub Actions is configured for pull requests, pushes, manual runs, and a nightly schedule. The synthetic evaluation gate targets at least 90% precision and 85% recall per rule.</p><p className="muted">These are targets on designed fixtures, not real-world accuracy. The latest remote run is not shown here.</p><p className="muted">Workflow file: <code>.github/workflows/verify.yml</code></p></article>
        <article className="panel"><span className="feature-kicker">Local data loading</span><h3>Auto-load new CSV files</h3><p>Configure a local folder watcher. New or changed CSV files are analyzed by the loopback API; no bank login or cloud sync is used.</p>
          {local ? <><div className="watcher-fields"><label>Statement folder <input value={watchDirectory} onChange={event => setWatchDirectory(event.target.value)} /></label><label>Check every (seconds) <input type="number" min="2" max="300" value={watchPollSeconds} onChange={event => setWatchPollSeconds(Math.max(2, Math.min(300, Number(event.target.value) || 2)))} /></label><label>Local API URL <input value={watchApiUrl} onChange={event => setWatchApiUrl(event.target.value)} /></label></div><code className="command-block">.\\scripts\\watch-statement-folder.ps1 -Directory {powershellQuote(watchDirectory)} -ApiUrl {powershellQuote(watchApiUrl)} -PollSeconds {watchPollSeconds}</code><button className="quiet-button" type="button" disabled={!watchDirectory.trim() || !watchApiUrl.trim()} onClick={() => void copyWatchCommand()}>Copy setup command</button>{copyMessage && <p role="status" className="muted">{copyMessage}</p>}</> : <p className="muted">Enable local import on a loopback API to use automatic CSV loading.</p>}
          <p className="muted">CSV only. Run the copied command in PowerShell to start; press Ctrl+C to stop. The watcher only checks this local folder.</p>
        </article>
        <article className="panel target-panel"><span className="feature-kicker">Proposed acceptance targets</span><h3>Measure before claiming</h3><ul><li>CSV valid-row extraction <strong>≥99%</strong></li><li>Accepted amounts parsed exactly <strong>100%</strong></li><li>Held-out anomaly precision <strong>≥90%</strong></li><li>Held-out anomaly recall <strong>≥85%</strong></li><li>5,000 CSV rows <strong>≤5 seconds</strong></li><li>Raw PII in logs <strong>0</strong></li></ul><p className="muted">Targets are not results. See the test report for measurements collected so far and gaps.</p></article>
      </div>
    </section>
    </main>
    <dialog className="analysis-history" id="analysis-history" aria-labelledby="analysis-history-title" ref={historyDialog}
      onClose={() => { historyRequest.current?.abort(); setHistoryDetail(null) }}
      onClick={event => { if (event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left) event.currentTarget.close() }}>
      <header className="history-header">
        <div className="history-title"><Icon name="history" size={24} /><h2 id="analysis-history-title">Analysis history</h2></div>
        <button type="button" className="corner-close" aria-label="Close history" onClick={() => historyDialog.current?.close()}><Icon name="close" /></button>
      </header>
      <div className="history-content" key={historyDetail?.summary.id ?? 'list'}>
      {!historyDetail && !historyLoading && !historyError && <p className="history-intro">{analysisHistory.length} saved {analysisHistory.length === 1 ? 'review' : 'reviews'} · Stored locally</p>}
      {historyError && <p className="error" role="alert">{historyError}</p>}
      {historyLoading && <p className="muted" role="status">Loading your saved analyses…</p>}
      {historyDetail ? <div className="history-detail">
        <div className="history-detail-heading"><div><p className="section-label">Saved analysis</p><h3>{historyDetail.summary.from ? `${date(historyDetail.summary.from)} – ${date(historyDetail.summary.through ?? historyDetail.summary.from)}` : 'Statement review'}</h3><p className="muted">Saved {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(historyDetail.summary.updatedAt))}</p></div><div className="history-detail-actions"><button className="quiet-button" type="button" onClick={() => setHistoryDetail(null)}>← All analyses</button><button className="quiet-button history-delete" type="button" onClick={() => void deleteHistory(historyDetail.summary)}>Delete saved analysis</button></div></div>
        <dl className="history-stats"><div><dt>Transactions</dt><dd>{historyDetail.audit.accepted}</dd></div><div><dt>Imports</dt><dd>{historyDetail.audit.importCount}</dd></div><div><dt>Findings</dt><dd>{historyDetail.audit.findings.length}</dd></div><div><dt>Recurring patterns</dt><dd>{historyDetail.audit.series.length}</dd></div></dl>
        <div className="history-detail-grid">
          <section className="history-subsection"><h3>Findings</h3>{historyDetail.audit.findings.length ? historyDetail.audit.findings.map(finding => <article className="history-finding" key={finding.id}><div><strong>{finding.merchant}</strong><span className="status-chip">{statusLabels[historyDetail.audit.statuses[finding.id] ?? 'POTENTIAL'] ?? 'Potential'}</span></div><p>{labels[finding.rule] ?? finding.rule} · {money(finding.amount, finding.currency)}</p><p className="muted">{finding.explanation}</p><small>{finding.sources.length} linked transaction {finding.sources.length === 1 ? 'row' : 'rows'}</small></article>) : <p className="empty">No findings were recorded for this analysis.</p>}</section>
          <section className="history-subsection"><h3>Transaction rows</h3><div className="table-wrap"><table className="activity-table"><thead><tr><th>Date</th><th>Merchant</th><th>Direction</th><th>Amount</th></tr></thead><tbody>{historyDetail.audit.sources.slice(0, 30).map(source => <tr key={source.id}><td>{date(source.date)}</td><td>{source.merchant}</td><td>{source.direction === 'DEBIT' ? 'Debit' : 'Credit'}</td><td className="amount-cell">{money(source.amount, source.currency)}</td></tr>)}</tbody></table></div>{historyDetail.audit.sources.length > 30 && <p className="muted">Showing 30 of {historyDetail.audit.sources.length} transaction rows.</p>}</section>
        </div>
      </div> : <>
        {!historyLoading && !historyError && analysisHistory.length === 0 ? <div className="history-empty">
          <Icon name="history" size={30} /><strong>No saved analyses yet</strong>
          <p>Load the sample or analyze a statement to see your first review here.</p>
        </div> : <div className="history-list">{analysisHistory.map(item => <article className="history-item" key={item.id}>
          <div className="history-item-copy">
            <strong>{item.from ? `${date(item.from)} – ${date(item.through ?? item.from)}` : 'Statement review'}</strong>
            <span>Saved {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.updatedAt))}</span>
            <span>{item.accepted} {item.accepted === 1 ? 'transaction' : 'transactions'} · {item.importCount} {item.importCount === 1 ? 'import' : 'imports'} · {item.findingCount} {item.findingCount === 1 ? 'finding' : 'findings'}</span>
          </div>
          <div className="history-item-actions">
            <button className="secondary" type="button" disabled={historyDetailLoading} onClick={() => void openHistory(item)}>View analysis <Icon name="right" size={14} /></button>
            <button className="quiet-button history-delete" type="button" disabled={historyDetailLoading} onClick={() => void deleteHistory(item)}>Delete</button>
          </div>
        </article>)}</div>}
        {historyDetailLoading && <p className="muted" role="status">Opening analysis…</p>}
      </>}
      </div>
    </dialog>
    <footer className="app-footer"><span>© {new Date().getFullYear()} FinSpect</span><span>{local || hostedDemo ? footerTagline : 'Sample data only'}</span></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
