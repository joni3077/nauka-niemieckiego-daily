#!/bin/bash
# ============================================
# DEPLOY — Nauka Niemieckiego Daily na Mikr.us
# Uruchom na serwerze: bash scripts/deploy.sh
# ============================================

set -e

echo "=== Nauka Niemieckiego Daily — Deploy ==="

# 1. Check requirements
echo "[1/6] Sprawdzanie wymagań..."
command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker nie zainstalowany"; exit 1; }
command -v docker-compose >/dev/null 2>&1 || command -v docker compose >/dev/null 2>&1 || { echo "ERROR: Docker Compose nie zainstalowany"; exit 1; }

# 2. Check .env
if [ ! -f .env ]; then
    echo "[!] Brak pliku .env — kopiuję z .env.example"
    cp .env.example .env
    echo "[!] EDYTUJ plik .env przed kontynuacją!"
    echo "    nano .env"
    exit 1
fi

echo "[2/6] Plik .env znaleziony"

# 3. Create data directory for SQLite
echo "[3/6] Tworzenie katalogów danych..."
mkdir -p database

# 4. Build images
echo "[4/6] Budowanie obrazów Docker..."
docker compose build --no-cache

# 5. Start services
echo "[5/6] Uruchamianie serwisów..."
docker compose up -d

# 6. Check health
echo "[6/6] Sprawdzanie statusu..."
sleep 5

echo ""
echo "--- Status kontenerów ---"
docker compose ps

echo ""
echo "--- Health check ---"
curl -s http://localhost/health 2>/dev/null | python3 -m json.tool 2>/dev/null || echo "(health check niedostępny — poczekaj chwilę)"

echo ""
echo "=== Deploy zakończony ==="
echo ""
echo "Następne kroki:"
echo "  1. Sprawdź: http://localhost (lub Twoja domena)"
echo "  2. Otwórz n8n: http://localhost:5678"
echo "  3. Importuj workflow: nauka-niemieckiego-daily.json"
echo "  4. Skonfiguruj credentials: SMTP + OpenAI"
echo "  5. Aktywuj workflow w n8n"
echo ""
