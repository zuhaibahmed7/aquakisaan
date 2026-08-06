#!/usr/bin/env bash
# AquaKisaan — Oracle Cloud Always-Free VM provisioning script
# Run as:  sudo bash aquakisaan-setup.sh
# Tested on Oracle Linux 8/9 (also works on Ubuntu 22/24).
set -euo pipefail

echo "==> Updating system packages..."
if command -v dnf >/dev/null 2>&1; then
  dnf -y install wget tar curl git
elif command -v apt-get >/dev/null 2>&1; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -y
  apt-get install -y wget tar curl ca-certificates git
fi

# Node 24 LTS (>= 22.5 is required for node:sqlite)
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 24 ]; then
  echo "==> Installing Node.js 24 LTS..."
  if command -v apt-get >/dev/null 2>&1; then
    curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
    apt-get install -y nodejs
  else
    curl -fsSL https://rpm.nodesource.com/setup_24.x | bash -
    dnf -y install nodejs
  fi
fi
echo "Node: $(node -v) | npm: $(npm -v)"

APP_DIR=/opt/aquakisaan
GIT_URL=https://github.com/zuhaibahmed7/aquakisaan.git

echo "==> Cloning app into $APP_DIR..."
rm -rf "$APP_DIR"
git clone --depth 1 "$GIT_URL" "$APP_DIR"

echo "==> Installing dependencies + building the client..."
cd "$APP_DIR"
npm ci
npm run build

echo "==> Setting up systemd service..."
cat > /etc/systemd/system/aquakisaan.service <<EOF
[Unit]
Description=AquaKisaan smart irrigation advisor
After=network.target

[Service]
Type=simple
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
Environment=COOKIE_SECURE=true
Environment=PORT=3001
ExecStart=/usr/bin/node --no-warnings server/src/index.js
Restart=always
RestartSec=3
# A single-node instance can't scale; keep one copy.
User=root
Group=root

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable aquakisaan
systemctl restart aquakisaan

sleep 2
echo "==> Service status:"
systemctl --no-pager -l status aquakisaan || true

echo "==> Opening firewall port 3001..."
if command -v firewall-cmd >/dev/null 2>&1; then
  firewall-cmd --permanent --add-port=3001/tcp || true
  firewall-cmd --reload || true
elif command -v ufw >/dev/null 2>&1; then
  ufw allow 3001/tcp || true
fi

echo
echo "Done. Verify locally:  curl http://localhost:3001/api/health"
echo "Access from outside:  http://<YOUR_PUBLIC_IP>:3001"
