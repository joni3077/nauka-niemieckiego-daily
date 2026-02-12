#!/bin/bash
# ============================================
# BACKUP — Backup bazy SQLite + n8n data
# Uruchom cyklicznie (np. cron codziennie)
# ============================================

set -e

BACKUP_DIR="${1:-./backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

mkdir -p "$BACKUP_DIR"

echo "=== Backup — $TIMESTAMP ==="

# Backup SQLite database
if [ -f database/nauka-niemieckiego.db ]; then
    cp database/nauka-niemieckiego.db "$BACKUP_DIR/nauka-niemieckiego_$TIMESTAMP.db"
    echo "[OK] Baza danych: $BACKUP_DIR/nauka-niemieckiego_$TIMESTAMP.db"
else
    echo "[SKIP] Baza danych nie znaleziona"
fi

# Backup n8n data (workflows, credentials)
if docker volume inspect nn-n8n-data &>/dev/null; then
    docker run --rm \
        -v nn-n8n-data:/data \
        -v "$(pwd)/$BACKUP_DIR":/backup \
        alpine tar czf "/backup/n8n-data_$TIMESTAMP.tar.gz" -C /data .
    echo "[OK] n8n data: $BACKUP_DIR/n8n-data_$TIMESTAMP.tar.gz"
else
    echo "[SKIP] Wolumen n8n nie znaleziony"
fi

# Cleanup old backups (keep last 7)
echo ""
echo "Czyszczenie starych backupów (>7 dni)..."
find "$BACKUP_DIR" -name "*.db" -mtime +7 -delete 2>/dev/null || true
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +7 -delete 2>/dev/null || true

echo ""
echo "=== Backup zakończony ==="
ls -lh "$BACKUP_DIR"/ | tail -10
