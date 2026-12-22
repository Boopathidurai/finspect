param(
    [Parameter(Mandatory = $true)][string]$Directory,
    [string]$ApiUrl = 'http://127.0.0.1:8080',
    [ValidateRange(2, 300)][int]$PollSeconds = 5
)

$ErrorActionPreference = 'Stop'
$base = [Uri]$ApiUrl
if ($base.Scheme -ne 'http' -or $base.Host -notin @('127.0.0.1', '::1', 'localhost')) {
    throw 'The folder watcher accepts only a loopback FinSpect API URL.'
}
$root = (Resolve-Path -LiteralPath $Directory -ErrorAction Stop).Path
$capability = Invoke-RestMethod -Uri "$($base.AbsoluteUri.TrimEnd('/'))/api/v1/capabilities" -Method Get
if (-not $capability.localImport) { throw 'Start FinSpect in explicit local-import mode before watching this folder.' }

# Keep file names and timestamps in memory only. Do not write statement-derived data to a watch log.
$seen = @{}
Get-ChildItem -LiteralPath $root -Filter '*.csv' -File | ForEach-Object {
    $seen[$_.FullName] = $_.LastWriteTimeUtc.Ticks
}
Write-Output 'FinSpect is watching a local folder for new or changed CSV files. Press Ctrl+C to stop.'

while ($true) {
    foreach ($file in Get-ChildItem -LiteralPath $root -Filter '*.csv' -File -ErrorAction SilentlyContinue) {
        $stamp = $file.LastWriteTimeUtc.Ticks
        if ($seen.ContainsKey($file.FullName) -and $seen[$file.FullName] -eq $stamp) { continue }
        $seen[$file.FullName] = $stamp
        if ($file.Length -le 0 -or $file.Length -gt 1MB) {
            Write-Output 'A changed CSV was skipped because it was empty or larger than 1 MiB.'
            continue
        }
        try {
            $uri = "$($base.AbsoluteUri.TrimEnd('/'))/api/v1/audits/import"
            $created = Invoke-RestMethod -Uri $uri -Method Post -ContentType 'text/csv' -InFile $file.FullName
            $rules = @($created.audit.findings | ForEach-Object { $_.rule } | Sort-Object -Unique)
            if ($rules.Count -eq 0) {
                Write-Output 'Local statement audit finished: no potential findings for the current rules.'
            } else {
                Write-Output "Local statement audit finished: $($created.audit.findings.Count) potential finding(s); rules $($rules -join ', '). Review them in the local app."
            }
        } catch {
            Write-Output 'A changed CSV could not be audited. Check the file format and local FinSpect service.'
        }
    }
    Start-Sleep -Seconds $PollSeconds
}
