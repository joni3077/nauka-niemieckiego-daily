-- ============================================
-- SETUP USER — Domyslny uzytkownik
-- ============================================

INSERT OR IGNORE INTO user_settings (
    user_email,
    current_level,
    words_sent_count,
    b1_words_count,
    b2_words_count,
    c1_words_count,
    email_time,
    timezone
) VALUES (
    'Joni3077@gmail.com',
    'B1',
    0,
    0,
    0,
    0,
    '07:00',
    'Europe/Warsaw'
);
