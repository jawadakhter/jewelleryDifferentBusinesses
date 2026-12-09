#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
#  Business Portal — deploy to the live server. Run from Git Bash on this PC:
#
#      bash deploy/deploy.sh
#
#  The same server as the Saad Jewellery software. What it does:
#    1. Builds the frontend for production (the API is on the same address)
#    2. Packs backend + frontend build and uploads them (scp, SSH key)
#    3. First run only: the folder, a MySQL database + user, .env and the
#       admin login. Later runs leave those alone.
#    4. Every run: database backup (kept on the server in
#       /root/backups/businessportal), composer install, migrate, caches,
#       the SSL certificate (only when missing) and the nginx site
#
#  The server also hosts other live sites. This script only touches
#  /var/www/businessportal, the business_portal database, its own nginx file
#  and its own certificate. If nginx rejects the new site file, the old one
#  is put back, so the other sites keep working.
#
#  Address: DOMAIN below. sslip.io names reach the server without any DNS
#  setup. To use a real name instead (say portal.techfusion.pk), add a DNS
#  A record for it pointing at 178.104.185.121, then run:
#
#      DOMAIN=portal.techfusion.pk bash deploy/deploy.sh
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

DOMAIN="${DOMAIN:-businessportal.178-104-185-121.sslip.io}"
SERVER="root@178.104.185.121"
KEY="$HOME/.ssh/pakros_deploy"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [[ ! "$DOMAIN" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ ]]; then
  echo "DOMAIN must be a plain host name, like portal.techfusion.pk" >&2
  exit 1
fi
if [ ! -f "$KEY" ]; then
  echo "SSH key not found: $KEY" >&2
  exit 1
fi

echo "── [1/4] Frontend production build ───────────────────────────"
cd "$ROOT/frontend"
# frontend/.env.production points the app at its own address (nginx sends /api to Laravel).
# Not set here: Git Bash would turn a "/" on the command line into a Windows path.
npm run build

echo "── [2/4] Package ─────────────────────────────────────────────"
cd "$ROOT"
TMP=$(mktemp -d)
# Leaves out what belongs to this PC only: dependencies, .env, the local
# database, caches, logs and uploaded photos (the server keeps its own).
tar -czf "$TMP/businessportal-backend.tar.gz" \
  --exclude='./vendor' --exclude='./node_modules' --exclude='./.env' \
  --exclude='./database/*.sqlite' --exclude='./database/*.sqlite-*' \
  --exclude='./storage/app/private/*' --exclude='./storage/app/public/*' \
  --exclude='./storage/framework/cache/data/*' --exclude='./storage/framework/sessions/*' \
  --exclude='./storage/framework/views/*' --exclude='./storage/framework/testing' \
  --exclude='./storage/logs/*' --exclude='./bootstrap/cache/*.php' \
  --exclude='./tests' --exclude='./.phpunit.result.cache' \
  -C backend .
tar -czf "$TMP/businessportal-frontend.tar.gz" -C frontend/dist .

echo "── [3/4] Upload ──────────────────────────────────────────────"
scp -i "$KEY" -o StrictHostKeyChecking=accept-new \
  "$TMP/businessportal-backend.tar.gz" "$TMP/businessportal-frontend.tar.gz" "$SERVER:/tmp/"
rm -rf "$TMP"

echo "── [4/4] Release ─────────────────────────────────────────────"
ssh -i "$KEY" -o StrictHostKeyChecking=accept-new "$SERVER" "DOMAIN='$DOMAIN' bash -s" <<'REMOTE'
set -euo pipefail
APP_DIR="/var/www/businessportal"
DB_NAME="business_portal"
DB_USER="businessportal"
PASS_FILE="/root/.businessportal-db-pass"
ADMIN_PASS_FILE="/root/.businessportal-admin-pass"
VHOST="/etc/nginx/sites-available/businessportal"
FPM_SOCK="$(ls /run/php/php*-fpm.sock | head -1)"

# ── First run: database + user ────────────────────────────────
if [ ! -f "$PASS_FILE" ]; then
  openssl rand -base64 24 | tr -d '/+=' | head -c 28 > "$PASS_FILE"
  chmod 600 "$PASS_FILE"
fi
DB_PASS="$(cat "$PASS_FILE")"
mysql <<SQL
CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
SQL

# ── Every run: a copy of the database before anything is changed ──
# If the copy cannot be made, the release stops here. To put one back:
#   zcat <folder>/business_portal.sql.gz | mysql business_portal
BACKUP_DIR="/root/backups/businessportal/$(date +%Y%m%d-%H%M%S)-before-deploy"
mkdir -p "$BACKUP_DIR"
chmod 700 /root/backups/businessportal "$BACKUP_DIR"
mysqldump --single-transaction --routines --triggers --hex-blob "$DB_NAME" | gzip > "$BACKUP_DIR/$DB_NAME.sql.gz"
gzip -t "$BACKUP_DIR/$DB_NAME.sql.gz"
chmod 600 "$BACKUP_DIR/$DB_NAME.sql.gz"
echo "Database backup: $BACKUP_DIR/$DB_NAME.sql.gz"

# ── Code ──────────────────────────────────────────────────────
mkdir -p "$APP_DIR/backend"
tar -xzf /tmp/businessportal-backend.tar.gz -C "$APP_DIR/backend"
# The new frontend is unpacked beside the old one, then takes its place.
rm -rf "$APP_DIR/frontend.new" "$APP_DIR/frontend.old"
mkdir -p "$APP_DIR/frontend.new"
tar -xzf /tmp/businessportal-frontend.tar.gz -C "$APP_DIR/frontend.new"
if [ -d "$APP_DIR/frontend" ]; then
  mv "$APP_DIR/frontend" "$APP_DIR/frontend.old"
