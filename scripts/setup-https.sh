#!/bin/bash
# ============================================
# SETUP HTTPS — Let's Encrypt + Certbot
# Uruchom po pierwszym deploy
# ============================================

set -e

DOMAIN="${1:-}"

if [ -z "$DOMAIN" ]; then
    echo "Użycie: bash scripts/setup-https.sh naukaniemca.toadres.pl"
    exit 1
fi

echo "=== Konfiguracja HTTPS dla: $DOMAIN ==="

# Install certbot
echo "[1/4] Instalacja certbot..."
if command -v apt-get &>/dev/null; then
    sudo apt-get update
    sudo apt-get install -y certbot
elif command -v yum &>/dev/null; then
    sudo yum install -y certbot
else
    echo "Zainstaluj certbot ręcznie"
    exit 1
fi

# Stop nginx temporarily
echo "[2/4] Zatrzymywanie nginx..."
docker compose stop nginx

# Get certificate
echo "[3/4] Pobieranie certyfikatu..."
sudo certbot certonly --standalone -d "$DOMAIN" --non-interactive --agree-tos -m "admin@$DOMAIN"

# Create nginx SSL config
echo "[4/4] Tworzenie konfiguracji SSL..."

cat > nginx/nginx-ssl.conf << NGINX_EOF
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /var/run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    sendfile on;
    keepalive_timeout 65;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript;

    limit_req_zone \$binary_remote_addr zone=api:10m rate=30r/m;
    limit_req_zone \$binary_remote_addr zone=general:10m rate=60r/m;

    upstream database_api {
        server database-api:3000;
    }

    # Redirect HTTP to HTTPS
    server {
        listen 80;
        server_name $DOMAIN;
        return 301 https://\$host\$request_uri;
    }

    # HTTPS server
    server {
        listen 443 ssl http2;
        server_name $DOMAIN;

        ssl_certificate /etc/letsencrypt/live/$DOMAIN/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/$DOMAIN/privkey.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_prefer_server_ciphers on;

        add_header Strict-Transport-Security "max-age=31536000" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;

        root /usr/share/nginx/html;
        index index.html;

        location / {
            limit_req zone=general burst=20 nodelay;
            try_files \$uri \$uri/ /index.html;
        }

        location /api/ {
            limit_req zone=api burst=10 nodelay;
            proxy_pass http://database_api/api/;
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
        }

        location /health {
            proxy_pass http://database_api/health;
        }

        location ~* \.(css|js|json|png|jpg|ico|svg|woff|woff2)$ {
            expires 7d;
            add_header Cache-Control "public, immutable";
        }
    }
}
NGINX_EOF

echo ""
echo "=== Konfiguracja HTTPS gotowa ==="
echo ""
echo "Dodaj do docker-compose.yml w sekcji nginx volumes:"
echo "  - /etc/letsencrypt:/etc/letsencrypt:ro"
echo "  - ./nginx/nginx-ssl.conf:/etc/nginx/nginx.conf:ro"
echo ""
echo "I zmień port na:"
echo "  ports:"
echo "    - \"80:80\""
echo "    - \"443:443\""
echo ""
echo "Potem: docker compose up -d"
echo ""
echo "Auto-odnowienie certyfikatu:"
echo "  sudo crontab -e"
echo "  0 3 * * * certbot renew --quiet && docker compose restart nginx"
