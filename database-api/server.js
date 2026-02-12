/**
 * Database API — Nauka Niemieckiego Daily
 * Node.js HTTP server with better-sqlite3
 * Port: 3000
 */

const http = require('http');
const path = require('path');
const Database = require('better-sqlite3');
const url = require('url');

// ---- Config ----
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'database', 'nauka-niemieckiego.db');
const SCHEMA_PATH = process.env.SCHEMA_PATH || path.join(__dirname, '..', 'database', 'schema.sql');
const SEED_PATH = process.env.SEED_PATH || path.join(__dirname, '..', 'database', 'seed-data.sql');
const USER_PATH = process.env.USER_PATH || path.join(__dirname, '..', 'database', 'setup-user.sql');

// ---- Initialize Database ----
const fs = require('fs');

function initDatabase() {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Run schema
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schema);

  // Run seed data (only if vocabulary_words is empty)
  const count = db.prepare('SELECT COUNT(*) as cnt FROM vocabulary_words').get();
  if (count.cnt === 0) {
    const seed = fs.readFileSync(SEED_PATH, 'utf-8');
    db.exec(seed);
    console.log('[DB] Seed data loaded: 72 words');
  }

  // Setup default user (only if no users)
  const userCount = db.prepare('SELECT COUNT(*) as cnt FROM user_settings').get();
  if (userCount.cnt === 0) {
    const userSql = fs.readFileSync(USER_PATH, 'utf-8');
    db.exec(userSql);
    console.log('[DB] Default user created');
  }

  console.log(`[DB] Initialized at ${DB_PATH}`);
  return db;
}

const db = initDatabase();

// ---- Helpers ----
function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getQuery(reqUrl) {
  const parsed = url.parse(reqUrl, true);
  return { pathname: parsed.pathname, query: parsed.query };
}

// ---- Routes ----

// GET /health
function handleHealth(req, res) {
  const wordCount = db.prepare('SELECT COUNT(*) as cnt FROM vocabulary_words').get();
  const historyCount = db.prepare('SELECT COUNT(*) as cnt FROM sent_history').get();
  sendJSON(res, 200, {
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: {
      words: wordCount.cnt,
      history_entries: historyCount.cnt
    }
  });
}

// GET /api/user-settings?email=X
function handleGetUserSettings(req, res, query) {
  const email = query.email;
  if (!email) {
    // Return first user if no email specified
    const user = db.prepare('SELECT * FROM user_settings LIMIT 1').get();
    if (!user) return sendJSON(res, 404, { error: 'No user found' });
    return sendJSON(res, 200, user);
  }

  const user = db.prepare('SELECT * FROM user_settings WHERE user_email = ?').get(email);
  if (!user) return sendJSON(res, 404, { error: 'User not found' });
  sendJSON(res, 200, user);
}

// GET /api/select-word?level=B1
function handleSelectWord(req, res, query) {
  const level = query.level || 'B1';

  // Select a random word that hasn't been sent yet at the current level
  const word = db.prepare(`
    SELECT v.* FROM vocabulary_words v
    WHERE v.level = ?
      AND v.id NOT IN (SELECT word_id FROM sent_history)
    ORDER BY RANDOM()
    LIMIT 1
  `).get(level);

  if (!word) {
    // If all words at this level have been sent, pick any random unsent word
    const anyWord = db.prepare(`
      SELECT v.* FROM vocabulary_words v
      WHERE v.id NOT IN (SELECT word_id FROM sent_history)
      ORDER BY RANDOM()
      LIMIT 1
    `).get();

    if (!anyWord) {
      return sendJSON(res, 404, { error: 'All words have been sent' });
    }
    return sendJSON(res, 200, anyWord);
  }

  sendJSON(res, 200, word);
}

// GET /api/word-details?word_id=X
function handleGetWordDetails(req, res, query) {
  const wordId = parseInt(query.word_id);
  if (!wordId) return sendJSON(res, 400, { error: 'word_id is required' });

  const word = db.prepare('SELECT * FROM vocabulary_words WHERE id = ?').get(wordId);
  if (!word) return sendJSON(res, 404, { error: 'Word not found' });

  const details = db.prepare('SELECT * FROM word_details WHERE word_id = ?').get(wordId);

  // Get the sent_history entry for this word (if exists)
  const history = db.prepare('SELECT * FROM sent_history WHERE word_id = ? ORDER BY sent_date DESC LIMIT 1').get(wordId);

  // Parse JSON fields
  let examples = [];
  let declensions = {};
  let explanation = '';

  if (details) {
    try { examples = JSON.parse(details.examples_json || '[]'); } catch(e) { examples = []; }
    try { declensions = JSON.parse(details.declensions_json || '{}'); } catch(e) { declensions = {}; }
    explanation = details.explanation || '';
  }

  sendJSON(res, 200, {
    word: word.word,
    translation: word.translation,
    level: word.level,
    category: word.category,
    word_id: word.id,
    examples,
    declensions,
    explanation,
    sent_date: history ? history.sent_date : null,
    generated_at: details ? details.generated_at : null
  });
}

