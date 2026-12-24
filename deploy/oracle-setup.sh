#!/usr/bin/env bash
# Kal's GTPS Dashboard — instalasi di Oracle Cloud Always Free (Ubuntu).
# Jalankan di VM setelah repo di-clone, dari folder repo:
#   bash deploy/oracle-setup.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER="$(whoami)"
echo "==> App dir : $APP_DIR"
echo "==> User    : $APP_USER"

echo "==> Update paket & install dependensi dasar…"
sudo apt-get update -y
sudo apt-get install -y curl git ufw openssl

echo "==> Pastikan Node.js >= 18…"
NEED_NODE=1
if command -v node >/dev/null 2>&1; then
  MAJOR="$(node -v | sed -E 's/^v([0-9]+).*/\1/')"
  if [ "${MAJOR:-0}" -ge 18 ]; then NEED_NODE=0; fi
fi
if [ "$NEED_NODE" -eq 1 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
node -v

echo "==> Siapkan folder data…"
mkdir -p "$APP_DIR/data"

echo "==> Buat .env (hanya jika belum ada)…"
if [ ! -f "$APP_DIR/.env" ]; then
  ADMIN_USER="${KALS_ADMIN_USER:-admin}"
  ADMIN_PASSWORD="${KALS_ADMIN_PASSWORD:-$(openssl rand -base64 18 | tr -d '\n')}"
  INGEST_TOKEN="${KALS_INGEST_TOKEN:-$(openssl rand -hex 32)}"
  cat > "$APP_DIR/.env" <<EOF
KALS_DASHBOARD_HOST=0.0.0.0
KALS_DASHBOARD_PORT=3000
KALS_ADMIN_USER=$ADMIN_USER
KALS_ADMIN_PASSWORD=$ADMIN_PASSWORD
KALS_INGEST_TOKEN=$INGEST_TOKEN
EOF
  chmod 600 "$APP_DIR/.env"
  echo ""
  echo "============================================================"
  echo " .env dibuat. CATAT BAIK-BAIK (jangan dibagikan ke siapa pun):"
  echo "   Username dashboard : $ADMIN_USER"
  echo "   Password dashboard : $ADMIN_PASSWORD"
  echo "   Ingest token       : $INGEST_TOKEN"
  echo "============================================================"
  echo ""
else
  echo "   .env sudah ada, tidak diubah."
fi

echo "==> Install systemd service kals-dashboard…"
NODE_BIN="$(command -v node)"
sudo tee /etc/systemd/system/kals-dashboard.service >/dev/null <<EOF
[Unit]
Description=Kal's GTPS Dashboard
After=network.target

[Service]
Type=simple
User=$APP_USER
WorkingDirectory=$APP_DIR
ExecStart=$NODE_BIN $APP_DIR/server.js
EnvironmentFile=$APP_DIR/.env
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now kals-dashboard
sleep 2

echo "==> Firewall VM (ufw)…"
sudo ufw allow 3000/tcp || true

echo "==> Cek service…"
sudo systemctl --no-pager --full status kals-dashboard || true
echo ""
curl -s http://127.0.0.1:3000/api/health || true
echo ""
echo "==> Selesai. Langkah terakhir di panel Oracle Cloud:"
echo "    Networking -> Virtual Cloud Network -> Security List ->"
echo "    Add Ingress Rule: TCP 3000 dari 0.0.0.0/0"
echo "    Lalu buka: http://<IP_PUBLIK_VM>:3000"
