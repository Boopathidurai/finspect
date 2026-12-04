param([Parameter(Mandatory = $true)][string]$Directory)

$since = (Get-Date).Date.AddMonths(-1)
$count = @(Get-ChildItem -LiteralPath $Directory -Filter '*.csv' -File -ErrorAction Stop |
    Where-Object { $_.LastWriteTime -ge $since }).Count
if ($count -gt 0) {
    Write-Output "FinSpect reminder: $count CSV file(s) modified in the last month. Review eligible statements in the local app."
}
