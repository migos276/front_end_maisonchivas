#!/usr/bin/env bash

set -Eeuo pipefail

DOMAIN="${DOMAIN:-maisonchivas.com}"
WWW_DOMAIN="${WWW_DOMAIN:-www.maisonchivas.com}"
BACKEND_ORIGIN="${BACKEND_ORIGIN:-https://backend.maisonchivas.com}"
EMAIL="${EMAIL:-admin@maisonchivas.com}"
APP_DIR="${APP_DIR:-/var/www/maisonchivas/frontend}"
WEB_ROOT="${WEB_ROOT:-/var/www/maisonchivas/html}"
NGINX_SITE_NAME="${NGINX_SITE_NAME:-maisonchivas.com}"
NODE_MAJOR="${NODE_MAJOR:-20}"
CERTBOT_BIN=""

log() {
  printf '\n[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1"
}

require_root() {
  if [[ "${EUID}" -ne 0 ]]; then
    echo "Ce script doit etre execute en root (sudo)." >&2
    exit 1
  fi
}

detect_pkg_manager() {
  if command -v apt-get >/dev/null 2>&1; then
    echo "apt"
    return
  fi

  if command -v dnf >/dev/null 2>&1; then
    echo "dnf"
    return
  fi

  if command -v yum >/dev/null 2>&1; then
    echo "yum"
    return
  fi

  echo "Aucun gestionnaire de paquets compatible detecte (apt, dnf, yum)." >&2
  exit 1
}

install_dependencies() {
  local pkg_manager
  pkg_manager="$(detect_pkg_manager)"

  if [[ "${pkg_manager}" == "apt" ]]; then
    export DEBIAN_FRONTEND=noninteractive
    apt-get update
    apt-get install -y ca-certificates curl gnupg nginx certbot python3-certbot-nginx

    if ! command -v node >/dev/null 2>&1; then
      mkdir -p /etc/apt/keyrings
      if [[ ! -f /etc/apt/keyrings/nodesource.gpg ]]; then
        curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
      fi
      echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
      apt-get update
      apt-get install -y nodejs
    fi

    CERTBOT_BIN="certbot"
    return
  fi

  if [[ "${pkg_manager}" == "dnf" ]]; then
    dnf install -y ca-certificates curl nginx certbot python3-certbot-nginx nodejs npm
    CERTBOT_BIN="certbot"
    return
  fi

  yum install -y ca-certificates curl nginx certbot python3-certbot-nginx nodejs npm
  CERTBOT_BIN="certbot"
}

prepare_app_dir() {
  local source_dir
  source_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

  mkdir -p "${APP_DIR}"
  mkdir -p "${WEB_ROOT}"

  if command -v rsync >/dev/null 2>&1; then
    rsync -a --delete \
      --exclude node_modules \
      --exclude dist \
      --exclude .git \
      --exclude .env.production \
      "${source_dir}/" "${APP_DIR}/"
  else
    rm -rf "${APP_DIR}"
    mkdir -p "${APP_DIR}"
    cp -a "${source_dir}/." "${APP_DIR}/"
    rm -rf "${APP_DIR}/node_modules" "${APP_DIR}/dist" "${APP_DIR}/.git"
  fi
}

write_frontend_env() {
  cat > "${APP_DIR}/.env.production" <<EOF
VITE_ADMIN_WHATSAPP_NUMBER="237686310161"
VITE_BACKEND_ORIGIN="https://${DOMAIN}"
VITE_API_BASE_URL="https://${DOMAIN}/api"
EOF
}

build_frontend() {
  cd "${APP_DIR}"
  if [[ -f package-lock.json ]]; then
    npm ci
  else
    npm install
  fi
  npm run build

  find "${WEB_ROOT}" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
  cp -a "${APP_DIR}/dist/." "${WEB_ROOT}/"
}

write_nginx_config() {
  cat > "/etc/nginx/sites-available/${NGINX_SITE_NAME}" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN} ${WWW_DOMAIN};

    root ${WEB_ROOT};
    index index.html;

    location /api/ {
        proxy_pass ${BACKEND_ORIGIN}/api/;
        proxy_http_version 1.1;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /media/ {
        proxy_pass ${BACKEND_ORIGIN}/media/;
        proxy_http_version 1.1;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /static/ {
        proxy_pass ${BACKEND_ORIGIN}/static/;
        proxy_http_version 1.1;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
EOF

  rm -f /etc/nginx/sites-enabled/default
  rm -f "/etc/nginx/sites-enabled/${NGINX_SITE_NAME}"
  ln -s "/etc/nginx/sites-available/${NGINX_SITE_NAME}" "/etc/nginx/sites-enabled/${NGINX_SITE_NAME}"

  nginx -t
  systemctl enable nginx
  systemctl restart nginx
}

enable_https() {
  "${CERTBOT_BIN}" --nginx --non-interactive --agree-tos --redirect -m "${EMAIL}" -d "${DOMAIN}" -d "${WWW_DOMAIN}"
  nginx -t
  systemctl reload nginx
}

main() {
  require_root
  log "Installation des dependances systeme"
  install_dependencies
  log "Preparation du code applicatif"
  prepare_app_dir
  log "Generation de la configuration frontend de production"
  write_frontend_env
  log "Build du frontend"
  build_frontend
  log "Ecriture de la configuration Nginx"
  write_nginx_config
  log "Activation du certificat SSL avec Certbot"
  enable_https
  log "Deploiement termine sur https://${DOMAIN}"
}

main "$@"
