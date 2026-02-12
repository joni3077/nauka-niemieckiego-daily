# Nauka Niemieckiego — Daily

Codzienne słówko niemieckie na poziomie B1+ — aplikacja webowa z workflow n8n, bazą SQLite i frontendem vanilla JS.

## Architektura

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│    Nginx     │────▶│ Database API │────▶│    SQLite     │
│  (frontend   │     │  (Node.js)   │     │  (4 tabele)   │
│  + reverse   │     │  port 3000   │     └──────────────┘
│  proxy :80)  │     └──────────────┘
└─────────────┘              ▲
                             │
                    ┌──────────────┐
                    │     n8n      │──▶ OpenAI API
                    │  port 5678   │──▶ SMTP Email
                    └──────────────┘
```

## Struktura plików

```
nauka-niemieckiego/
├── apps/nauka-niemieckiego/     # Frontend (vanilla HTML/CSS/JS)
│   ├── index.html               # Layout (12-kolumnowy grid)
│   ├── styles.css               # Style (importuje design-tokens.css)
│   ├── app.js                   # Dynamiczny JS (fetch z API)
│   ├── design-tokens.css        # System tokenów designu
│   └── design-tokens.json       # Tokeny w JSON
├── database-api/                # Backend API
│   ├── server.js                # HTTP server (Node.js + better-sqlite3)
│   ├── package.json
│   └── Dockerfile
├── database/                    # Pliki bazy danych
│   ├── schema.sql               # Definicje 4 tabel
│   ├── seed-data.sql            # 72 słówka (24 per level)
│   ├── setup-user.sql           # Domyślny użytkownik
│   └── init.sql                 # Skrypt inicjalizacji
├── nginx/                       # Konfiguracja nginx
│   └── nginx.conf               # Reverse proxy + rate limiting
├── scripts/                     # Skrypty deploy
│   ├── deploy.sh                # Pełny deploy
│   ├── setup-https.sh           # Certbot + SSL
│   └── backup.sh                # Backup DB + n8n
├── nauka-niemieckiego-daily.json # n8n workflow (import)
├── docker-compose.yml           # Wszystkie serwisy
├── .env.example                 # Szablon zmiennych
├── .gitignore
└── README.md
```

## Szybki start (lokalnie)

### 1. Sklonuj i przygotuj

```bash
cd nauka-niemieckiego
cp .env.example .env
# Edytuj .env — na razie domyślne wartości wystarczą
```

### 2. Uruchom Docker Compose

```bash
docker compose up -d --build
```

### 3. Sprawdź

- Frontend: http://localhost
- API Health: http://localhost/health
- n8n: http://localhost:5678

### 4. Skonfiguruj n8n

1. Otwórz http://localhost:5678
2. Utwórz konto n8n (pierwsze uruchomienie)
3. Importuj workflow: `nauka-niemieckiego-daily.json`
4. Dodaj credentials:
   - **OpenAI**: Settings → Credentials → OpenAI → API Key
   - **SMTP**: Settings → Credentials → SMTP → host/port/user/pass
5. Aktywuj workflow

## Deploy na Mikr.us

### 1. Połącz się z serwerem

```bash
ssh user@naukaniemca.toadres.pl -p PORT
```

### 2. Zainstaluj Docker (jeśli brak)

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

### 3. Wgraj pliki

```bash
# Z lokalnej maszyny:
rsync -avz --exclude node_modules --exclude '*.db' \
  nauka-niemieckiego/ user@MIKRUS_IP:~/nauka-niemieckiego/ \
  -e "ssh -p PORT"
```

### 4. Konfiguracja

```bash
cd ~/nauka-niemieckiego
cp .env.example .env
nano .env   # Ustaw domenę, porty
```

### 5. Deploy

```bash
bash scripts/deploy.sh
```

### 6. HTTPS (opcjonalnie)

```bash
bash scripts/setup-https.sh naukaniemca.toadres.pl
```

## API Endpoints

| Metoda | Endpoint | Opis |
|--------|----------|------|
| GET | `/health` | Status API + statystyki DB |
| GET | `/api/user-settings?email=X` | Ustawienia użytkownika |
| GET | `/api/select-word?level=B1` | Losowe niewysłane słówko |
| GET | `/api/word-details?word_id=X` | Szczegóły słówka (z AI content) |
| GET | `/api/today` | Dzisiejsze/ostatnie słówko |
| GET | `/api/history?limit=10&offset=0` | Historia wysyłek |
| GET | `/api/stats?email=X` | Statystyki + progress |
| POST | `/api/save-history` | Zapis do historii |
| POST | `/api/update-stats` | Aktualizacja statystyk |
| POST | `/api/save-word-details` | Zapis AI-generated content |

## Workflow n8n (flow dnia)

```
07:00 Schedule Trigger
  → GET /api/user-settings
  → GET /api/select-word?level={current_level}
  → Check Word Exists?
    → YES → OpenAI gpt-4o-mini (generuje examples, declensions, explanation)
      → Prepare Payload (buduje app_url, webhook_url)
        → POST /api/save-word-details (zapis AI content)
        → POST /api/save-history (zapis do historii)
        → Prepare Email HTML (inline CSS email)
          → Send Email (SMTP)
            → Calculate Stats (level progression: B1→B2 po 50, B2→C1 po 50)
              → POST /api/update-stats
```

## Level Progression

- **B1** → **B2**: po wysłaniu 50 słówek na poziomie B1
- **B2** → **C1**: po wysłaniu 50 słówek na poziomie B2
- **C1**: poziom maksymalny

## Bezpieczeństwo

- n8n NIE jest eksponowany publicznie (port 5678 tylko lokalnie lub za VPN)
- Database API dostępny TYLKO przez nginx `/api/` proxy
- Rate limiting: 30 req/min (API), 60 req/min (frontend)
- Plik `.env` NIGDY nie jest commitowany (w .gitignore)
- CORS: `Access-Control-Allow-Origin: *` (do ograniczenia w produkcji)

## Backup

```bash
# Ręczny backup
bash scripts/backup.sh

# Automatyczny (cron — codziennie o 2:00)
crontab -e
0 2 * * * cd /home/user/nauka-niemieckiego && bash scripts/backup.sh ./backups
```

## Design Tokens

Cały frontend używa systemu tokenów z `design-tokens.css`:
- Dark theme (bg: #0f1624, panel: #1b2336)
- Accent: #7f5dff (fiolet), Cyan: #3fe0e0, Green: #26d7b5
- Font: "Segoe UI" / "Inter" / system-ui
- 12-column grid, max-width 1200px
- Responsive: 1024px (tablet), 700px (mobile)

## Technologie

- **Frontend**: Vanilla HTML/CSS/JS (zero frameworków)
- **Backend**: Node.js 22 + better-sqlite3
- **Baza danych**: SQLite 3
- **Workflow**: n8n (self-hosted)
- **AI**: OpenAI gpt-4o-mini
- **Email**: SMTP
- **Infra**: Docker Compose + Nginx
- **Serwer**: Mikr.us (VPS)
