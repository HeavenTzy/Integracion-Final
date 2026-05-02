$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$inventoryUrl = 'http://localhost:4001/health'
$enrichmentUrl = 'http://localhost:4002/health'
$externalUrl = 'http://localhost:4003/health'

Set-Location $root

Write-Host '[inventory] starting http://localhost:4001'
$inventory = Start-Process `
  -FilePath 'node' `
  -ArgumentList @('backend\inventory-service\server.mjs') `
  -WorkingDirectory $root `
  -WindowStyle Hidden `
  -PassThru

Write-Host '[enrichment] starting http://localhost:4002'
$enrichment = Start-Process `
  -FilePath 'node' `
  -ArgumentList @('backend\enrichment-service\server.mjs') `
  -WorkingDirectory $root `
  -WindowStyle Hidden `
  -PassThru

Write-Host '[external-api] starting http://localhost:4003'
$external = Start-Process `
  -FilePath 'node' `
  -ArgumentList @('backend\external-api-service\server.mjs') `
  -WorkingDirectory $root `
  -WindowStyle Hidden `
  -PassThru

try {
  $inventoryReady = $false
  $enrichmentReady = $false
  $externalReady = $false

  for ($attempt = 1; $attempt -le 10; $attempt++) {
    Start-Sleep -Milliseconds 500

    try {
      $health = Invoke-RestMethod -Uri $inventoryUrl -TimeoutSec 2
      if ($health.status -eq 'ok') {
        $inventoryReady = $true
      }
    } catch {
      if ($inventory.HasExited) {
        throw 'El microservicio inventory se detuvo antes de responder.'
      }
    }

    try {
      $health = Invoke-RestMethod -Uri $enrichmentUrl -TimeoutSec 2
      if ($health.status -eq 'ok') {
        $enrichmentReady = $true
      }
    } catch {
      if ($enrichment.HasExited) {
        throw 'El microservicio enrichment se detuvo antes de responder.'
      }
    }

    try {
      $health = Invoke-RestMethod -Uri $externalUrl -TimeoutSec 2
      if ($health.status -eq 'ok') {
        $externalReady = $true
      }
    } catch {
      if ($external.HasExited) {
        throw 'El microservicio external-api se detuvo antes de responder.'
      }
    }

    if ($inventoryReady -and $enrichmentReady -and $externalReady) {
      break
    }
  }

  if (-not $inventoryReady) {
    throw 'No se pudo confirmar el health check de inventory en http://localhost:4001/health.'
  }

  if (-not $enrichmentReady) {
    throw 'No se pudo confirmar el health check de enrichment en http://localhost:4002/health.'
  }

  if (-not $externalReady) {
    throw 'No se pudo confirmar el health check de external-api en http://localhost:4003/health.'
  }

  Write-Host '[inventory] ready http://localhost:4001'
  Write-Host '[enrichment] ready http://localhost:4002'
  Write-Host '[external-api] ready http://localhost:4003'
  Write-Host '[front] starting http://localhost:5173'

  & node 'node_modules\vite\bin\vite.js'
} finally {
  if ($inventory -and -not $inventory.HasExited) {
    Stop-Process -Id $inventory.Id -Force -ErrorAction SilentlyContinue
  }

  if ($enrichment -and -not $enrichment.HasExited) {
    Stop-Process -Id $enrichment.Id -Force -ErrorAction SilentlyContinue
  }

  if ($external -and -not $external.HasExited) {
    Stop-Process -Id $external.Id -Force -ErrorAction SilentlyContinue
  }
}
