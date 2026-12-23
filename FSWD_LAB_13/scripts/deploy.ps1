param(
  [string]$Release,
  [switch]$Rollback,
  [switch]$Local,
  [string]$Project = 'lab13-store',
  [string]$State = "$PSScriptRoot/../.deploy"
)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot/..
if (!$env:IMAGE_BASE) { throw 'Specify IMAGE_BASE' }
New-Item -ItemType Directory -Force -Path $State | Out-Null
$current = Join-Path $State current
$previous = Join-Path $State previous
$old = if (Test-Path $current) { Get-Content $current -First 1 }
if ($Rollback) { $Release = Get-Content $previous -First 1 }
if ($Release -notmatch '^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$') { throw 'Invalid release' }
function Invoke-StoreCompose {
  docker compose -p $Project -f compose.yaml -f compose.prod.yaml @args
  if ($LASTEXITCODE) { throw "Compose failed ($LASTEXITCODE)" }
}
function Start-StoreRelease($Tag) {
  $env:RELEASE = $Tag
  Invoke-StoreCompose up -d --no-build --pull never --wait --wait-timeout 100
  node scripts/smoke.js
  if ($LASTEXITCODE) { throw 'Store smoke test failed' }
}
$env:RELEASE = $Release
Invoke-StoreCompose config -q
if (!$Local) { Invoke-StoreCompose pull }
try {
  Start-StoreRelease $Release
} catch {
  $failure = $_
  if ($old -and $old -ne $Release) {
    Write-Warning "Restoring $old"
    Start-StoreRelease $old
  }
  throw $failure
}
if ($old -and $old -ne $Release) { Set-Content $previous $old -Encoding ascii }
Set-Content $current $Release -Encoding ascii
