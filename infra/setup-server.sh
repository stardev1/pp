#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# ParcelPath Server Setup Script (Ubuntu 24.04)
# Sets up: Node.js 26, PostgreSQL 16, Redis 7, Nginx, app user, env, and systemd
# ==============================================================================

APP_USER="parcelpath"
APP_DIR="/var/www/parcelpath"
ENV_DIR="/etc/parcelpath"
ENV_FILE="$ENV_DIR/parcelpath.env"

echo "==> 1. Updating system packages..."
sudo apt-get update -y
sudo apt-get install -y curl ca-certificates gnupg openssl

echo "==> 2. Installing Node.js 26..."
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v)" != v26* ]]; then
  sudo mkdir -p /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_26.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list > /dev/null
  sudo apt-get update -y
  sudo apt-get install -y nodejs
fi
echo "Node version: $(node -v)"

echo "==> 3. Installing PostgreSQL, Redis, and Nginx..."
sudo apt-get install -y postgresql postgresql-contrib redis-server nginx

echo "==> 4. Configuring Redis to listen only on localhost (127.0.0.1)..."
sudo sed -i 's/^bind .*/bind 127.0.0.1 -::1/' /etc/redis/redis.conf
sudo systemctl enable --now redis-server
sudo systemctl restart redis-server

echo "==> 5. Creating restricted Linux user ($APP_USER) and app directory..."
if ! id "$APP_USER" >/dev/null 2>&1; then
  sudo useradd --system --create-home --shell /bin/bash "$APP_USER"
fi
sudo mkdir -p "$APP_DIR"
sudo chown -R "$APP_USER":"$APP_USER" "$APP_DIR"

echo "==> 6. Setting up PostgreSQL database and user..."
DB_PASS=$(openssl rand -hex 16)
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname = 'parcelpath'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE ROLE parcelpath LOGIN PASSWORD '$DB_PASS';"
sudo -u postgres psql -c "ALTER ROLE parcelpath WITH PASSWORD '$DB_PASS';"

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname = 'parcelpath'" | grep -q 1 || \
  sudo -u postgres createdb -O parcelpath parcelpath

sudo systemctl enable --now postgresql

echo "==> 7. Creating secure environment file ($ENV_FILE)..."
sudo mkdir -p "$ENV_DIR"
if [ ! -f "$ENV_FILE" ]; then
  STAFF_KEY=$(openssl rand -hex 24)
  sudo tee "$ENV_FILE" > /dev/null <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=3000
DATABASE_URL=postgres://parcelpath:${DB_PASS}@127.0.0.1:5432/parcelpath
REDIS_URL=redis://127.0.0.1:6379/0
STAFF_API_KEY=${STAFF_KEY}
TRUST_PROXY=1
APP_VERSION=initial
EOF
  sudo chown root:"$APP_USER" "$ENV_FILE"
  sudo chmod 640 "$ENV_FILE"
  echo "Created $ENV_FILE with secure permissions (640)."
else
  echo "$ENV_FILE already exists. Keeping existing secrets."
fi

echo "==> 8. Creating systemd service for ParcelPath API..."
sudo tee /etc/systemd/system/parcelpath.service > /dev/null <<EOF
[Unit]
Description=ParcelPath Node.js API
After=network.target postgresql.service redis-server.service

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_DIR/backend
EnvironmentFile=$ENV_FILE
ExecStart=/usr/bin/node src/server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable parcelpath

echo "==> 9. Configuring Nginx reverse proxy on port 80..."
sudo tee /etc/nginx/sites-available/parcelpath > /dev/null <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;

    root /var/www/parcelpath/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF

sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sf /etc/nginx/sites-available/parcelpath /etc/nginx/sites-enabled/parcelpath
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl restart nginx

echo "================================================================="
echo "Server setup complete!"
echo "================================================================="
