-- ============================================
-- INIT — Wlacz klucze obce i zaladuj schemat
-- ============================================

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- Zaladuj schemat (CREATE IF NOT EXISTS)
.read /data/database/schema.sql

-- Zaladuj seed data jesli tabela jest pusta
.read /data/database/seed-data.sql

-- Zaladuj domyslnego uzytkownika
.read /data/database/setup-user.sql
