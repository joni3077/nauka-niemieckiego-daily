-- ============================================
-- SCHEMA — Nauka Niemieckiego Daily
-- ============================================

PRAGMA foreign_keys = ON;

-- Slownik: wszystkie slowa niemieckie
CREATE TABLE IF NOT EXISTS vocabulary_words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word TEXT NOT NULL,
    translation TEXT NOT NULL,
    level TEXT NOT NULL CHECK (level IN ('B1', 'B2', 'C1')),
    category TEXT NOT NULL DEFAULT 'codzienne' CHECK (category IN ('potoczne', 'formalne', 'codzienne')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Historia wyslanych slow
CREATE TABLE IF NOT EXISTS sent_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word_id INTEGER NOT NULL,
    sent_date TEXT NOT NULL,
    level TEXT NOT NULL,
    webhook_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (word_id) REFERENCES vocabulary_words(id),
    UNIQUE(word_id, sent_date)
);

-- Ustawienia uzytkownika
CREATE TABLE IF NOT EXISTS user_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_email TEXT NOT NULL UNIQUE,
    current_level TEXT NOT NULL DEFAULT 'B1' CHECK (current_level IN ('B1', 'B2', 'C1')),
    words_sent_count INTEGER DEFAULT 0,
    b1_words_count INTEGER DEFAULT 0,
    b2_words_count INTEGER DEFAULT 0,
    c1_words_count INTEGER DEFAULT 0,
    email_time TEXT DEFAULT '07:00',
    timezone TEXT DEFAULT 'Europe/Warsaw',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Szczegoly slow (generowane przez OpenAI)
CREATE TABLE IF NOT EXISTS word_details (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word_id INTEGER NOT NULL,
    examples_json TEXT,
    declensions_json TEXT,
    explanation TEXT,
    generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (word_id) REFERENCES vocabulary_words(id)
);

-- Indeksy
CREATE INDEX IF NOT EXISTS idx_vocabulary_level ON vocabulary_words(level);
CREATE INDEX IF NOT EXISTS idx_sent_history_date ON sent_history(sent_date);
CREATE INDEX IF NOT EXISTS idx_sent_history_word ON sent_history(word_id);
CREATE INDEX IF NOT EXISTS idx_word_details_word ON word_details(word_id);
