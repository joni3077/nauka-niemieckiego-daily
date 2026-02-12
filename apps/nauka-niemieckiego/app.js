/**
 * App.js — Nauka Niemieckiego Daily
 * Dynamic frontend fetching data from database-api
 *
 * URL params:
 *   ?word_id=X       → show specific word details
 *   ?word_id=X&date=Y → show word with date context
 *   (no params)       → dashboard view (today's word + stats)
 */

(function () {
  'use strict';

  // ---- Config ----
  // API base URL - in production nginx proxies /api/ to database-api:3000
  const API_BASE = window.location.origin + '/api';
  const APP_BASE = window.location.origin;

  // State
  let currentHistoryOffset = 0;
  const HISTORY_LIMIT = 10;

  // ---- Helpers ----
  function $(selector) { return document.querySelector(selector); }
  function $$(selector) { return document.querySelectorAll(selector); }

  function getURLParams() {
    const params = new URLSearchParams(window.location.search);
    return {
      word_id: params.get('word_id'),
      date: params.get('date')
    };
  }

  async function apiFetch(endpoint) {
    const res = await fetch(API_BASE + endpoint);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  }

  function showError(message) {
    const banner = $('#error-banner');
    const msg = $('#error-message');
    msg.textContent = message;
    banner.classList.remove('hidden');
  }

  function hideLoading() {
    const overlay = $('#loading-overlay');
    overlay.classList.add('fade-out');
    setTimeout(() => { overlay.style.display = 'none'; }, 400);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('pl-PL', {
        year: 'numeric', month: 'long', day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  }

  function formatDateShort(dateStr) {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('pl-PL', {
        year: 'numeric', month: '2-digit', day: '2-digit'
      });
    } catch {
      return dateStr;
    }
  }

  function buildAppLink(wordId, date) {
    let link = APP_BASE + '/?word_id=' + wordId;
    if (date) link += '&date=' + date;
    return link;
  }

  // ---- Render Functions ----

  function renderHeader(data) {
    const today = new Date().toLocaleDateString('pl-PL', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    $('#header-date').textContent = today;

    if (data.level || data.current_level) {
      const level = data.level || data.current_level;
      const badge = $('#header-level-badge');
      badge.textContent = 'Poziom: ' + level;
      badge.className = 'header-level-badge';
    }
  }

  function renderWord(data) {
    if (!data || !data.word) return;

    // German word
    $('#word-german').textContent = data.word;
    $('#word-polish').textContent = data.translation;

    // Level badge
    const levelBadge = $('#word-level-badge');
    levelBadge.textContent = data.level;
    levelBadge.className = 'level-badge level-' + data.level;

    // Short explanation
    const shortExpl = data.explanation
      ? (data.explanation.length > 120 ? data.explanation.substring(0, 120) + '...' : data.explanation)
      : '';
    $('#word-explanation-short').textContent = shortExpl;

    // Category tag
    if (data.category) {
      $('#word-category').textContent = data.category;
    }

    // Date
    if (data.sent_date) {
      $('#word-date').textContent = formatDate(data.sent_date);
    }

    // Detail link
    const detailLink = $('#word-detail-link');
    detailLink.href = buildAppLink(data.word_id, data.sent_date);
    detailLink.textContent = 'Szczegóły słówka';
  }

  function renderStats(stats) {
    if (!stats) return;

    $('#stat-total-sent').textContent = stats.words_sent_count || 0;
    $('#stat-b1').textContent = stats.b1_words_count || 0;
    $('#stat-b2').textContent = stats.b2_words_count || 0;
    $('#stat-c1').textContent = stats.c1_words_count || 0;

    // Progress
    const percent = stats.progress_percent || 0;
    $('#progress-percent').textContent = percent + '%';
    $('#progress-fill').style.width = percent + '%';

    const wordsLeft = stats.words_to_next_level || 0;
    const nextLevel = stats.current_level === 'B1' ? 'B2' : (stats.current_level === 'B2' ? 'C1' : 'MAX');
    if (nextLevel === 'MAX') {
      $('#progress-info').textContent = 'Osiągnąłeś najwyższy poziom!';
    } else {
      $('#progress-info').textContent = 'Jeszcze ' + wordsLeft + ' słówek do poziomu ' + nextLevel;
    }
  }

  function renderExamples(examples) {
    const list = $('#examples-list');
    list.innerHTML = '';

    if (!examples || examples.length === 0) {
      list.innerHTML = '<li class="examples-empty">Brak przykładów — wróć po wysłaniu słówka</li>';
      return;
    }

    examples.forEach((ex, i) => {
      const li = document.createElement('li');

      // Handle both string and object formats
      if (typeof ex === 'string') {
        li.innerHTML = '<span class="example-index">' + (i + 1) + '.</span> ' + escapeHtml(ex);
      } else if (ex.de || ex.german || ex.sentence) {
        const de = ex.de || ex.german || ex.sentence || '';
        const pl = ex.pl || ex.polish || ex.translation || '';
        li.innerHTML =
          '<span class="example-index">' + (i + 1) + '.</span>' +
          '<span class="example-de">' + escapeHtml(de) + '</span>' +
          (pl ? '<span class="example-pl">' + escapeHtml(pl) + '</span>' : '');
      } else {
        li.innerHTML = '<span class="example-index">' + (i + 1) + '.</span> ' + escapeHtml(JSON.stringify(ex));
      }

      list.appendChild(li);
    });
  }

  function renderDeclensions(declensions) {
    const tbody = $('#declensions-body');
    tbody.innerHTML = '';

    if (!declensions || Object.keys(declensions).length === 0) {
      tbody.innerHTML = '<tr><td colspan="2" class="empty-cell">Brak danych o odmianach</td></tr>';
      return;
    }

    const cases = ['Nominativ', 'Akkusativ', 'Dativ', 'Genitiv'];

    cases.forEach(c => {
      const value = declensions[c] || declensions[c.toLowerCase()] || '—';
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' + escapeHtml(c) + '</td>' +
        '<td>' + escapeHtml(value) + '</td>';
      tbody.appendChild(tr);
    });

    // Add any other keys not in standard cases
    Object.keys(declensions).forEach(key => {
      const normalized = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
      if (!cases.includes(normalized) && !cases.map(c => c.toLowerCase()).includes(key.toLowerCase())) {
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td>' + escapeHtml(key) + '</td>' +
          '<td>' + escapeHtml(declensions[key]) + '</td>';
        tbody.appendChild(tr);
      }
    });
  }

  function renderExplanation(explanation) {
    const el = $('#explanation-content');
    if (!explanation) {
      el.innerHTML = '<p class="empty-text">Brak wyjaśnienia — zostanie wygenerowane przy wysyłce</p>';
      return;
    }
    // Split by newlines and render as paragraphs
    const paragraphs = explanation.split('\n').filter(p => p.trim());
    el.innerHTML = paragraphs.map(p => '<p>' + escapeHtml(p) + '</p>').join('');
  }

  function renderEmailPreview(word, wordId, date) {
    if (!word) return;

    const appLink = buildAppLink(wordId, date || new Date().toISOString().split('T')[0]);

    $('#email-subject').textContent = '🇩🇪 Twoje słówko dnia: ' + word.word;
    $('#email-body').textContent = 'Dzisiejsze słówko: ' + word.word + ' → ' + word.translation +
      ' (poziom: ' + word.level + ')';
    const emailLink = $('#email-link');
    emailLink.href = appLink;
    emailLink.textContent = appLink;
  }

  function renderHistory(history, append) {
    const tbody = $('#history-body');

    if (!append) {
      tbody.innerHTML = '';
    }

    if (!history || history.length === 0) {
      if (!append) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Brak historii wysyłek</td></tr>';
      }
      // Hide load more button
      $('#history-load-more').style.display = 'none';
      return;
    }

    history.forEach(item => {
      const tr = document.createElement('tr');
      tr.onclick = () => {
        window.location.href = buildAppLink(item.word_id, item.sent_date);
      };
      tr.innerHTML =
        '<td>' + formatDateShort(item.sent_date) + '</td>' +
        '<td class="history-word">' + escapeHtml(item.word) + '</td>' +
        '<td>' + escapeHtml(item.translation) + '</td>' +
        '<td><span class="history-level history-level-' + item.level + '">' + item.level + '</span></td>';
      tbody.appendChild(tr);
    });
  }

  function renderSettings(settings) {
    if (!settings) return;
    $('#setting-email').textContent = settings.user_email || settings.email || '—';
    $('#setting-time').textContent = settings.email_time || '07:00';
    $('#setting-timezone').textContent = settings.timezone || 'Europe/Warsaw';
    $('#setting-level').textContent = settings.current_level || 'B1';
  }

  // ---- Utility ----
  function escapeHtml(str) {
    if (typeof str !== 'string') return String(str);
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return str.replace(/[&<>"']/g, m => map[m]);
  }

  // ---- Data Loading ----

  /**
   * Mode 1: Specific word view (?word_id=X)
   * Load word details and display everything
   */
  async function loadWordView(wordId, date) {
    try {
      // Fetch word details and stats in parallel
      const [wordData, stats, historyData] = await Promise.all([
        apiFetch('/word-details?word_id=' + wordId),
        apiFetch('/stats').catch(() => null),
        apiFetch('/history?limit=' + HISTORY_LIMIT).catch(() => ({ history: [] }))
      ]);

      renderHeader(wordData);
      renderWord(wordData);
      renderExamples(wordData.examples);
      renderDeclensions(wordData.declensions);
      renderExplanation(wordData.explanation);
      renderEmailPreview(wordData, wordId, date || wordData.sent_date);

      if (stats) {
        renderStats(stats);
        renderSettings(stats);
      }

      if (historyData.history) {
        renderHistory(historyData.history, false);
        currentHistoryOffset = historyData.history.length;
      }

    } catch (err) {
      console.error('[App] Error loading word view:', err);
      showError('Nie udało się załadować szczegółów słówka: ' + err.message);
    }
  }

  /**
   * Mode 2: Dashboard view (no params)
   * Load today's word + user settings + stats + history
   */
  async function loadDashboardView() {
    try {
      // Try to get today's word first
      let wordData = null;

      try {
        wordData = await apiFetch('/today');
      } catch (e) {
        // No word sent yet — that's OK
        console.log('[App] No word sent today, showing empty dashboard');
      }

      // Fetch stats and history in parallel
      const [stats, historyData] = await Promise.all([
        apiFetch('/stats').catch(() => null),
        apiFetch('/history?limit=' + HISTORY_LIMIT).catch(() => ({ history: [] }))
      ]);

      // Render header with user level
      if (stats) {
        renderHeader(stats);
        renderStats(stats);
        renderSettings(stats);
      } else {
        renderHeader({ level: 'B1' });
      }

      // Render word if available
      if (wordData) {
        renderWord(wordData);
        renderExamples(wordData.examples);
        renderDeclensions(wordData.declensions);
        renderExplanation(wordData.explanation);
        renderEmailPreview(wordData, wordData.word_id, wordData.sent_date);
      } else {
        // Show placeholder for word
        $('#word-german').textContent = '—';
        $('#word-polish').textContent = 'Czekam na pierwsze słówko...';
        $('#word-explanation-short').textContent = 'Workflow n8n wyśle pierwsze słówko o 7:00';
      }

      // Render history
      if (historyData.history) {
        renderHistory(historyData.history, false);
        currentHistoryOffset = historyData.history.length;
      }

    } catch (err) {
      console.error('[App] Error loading dashboard:', err);
      showError('Nie udało się załadować danych: ' + err.message);
    }
  }

  // ---- History pagination ----
  window.loadMoreHistory = async function () {
    try {
      const data = await apiFetch('/history?limit=' + HISTORY_LIMIT + '&offset=' + currentHistoryOffset);
      if (data.history && data.history.length > 0) {
        renderHistory(data.history, true);
        currentHistoryOffset += data.history.length;
      }
      if (!data.history || data.history.length < HISTORY_LIMIT) {
        $('#history-load-more').style.display = 'none';
      }
    } catch (err) {
      console.error('[App] Error loading history:', err);
    }
  };

  // ---- Init ----
  async function init() {
    const params = getURLParams();

    if (params.word_id) {
      // Mode 1: Specific word
      await loadWordView(params.word_id, params.date);
    } else {
      // Mode 2: Dashboard
      await loadDashboardView();
    }

    hideLoading();
  }

  // Start app when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
