# Jalankan dari folder forwarder ini:  powershell -ExecutionPolicy Bypass -File .\run-forwarder.ps1
Set-Location -LiteralPath $PSScriptRoot
node forwarder.js