fi
mv "$APP_DIR/frontend.new" "$APP_DIR/frontend"
rm -rf "$APP_DIR/frontend.old" /tmp/businessportal-backend.tar.gz /tmp/businessportal-frontend.tar.gz
cd "$APP_DIR/backend"

# ── First run: .env (kept on later runs, apart from the address) ──
if [ ! -f .env ]; then
  cat > .env <<ENV
APP_NAME="Business Portal"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://${DOMAIN}
FRONTEND_URL=https://${DOMAIN}

LOG_CHANNEL=stack
LOG_STACK=single
LOG_LEVEL=warning

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=${DB_NAME}
DB_USERNAME=${DB_USER}
DB_PASSWORD=${DB_PASS}

SESSION_DRIVER=database
CACHE_STORE=database
QUEUE_CONNECTION=sync
FILESYSTEM_DISK=local
ENV
  chmod 640 .env
fi
sed -i -e "s#^APP_URL=.*#APP_URL=https://${DOMAIN}#" -e "s#^FRONTEND_URL=.*#FRONTEND_URL=https://${DOMAIN}#" .env

chown -R www-data:www-data "$APP_DIR"
as_www() { runuser -u www-data -- env HOME=/tmp COMPOSER_HOME=/tmp/composer-businessportal "$@"; }

as_www composer install --no-dev --optimize-autoloader --no-interaction
if ! grep -q '^APP_KEY=base64:' .env; then
  as_www php artisan key:generate --force --no-interaction
fi
as_www php artisan config:clear
as_www php artisan migrate --force

# ── First run: the admin login, with its own strong password ──
# (The demo seeder is not run here: it would reset the password to "password".)
if [ ! -f "$ADMIN_PASS_FILE" ]; then
  openssl rand -base64 18 | tr -d '/+=' | head -c 16 > "$ADMIN_PASS_FILE"
  chmod 600 "$ADMIN_PASS_FILE"
fi
export ADMIN_PASSWORD="$(cat "$ADMIN_PASS_FILE")"
as_www php artisan tinker --execute='
if (! App\Models\User::exists()) {
    App\Models\User::create(["name" => "Admin", "email" => "admin@example.com", "password" => getenv("ADMIN_PASSWORD")]);
    echo "Admin login created: admin@example.com / " . getenv("ADMIN_PASSWORD") . PHP_EOL;
}'
unset ADMIN_PASSWORD

# Caches config, routes, views and events for speed.
as_www php artisan optimize

# ── The certificate for DOMAIN, only when there is none yet ───
if [ ! -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
  certbot certonly --nginx -d "$DOMAIN" --non-interactive --agree-tos \
    --deploy-hook "systemctl reload nginx"
fi

# ── The nginx site, written fresh on every run ────────────────
NEW_VHOST="$(mktemp)"
cat > "$NEW_VHOST" <<NGINX
# Business Portal. Written by deploy/deploy.sh on every release: change it there.
server {
    listen 80;
    server_name ${DOMAIN};
    return 301 https://\$host\$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name ${DOMAIN};

    ssl_certificate /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    root ${APP_DIR}/frontend;
    index index.html;
    # PHP on this server takes up to 13 MB per request.
    client_max_body_size 13m;

    # Compress text answers, the API's JSON too.
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;

    # A private business tool: keep it out of search results.
    add_header X-Robots-Tag "noindex, nofollow" always;

    # Built files have a content hash in their names, so browsers may keep them for a year.
    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        add_header X-Robots-Tag "noindex, nofollow" always;
        try_files \$uri =404;
    }

    # React app: unknown paths fall back to index.html (BrowserRouter).
    # no-cache: browsers check for a new release on every visit.
    location / {
        add_header Cache-Control "no-cache";
        add_header X-Robots-Tag "noindex, nofollow" always;
        try_files \$uri \$uri/ /index.html;
    }

    # Laravel: the API, uploaded photos (signed links) and the health check
    location ~ ^/(api/|storage/|up\$) {
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME ${APP_DIR}/backend/public/index.php;
        fastcgi_pass unix:${FPM_SOCK};
    }
}
NGINX

if [ -f "$VHOST" ]; then
  cp "$VHOST" "$VHOST.previous"
fi
install -m 644 "$NEW_VHOST" "$VHOST"
rm -f "$NEW_VHOST"
ln -sf "$VHOST" /etc/nginx/sites-enabled/businessportal
if ! nginx -t; then
  # Put things back as they were, so nginx stays healthy for the other sites.
  if [ -f "$VHOST.previous" ]; then
    mv "$VHOST.previous" "$VHOST"
  else
    rm -f /etc/nginx/sites-enabled/businessportal "$VHOST"
  fi
  echo "nginx rejected the new site file; it was put back and nothing was reloaded." >&2
  exit 1
fi
rm -f "$VHOST.previous"
systemctl reload nginx
# Graceful: lets PHP pick up the new code without dropping requests of the other sites.
systemctl reload "$(systemctl list-units --type=service --no-legend 'php*-fpm.service' | awk '{print $1}' | head -1)"

# nginx finishes its reload in the background, so give the site a few seconds to answer.
for attempt in $(seq 1 15); do
  if curl -fs -o /dev/null --resolve "${DOMAIN}:443:127.0.0.1" "https://${DOMAIN}/up"; then
    echo "✓ Release done: https://${DOMAIN}"
    exit 0
  fi
  sleep 1
done
echo "The site does not answer on https://${DOMAIN}/up" >&2
exit 1
REMOTE

echo ""
echo "✓ Deployment complete: https://$DOMAIN"