// GET /api/today — get today's word (latest from sent_history)
function handleToday(req, res) {
  const today = new Date().toISOString().split('T')[0];

  // Try to find today's word first
  let entry = db.prepare(`
    SELECT sh.*, v.word, v.translation, v.level, v.category
    FROM sent_history sh
    JOIN vocabulary_words v ON v.id = sh.word_id
    WHERE sh.sent_date = ?
    ORDER BY sh.created_at DESC
    LIMIT 1
  `).get(today);

  // If no word today, get the most recent one
  if (!entry) {
    entry = db.prepare(`
      SELECT sh.*, v.word, v.translation, v.level, v.category
      FROM sent_history sh
      JOIN vocabulary_words v ON v.id = sh.word_id
      ORDER BY sh.sent_date DESC
      LIMIT 1
    `).get();
  }

  if (!entry) {
    return sendJSON(res, 404, { error: 'No words sent yet' });
  }

  // Get details
  const details = db.prepare('SELECT * FROM word_details WHERE word_id = ?').get(entry.word_id);

  let examples = [];
  let declensions = {};
  let explanation = '';

  if (details) {
    try { examples = JSON.parse(details.examples_json || '[]'); } catch(e) { examples = []; }
    try { declensions = JSON.parse(details.declensions_json || '{}'); } catch(e) { declensions = {}; }
    explanation = details.explanation || '';
  }

  sendJSON(res, 200, {
    word: entry.word,
    translation: entry.translation,
    level: entry.level,
    category: entry.category,
    word_id: entry.word_id,
    sent_date: entry.sent_date,
    examples,
    declensions,
    explanation
  });
}

// GET /api/history?limit=10&offset=0
function handleGetHistory(req, res, query) {
  const limit = parseInt(query.limit) || 10;
  const offset = parseInt(query.offset) || 0;

  const history = db.prepare(`
    SELECT sh.id, sh.word_id, sh.sent_date, sh.level,
           v.word, v.translation, v.category
    FROM sent_history sh
    JOIN vocabulary_words v ON v.id = sh.word_id
    ORDER BY sh.sent_date DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);

  const total = db.prepare('SELECT COUNT(*) as cnt FROM sent_history').get();

  sendJSON(res, 200, {
    history,
    total: total.cnt,
    limit,
    offset
  });
}

// GET /api/stats?email=X — aggregated statistics
function handleGetStats(req, res, query) {
  const email = query.email;
  let user;

  if (email) {
    user = db.prepare('SELECT * FROM user_settings WHERE user_email = ?').get(email);
  } else {
    user = db.prepare('SELECT * FROM user_settings LIMIT 1').get();
  }

  if (!user) return sendJSON(res, 404, { error: 'User not found' });

  const totalWords = db.prepare('SELECT COUNT(*) as cnt FROM vocabulary_words').get();
  const sentWords = db.prepare('SELECT COUNT(*) as cnt FROM sent_history').get();

  // Level progress calculation
  const levelThreshold = 50;
  let currentLevelCount = 0;
  if (user.current_level === 'B1') currentLevelCount = user.b1_words_count;
  else if (user.current_level === 'B2') currentLevelCount = user.b2_words_count;
  else currentLevelCount = user.c1_words_count;

  const progressToNext = Math.min(100, Math.round((currentLevelCount / levelThreshold) * 100));
  const wordsToNextLevel = Math.max(0, levelThreshold - currentLevelCount);

  sendJSON(res, 200, {
    user_email: user.user_email,
    current_level: user.current_level,
    words_sent_count: user.words_sent_count,
    b1_words_count: user.b1_words_count,
    b2_words_count: user.b2_words_count,
    c1_words_count: user.c1_words_count,
    total_words_in_db: totalWords.cnt,
    total_sent: sentWords.cnt,
    progress_percent: progressToNext,
    words_to_next_level: wordsToNextLevel,
    email_time: user.email_time,
    timezone: user.timezone
  });
}

// POST /api/save-history {word_id, sent_date, level, webhook_url}
async function handleSaveHistory(req, res) {
  const body = await parseBody(req);
  const { word_id, sent_date, level, webhook_url } = body;

  if (!word_id || !sent_date || !level) {
    return sendJSON(res, 400, { error: 'word_id, sent_date, and level are required' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO sent_history (word_id, sent_date, level, webhook_url)
      VALUES (?, ?, ?, ?)
    `);
    const result = stmt.run(word_id, sent_date, level, webhook_url || null);
    sendJSON(res, 201, { success: true, id: result.lastInsertRowid });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      return sendJSON(res, 409, { error: 'Word already sent on this date' });
    }
    sendJSON(res, 500, { error: e.message });
  }
}

