$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot/.."
$env:IMAGE_BASE = 'lab13-store'
$env:WEB_PORT = '18083'
$env:API_BASE_URL = 'http://127.0.0.1:18083/api'
$options = @{Project='lab13-check'; State="$PWD/.deploy/check"; Local=$true}
function Get-OrderCount {
  $count = "select count(*) from orders;" | docker compose -p lab13-check exec -T db sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -At'
  if ($LASTEXITCODE) { throw 'DB query failed' }
  return [int]$count
}
try {
  & ./scripts/deploy.ps1 @options -Release dev
  $before = Get-OrderCount
  node api-test.js
  if ($LASTEXITCODE) { throw 'API tests failed' }
  docker compose -p lab13-check restart db
  & ./scripts/deploy.ps1 @options -Release dev
  if ((Get-OrderCount) -ne ($before+1)) { throw 'Order persistence failed' }
  Write-Output 'Order persisted'
  try { & ./scripts/deploy.ps1 @options -Release missing-test } catch { $failed = $true }
  if (!$failed -or $env:RELEASE -ne 'dev') { throw 'Rollback failed' }
  node scripts/smoke.js
  if ($LASTEXITCODE) { throw 'Recovery failed' }
} finally {
  docker compose -p lab13-check down
}
