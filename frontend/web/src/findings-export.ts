export type ExportSource = {
  id: string
  importNumber?: number
  row: number
  date: string
  currency: string
  amount: string
  direction: string
}

export type ExportFinding = {
  id: string
  rule: string
  version: number
  merchant: string
  currency: string
  amount: string
  impact: string
  explanation: string
  limitation: string
  sources: string[]
  verifiedRecoveredAmount?: string
  verifiedRecoveredCurrency?: string
  recoveryEvidence?: string
}

export type FindingsReport = {
  schemaVersion: 1
  coverage: {
    statementCount: number
    rowsAnalyzed: number
    overlapRowsSuppressed: number
    from: string | null
    through: string | null
  }
  findings: {
    caseStatus: string
    ruleId: string
    ruleVersion: number
    merchant: string
    currency: string
    potentialAmount: string
    impactType: string
    explanation: string
    limitations: string
    verifiedRecoveredAmount: string | null
    verifiedRecoveredCurrency: string | null
    recoveryEvidence: string
    sourceTransactions: {
      transactionId: string
      statement: number | null
      row: number | null
      date: string | null
      direction: string | null
      amount: string | null
      currency: string | null
    }[]
  }[]
}

export function buildFindingsReport(
  findings: ExportFinding[],
  sources: ExportSource[],
  statuses: Record<string, string>,
  coverage: FindingsReport['coverage'],
): FindingsReport {
  const sourceById = new Map(sources.map(source => [source.id, source]))
  return {
    schemaVersion: 1,
    coverage,
    findings: findings.map(finding => ({
      caseStatus: statuses[finding.id] ?? 'POTENTIAL',
      ruleId: finding.rule,
      ruleVersion: finding.version,
      merchant: finding.merchant,
      currency: finding.currency,
      potentialAmount: finding.amount,
      impactType: finding.impact,
      explanation: finding.explanation,
      limitations: finding.limitation,
      verifiedRecoveredAmount: finding.verifiedRecoveredAmount || null,
      verifiedRecoveredCurrency: finding.verifiedRecoveredCurrency || null,
      recoveryEvidence: finding.recoveryEvidence ?? '',
      sourceTransactions: finding.sources.map(id => {
        const source = sourceById.get(id)
        return {
          transactionId: id,
          statement: source?.importNumber ?? null,
          row: source?.row ?? null,
          date: source?.date ?? null,
          direction: source?.direction ?? null,
          amount: source?.amount ?? null,
          currency: source?.currency ?? null,
        }
      }),
    })),
  }
}

export function findingsJson(report: FindingsReport): string {
  return JSON.stringify(report, null, 2) + '\n'
}

function markdownText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('\\', '\\\\').replaceAll('`', '\\`').replaceAll('|', '\\|')
    .replaceAll('\r', ' ').replaceAll('\n', ' ')
}

export function findingsMarkdown(report: FindingsReport): string {
  const coverage = report.coverage
  const lines = [
    '# FinSpect findings report',
    '',
    '- **Coverage:** ' + (coverage.from ?? 'unknown') + ' to ' + (coverage.through ?? 'unknown'),
    '- **Statements:** ' + coverage.statementCount,
    '- **Rows analyzed:** ' + coverage.rowsAnalyzed,
    '- **Overlap rows suppressed:** ' + coverage.overlapRowsSuppressed,
    '- **Findings:** ' + report.findings.length,
    '',
    '> Potential amounts are estimates. User-recorded recovered amounts are listed separately and are not independently verified by FinSpect.',
  ]
  for (const [index, finding] of report.findings.entries()) {
    lines.push(
      '',
      '## ' + (index + 1) + '. ' + markdownText(finding.merchant) + ' — ' + markdownText(finding.ruleId),
      '',
      '- **Case status:** ' + markdownText(finding.caseStatus),
      '- **Potential amount:** ' + markdownText(finding.currency) + ' ' + markdownText(finding.potentialAmount) + ' (' + markdownText(finding.impactType) + ')',
      '- **User-recorded recovered amount:** ' + (finding.verifiedRecoveredAmount === null ? 'None recorded' : markdownText(finding.verifiedRecoveredCurrency ?? finding.currency) + ' ' + markdownText(finding.verifiedRecoveredAmount)),
      '- **Recovery evidence:** ' + (finding.recoveryEvidence ? markdownText(finding.recoveryEvidence) : 'None recorded'),
      '- **Explanation:** ' + markdownText(finding.explanation),
      '- **Limitations:** ' + markdownText(finding.limitations),
      '- **Rule version:** ' + markdownText(finding.ruleId) + ' v' + finding.ruleVersion,
      '',
      '### Source transactions',
      '',
      ...(finding.sourceTransactions.length
        ? finding.sourceTransactions.map(source => '- Statement ' + (source.statement ?? '?') + '; row ' + (source.row ?? '?') + '; ' + markdownText(source.date ?? 'unknown date') + '; ' + markdownText(source.direction ?? 'unknown direction') + '; ' + markdownText(source.currency ?? '') + ' ' + markdownText(source.amount ?? '') + '; ID ' + String.fromCharCode(96) + markdownText(source.transactionId) + String.fromCharCode(96))
        : ['- No source transaction details available.']),
    )
  }
  return lines.join('\n') + '\n'
}

const FORMULA_PREFIX = /^[\s\u0000-\u001f]*[=+\-@]/u

function csvCell(value: string | number): string {
  const raw = String(value)
  const protectedValue = FORMULA_PREFIX.test(raw) ? "'" + raw : raw
  return '"' + protectedValue.replaceAll('"', '""') + '"'
}

export function findingsCsv(
  findings: ExportFinding[],
  sources: ExportSource[],
  statuses: Record<string, string>,
): string {
  const sourceById = new Map(sources.map(source => [source.id, source]))
  const headers = [
    'case_status', 'rule_id', 'rule_version', 'merchant', 'currency', 'potential_amount',
    'verified_recovered_amount', 'verified_recovered_currency', 'recovery_evidence',
    'impact_type', 'explanation', 'data_limitations', 'source_transactions',
  ]
  const rows = findings.map(finding => {
    const evidence = finding.sources.map(id => {
      const source = sourceById.get(id)
      if (!source) return 'transaction_id=' + id
      return `transaction_id=${source.id};statement=${source.importNumber ?? 1};row=${source.row};date=${source.date};direction=${source.direction};amount=${source.amount};currency=${source.currency}`
    }).join(' | ')
    return [
      statuses[finding.id] ?? 'POTENTIAL', finding.rule, finding.version, finding.merchant,
      finding.currency, finding.amount, finding.verifiedRecoveredAmount ?? '', finding.verifiedRecoveredCurrency ?? '',
      finding.recoveryEvidence ?? '', finding.impact, finding.explanation, finding.limitation, evidence,
    ]
  })
  return [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
