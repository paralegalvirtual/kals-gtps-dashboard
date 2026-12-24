# Buka dashboard lokal ke internet lewat Cloudflare Quick Tunnel.
# Gratis, TANPA kartu kredit, TANPA akun Cloudflare, TANPA domain.
# URL akan berbentuk https://<kata-acak>.trycloudflare.com dan BERUBAH setiap tunnel dimatikan/dinyalakan lagi.
# Dashboard tetap wajib login password (dan sekarang ada batas percobaan login).
# Hentikan dengan Ctrl+C. Dashboard lokal (start-dashboard.ps1) tetap jalan.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$cloudflared = Join-Path $root 'tools\cloudflared.exe'

if (-not (Test-Path $cloudflared)) {
  Write-Host "cloudflared belum ada di tools\cloudflared.exe" -ForegroundColor Yellow
  Write-Host 'Unduh dari: https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe'
  Write-Host 'Simpan dengan nama tools\cloudflared.exe lalu jalankan lagi script ini.'
  exit 1
}

& (Join-Path $root 'start-dashboard.ps1')

Write-Host ''
Write-Host 'Membuka tunnel... tunggu sampai muncul baris:  https://xxxx.trycloudflare.com' -ForegroundColor Cyan
Write-Host 'Jangan bagikan URL ini ke publik (log berisi email/IP pemain). Ctrl+C untuk berhenti.'
Write-Host ''
$log = Join-Path $root 'data\cloudflared.log'
& $cloudflared tunnel --url http://127.0.0.1:3000 2>&1 | Tee-Object -FilePath $log