// POST /api/update-stats {email, words_sent_count, b1_words_count, ...}
async function handleUpdateStats(req, res) {
  const body = await parseBody(req);
  const { email, words_sent_count, b1_words_count, b2_words_count, c1_words_count, new_level } = body;

  if (!email) {
    return sendJSON(res, 400, { error: 'email is required' });
  }

  try {
    const updates = [];
    const params = [];

    if (words_sent_count !== undefined) { updates.push('words_sent_count = ?'); params.push(words_sent_count); }
    if (b1_words_count !== undefined) { updates.push('b1_words_count = ?'); params.push(b1_words_count); }
    if (b2_words_count !== undefined) { updates.push('b2_words_count = ?'); params.push(b2_words_count); }
    if (c1_words_count !== undefined) { updates.push('c1_words_count = ?'); params.push(c1_words_count); }
    if (new_level) { updates.push('current_level = ?'); params.push(new_level); }
    updates.push('updated_at = CURRENT_TIMESTAMP');

    params.push(email);

    const stmt = db.prepare(`UPDATE user_settings SET ${updates.join(', ')} WHERE user_email = ?`);
    const result = stmt.run(...params);

    if (result.changes === 0) {
      return sendJSON(res, 404, { error: 'User not found' });
    }

    sendJSON(res, 200, { success: true, changes: result.changes });
  } catch (e) {
    sendJSON(res, 500, { error: e.message });
  }
}

// POST /api/save-word-details {word_id, examples_json, declensions_json, explanation}
async function handleSaveWordDetails(req, res) {
  const body = await parseBody(req);
  const { word_id, examples_json, declensions_json, explanation } = body;

  if (!word_id) {
    return sendJSON(res, 400, { error: 'word_id is required' });
  }

  try {
    // Upsert: delete old and insert new
    db.prepare('DELETE FROM word_details WHERE word_id = ?').run(word_id);

    const stmt = db.prepare(`
      INSERT INTO word_details (word_id, examples_json, declensions_json, explanation)
      VALUES (?, ?, ?, ?)
    `);
    const examplesStr = typeof examples_json === 'string' ? examples_json : JSON.stringify(examples_json || []);
    const declensionsStr = typeof declensions_json === 'string' ? declensions_json : JSON.stringify(declensions_json || {});
    const result = stmt.run(word_id, examplesStr, declensionsStr, explanation || '');

    sendJSON(res, 201, { success: true, id: result.lastInsertRowid });
  } catch (e) {
    sendJSON(res, 500, { error: e.message });
  }
}

// ---- Router ----
async function handleRequest(req, res) {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const { pathname, query } = getQuery(req.url);

  try {
    // GET routes
    if (req.method === 'GET') {
      switch (pathname) {
        case '/health':
          return handleHealth(req, res);
        case '/api/user-settings':
          return handleGetUserSettings(req, res, query);
        case '/api/select-word':
          return handleSelectWord(req, res, query);
        case '/api/word-details':
          return handleGetWordDetails(req, res, query);
        case '/api/today':
          return handleToday(req, res);
        case '/api/history':
          return handleGetHistory(req, res, query);
        case '/api/stats':
          return handleGetStats(req, res, query);
      }
    }

    // POST routes
    if (req.method === 'POST') {
      switch (pathname) {
        case '/api/save-history':
          return await handleSaveHistory(req, res);
        case '/api/update-stats':
          return await handleUpdateStats(req, res);
        case '/api/save-word-details':
          return await handleSaveWordDetails(req, res);
      }
    }

    // 404
    sendJSON(res, 404, { error: 'Not found', path: pathname });
  } catch (e) {
    console.error('[ERROR]', e);
    sendJSON(res, 500, { error: 'Internal server error' });
  }
}

// ---- Start Server ----
const server = http.createServer(handleRequest);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[API] Nauka Niemieckiego Database API running on port ${PORT}`);
  console.log(`[API] Endpoints:`);
  console.log(`  GET  /health`);
  console.log(`  GET  /api/user-settings?email=X`);
  console.log(`  GET  /api/select-word?level=B1`);
  console.log(`  GET  /api/word-details?word_id=X`);
  console.log(`  GET  /api/today`);
  console.log(`  GET  /api/history?limit=10&offset=0`);
  console.log(`  GET  /api/stats?email=X`);
  console.log(`  POST /api/save-history`);
  console.log(`  POST /api/update-stats`);
  console.log(`  POST /api/save-word-details`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[API] Shutting down...');
  db.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('[API] Terminating...');
  db.close();
  process.exit(0);
});
