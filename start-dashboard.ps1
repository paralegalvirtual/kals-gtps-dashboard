# Jalankan dashboard Kal's di lokal saja (127.0.0.1:3000).
# Dipakai sebelum tunnel, dan aman dijalankan berkali-kali (kalau sudah jalan, dilewati).
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$dataDir = Join-Path $root 'data'
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null

try {
  $health = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/api/health' -UseBasicParsing -TimeoutSec 3
  if ($health.StatusCode -eq 200) {
    Write-Host "Dashboard sudah jalan di http://127.0.0.1:3000"
    exit 0
  }
} catch { }

if (-not (Test-Path (Join-Path $root '.env'))) {
  Write-Host '.env belum ada. Salin .env.example menjadi .env lalu isi password & token.' -ForegroundColor Yellow
  exit 1
}

Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory $root `
  -RedirectStandardOutput (Join-Path $dataDir 'dashboard-out.log') `
  -RedirectStandardError (Join-Path $dataDir 'dashboard-err.log') -WindowStyle Hidden

for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep -Milliseconds 500
  try {
    $health = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/api/health' -UseBasicParsing -TimeoutSec 2
    if ($health.StatusCode -eq 200) {
      Write-Host "Dashboard jalan di http://127.0.0.1:3000"
      exit 0
    }
  } catch { }
}
Write-Host 'Dashboard gagal start. Cek data\dashboard-err.log' -ForegroundColor Red
exit 1
