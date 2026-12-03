/* ============================================================================
 * AnkiTI Limeira 2026 — App PWA de Flashcards estilo Anki + SQLite WebAssembly
 * ============================================================================ */

const IDB_NAME = 'ankiti_limeira_sqlite_v1';
const IDB_STORE = 'sqlite_files';
const IDB_KEY = 'estudos.sqlite';

const state = {
  SQL: null,
  db: null,
  questions: [],
  qMap: new Map(),
  filterType: 'all', // all | mcq | open
  filterLevel: 'all',
  filterSim: 'all',
  localServerSync: false,
  lastSavedAt: null,
  deferredInstallPrompt: null,
  // Active study session
  session: {
    active: false,
    mode: 'anki', // anki | weak | mock | topic | filtered
    modeLabel: 'Modo Anki Inteligente',
    queue: [],
    currentIndex: 0,
    answeredCount: 0,
    correctCount: 0,
    wrongCount: 0,
    requeuedCount: 0,
    cardStartTime: 0,
    selectedOption: null,
    revealed: false,
    timerInterval: null,
    mockRemainingSec: 0,
    isMock: false,
    sessionDbId: null
  }
};

// -------------------- IndexedDB Persistence for SQLite binary --------------------
function openIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetDbBytes() {
  const idb = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSaveDbBytes(uint8) {
  const idb = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(uint8, IDB_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// -------------------- Helpers --------------------
function $(id) { return document.getElementById(id); }

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg, duration = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), duration);
}

function nowIso() {
  return new Date().toISOString();
}

function addDaysIso(days) {
  return new Date(Date.now() + days * 86400 * 1000).toISOString();
}

function formatTimeMMSS(totalSec) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatTimeHHMMSS(totalSec) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function uint8ToBase64(u8) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    binary += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUint8(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

function topicImageFor(discipline) {
  if (discipline === 'Língua Portuguesa') return './assets/img/topic-portugues.jpg';
  if (discipline === 'Matemática e Raciocínio Lógico') return './assets/img/topic-matematica.jpg';
  return './assets/img/topic-ti.jpg';
}

function diffBadgeHtml(diff) {
  if (diff === 'facil') return '<span class="badge badge-green">🟢 Fácil</span>';
  if (diff === 'dificil') return '<span class="badge badge-red">🔴 Difícil / Pegadinha</span>';
  return '<span class="badge badge-amber">🟡 Médio</span>';
}

// -------------------- SQLite Query Helpers --------------------
function sqlAll(query, params = []) {
  const stmt = state.db.prepare(query);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function sqlOne(query, params = []) {
  const rows = sqlAll(query, params);
  return rows.length ? rows[0] : null;
}

async function persistDatabase(silent = true) {
  const bytes = state.db.export();
  await idbSaveDbBytes(bytes);
  state.lastSavedAt = new Date();

  if (state.localServerSync) {
    try {
      const resp = await fetch('/api/sync-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: bytes
      });
      if (!resp.ok) console.warn('Falha ao sincronizar com server.py local');
    } catch (e) {
      console.warn('Sync local indisponivel:', e);
    }
  }
  updateDbPanelMeta(bytes.length);
  if (!silent) showToast('💾 Banco estudos.sqlite salvo!');
}

// -------------------- Bootstrap App --------------------
async function initApp() {
  // Theme restore
  if (localStorage.getItem('ankiti_theme') === 'light') {
    document.body.classList.add('light');
    $('btnTheme').textContent = '🌙 Tema';
  }

  // Register Service Worker for Offline PWA
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW:', e));
  }

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    $('btnInstallTop').classList.remove('hidden');
  });

  // Check if local server.py is running
  try {
    const ping = await fetch('/api/ping', { cache: 'no-store' });
    if (ping.ok) {
      state.localServerSync = true;
    }
  } catch (_) {
    state.localServerSync = false;
  }

  // Load questions JSON
  const qResp = await fetch('./data/questions.json');
  state.questions = await qResp.json();
  state.questions.forEach((q) => state.qMap.set(q.id, q));

  // Update level counts on chips
  $('cntFacil').textContent = state.questions.filter((q) => q.difficulty === 'facil').length;
  $('cntMedio').textContent = state.questions.filter((q) => q.difficulty === 'medio').length;
  $('cntDificil').textContent = state.questions.filter((q) => q.difficulty === 'dificil').length;

  // Initialize SQL.js WebAssembly offline
  state.SQL = await initSqlJs({
    locateFile: (file) => `./vendor/${file}`
  });

  // Load SQLite DB from IndexedDB or fallback to repository db/estudos.sqlite
  let dbBytes = await idbGetDbBytes();
  if (!dbBytes) {
    const dbResp = await fetch('./db/estudos.sqlite');
    const buf = await dbResp.arrayBuffer();
    dbBytes = new Uint8Array(buf);
    await idbSaveDbBytes(dbBytes);
  }
  state.db = new state.SQL.Database(dbBytes);
  await ensureDbUpgraded();

  // Restore GitHub sync settings (token stored locally only)
  const savedCfg = JSON.parse(localStorage.getItem('ankiti_gh_cfg') || '{}');
  if (savedCfg.repo) $('ghRepo').value = savedCfg.repo;
  if (savedCfg.branch) $('ghBranch').value = savedCfg.branch;
  if (savedCfg.token) $('ghToken').value = savedCfg.token;

  bindEvents();
  updateCountdown();
  setInterval(updateCountdown, 60000);
  refreshAllViews();
  updateDbPanelMeta(dbBytes.length);
}

async function ensureDbUpgraded() {
  // Auto-migra bancos v1 (150 questoes) ja salvos no celular sem perder nenhum progresso!
  const cols = sqlAll(`PRAGMA table_info(questions)`).map((c) => c.name);
  let changed = false;
  if (!cols.includes('qtype')) {
    state.db.run(`ALTER TABLE questions ADD COLUMN qtype TEXT NOT NULL DEFAULT 'mcq'`);
    changed = true;
  }
  const existingCount = sqlOne(`SELECT COUNT(*) AS c FROM questions`).c;
  if (existingCount < state.questions.length) {
    for (const q of state.questions) {
      const preview = (q.prompt || '').replace(/\n/g, ' ').slice(0, 140);
      state.db.run(
        `INSERT OR IGNORE INTO questions
         (id, code, simulado, discipline, category, subtopic, difficulty, edital_weight, answer, prompt_preview, qtype)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [q.id, q.code, q.simulado, q.discipline, q.category, q.subtopic, q.difficulty, q.edital_weight, String(q.answer).slice(0, 200), preview, q.qtype || 'mcq']
      );
      state.db.run(`INSERT OR IGNORE INTO srs_state (question_id) VALUES (?)`, [q.id]);
    }
    state.db.run(`INSERT OR REPLACE INTO app_meta(key, value) VALUES ('total_questions', ?)`, [String(state.questions.length)]);
    state.db.run(`INSERT OR REPLACE INTO app_meta(key, value) VALUES ('schema_version', '1.1.0')`);
    changed = true;
  }
  if (changed) {
    await persistDatabase(true);
  }
}

function updateCountdown() {
  const examDate = new Date('2026-12-13T09:00:00-03:00');
  const diffMs = examDate.getTime() - Date.now();
  const badge = $('countdownBadge');
  if (diffMs <= 0) {
    badge.textContent = '🎯 Dia da Prova — Boa sorte em Limeira!';
    return;
  }
  const days = Math.floor(diffMs / 86400000);
  const hrs = Math.floor((diffMs % 86400000) / 3600000);
  badge.textContent = `⏳ Faltam ${days}d ${hrs}h para a prova (13/12 09h)`;
}

// -------------------- Navigation --------------------
function switchView(viewName) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  $(`view-${viewName}`).classList.add('active');

  document.querySelectorAll('.nav-pill, .bnav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  if (viewName === 'home') refreshDashboard();
  if (viewName === 'reports') refreshReports();
  if (viewName === 'database') {
    updateDbPanelMeta(state.db.export().length);
    runSqlConsoleQuery();
  }
  if (viewName === 'study' && !state.session.active) {
    startAnkiSession('anki');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function refreshAllViews() {
  refreshDashboard();
  refreshReports();
}

// -------------------- Dashboard --------------------
function refreshDashboard() {
  const now = nowIso();
  const dueRow = sqlOne(
    `SELECT COUNT(*) AS cnt FROM srs_state WHERE status = 'new' OR due_at IS NULL OR due_at <= ?`,
    [now]
  );
  const stats = sqlOne(
    `SELECT
      SUM(total_attempts) AS att,
      SUM(total_correct) AS cor,
      SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END) AS mastered,
      SUM(CASE WHEN total_wrong > 0 OR lapses > 0 THEN 1 ELSE 0 END) AS critical
     FROM srs_state`
  );

  const att = stats.att || 0;
  const cor = stats.cor || 0;
  const acc = att > 0 ? Math.round((100 * cor) / att) : 0;

  $('kpiDue').textContent = dueRow ? dueRow.cnt : state.questions.length;
  $('kpiAcc').textContent = `${acc}%`;
  $('kpiAccSub').textContent = `${att} resposta(s) no SQLite`;
  $('kpiMastered').textContent = `${stats.mastered || 0} / ${state.questions.length}`;
  $('kpiCritical').textContent = stats.critical || 0;

  // Deck progress by discipline
  const discs = sqlAll(`SELECT * FROM v_discipline_summary`);
  const dMap = new Map(discs.map((d) => [d.discipline, d]));

  const updateDeck = (discName, metaId, progId) => {
    const d = dMap.get(discName);
    if (!d) return;
    const studied = d.studied_questions || 0;
    const total = d.total_questions || 1;
    const pct = Math.round((100 * studied) / total);
    $(progId).style.width = `${pct}%`;
    $(metaId).textContent = `${studied}/${total} estudadas • Acerto: ${d.accuracy_pct || 0}% • Dominadas: ${d.mastered_questions || 0}`;
  };

  updateDeck('Conhecimentos Específicos', 'deckMetaTI', 'deckProgTI');
  updateDeck('Língua Portuguesa', 'deckMetaPort', 'deckProgPort');
  updateDeck('Matemática e Raciocínio Lógico', 'deckMetaMat', 'deckProgMat');
}

// -------------------- Anki SM-2 Queue Builder --------------------
function buildQueue(mode, extra = {}) {
  const now = nowIso();
  let rows = [];

  if (mode === 'weak') {
    rows = sqlAll(
      `SELECT q.id, s.lapses, s.total_wrong, s.ease_factor
       FROM questions q
       JOIN srs_state s ON s.question_id = q.id
       WHERE s.total_wrong > 0 OR s.lapses > 0 OR s.ease_factor < 2.35
       ORDER BY s.lapses DESC, s.total_wrong DESC, s.ease_factor ASC
       LIMIT 30`
    );
    if (!rows.length) {
      showToast('Você ainda não tem falhas registradas! Iniciando revisão Anki com questões difíceis.');
      rows = sqlAll(
        `SELECT id FROM questions WHERE difficulty = 'dificil' ORDER BY RANDOM() LIMIT 20`
      );
    }
  } else if (mode === 'topic' && extra.category) {
    rows = sqlAll(
      `SELECT q.id
       FROM questions q
       JOIN srs_state s ON s.question_id = q.id
       WHERE q.category = ?
       ORDER BY (s.lapses * 3 + s.total_wrong * 2) DESC, CASE WHEN s.status = 'new' THEN 1 ELSE 0 END DESC, q.id ASC`,
      [extra.category]
    );
  } else if (mode === 'open_portugues') {
    const clauses = [`q.qtype = 'open'`, `q.discipline = 'Língua Portuguesa'`];
    const params = [];
    if (state.filterLevel !== 'all') {
      clauses.push(`q.difficulty = ?`);
      params.push(state.filterLevel);
    }
    rows = sqlAll(
      `SELECT q.id
       FROM questions q
       JOIN srs_state s ON s.question_id = q.id
       WHERE ${clauses.join(' AND ')}
       ORDER BY
         CASE WHEN s.status = 'learning' THEN 0
              WHEN s.due_at IS NOT NULL AND s.due_at <= ? THEN 1
              WHEN s.status = 'new' THEN 2
              ELSE 3 END,
         s.lapses DESC, q.id ASC`,
      [...params, now]
    );
  } else if (mode === 'open') {
    const clauses = [`q.qtype = 'open'`];
    const params = [];
    if (state.filterLevel !== 'all') {
      clauses.push(`q.difficulty = ?`);
      params.push(state.filterLevel);
    }
    rows = sqlAll(
      `SELECT q.id
       FROM questions q
       JOIN srs_state s ON s.question_id = q.id
       WHERE ${clauses.join(' AND ')}
       ORDER BY
         CASE WHEN s.status = 'learning' THEN 0
              WHEN s.due_at IS NOT NULL AND s.due_at <= ? THEN 1
              WHEN s.status = 'new' THEN 2
              ELSE 3 END,
         s.lapses DESC, q.id ASC`,
      [...params, now]
    );
  } else if (mode === 'discipline' && extra.discipline) {
    let where = `WHERE q.discipline = ?`;
    const params = [extra.discipline];
    if (state.filterType !== 'all') {
      where += ` AND q.qtype = ?`;
      params.push(state.filterType);
    }
    if (state.filterLevel !== 'all') {
      where += ` AND q.difficulty = ?`;
      params.push(state.filterLevel);
    }
    rows = sqlAll(
      `SELECT q.id
       FROM questions q
       JOIN srs_state s ON s.question_id = q.id
       ${where}
       ORDER BY
         CASE WHEN s.status = 'learning' THEN 0
              WHEN s.due_at IS NOT NULL AND s.due_at <= ? THEN 1
              WHEN s.status = 'new' THEN 2
              ELSE 3 END,
         s.lapses DESC, q.id ASC`,
      [...params, now]
    );
  } else if (mode === 'mock') {
    // 50 questions exact Limeira exam distribution (10 Port + 10 Mat + 30 TI — always MCQ)
    const simNum = Number(state.filterSim);
    const simClause = state.filterSim !== 'all' && simNum >= 1 && simNum <= 3 ? `AND simulado = ${simNum}` : '';
    const p = sqlAll(`SELECT id FROM questions WHERE qtype = 'mcq' AND discipline = 'Língua Portuguesa' ${simClause} ORDER BY ${simClause ? 'id ASC' : 'RANDOM()'} LIMIT 10`);
    const m = sqlAll(`SELECT id FROM questions WHERE qtype = 'mcq' AND discipline = 'Matemática e Raciocínio Lógico' ${simClause} ORDER BY ${simClause ? 'id ASC' : 'RANDOM()'} LIMIT 10`);
    const t = sqlAll(`SELECT id FROM questions WHERE qtype = 'mcq' AND discipline = 'Conhecimentos Específicos' ${simClause} ORDER BY ${simClause ? 'id ASC' : 'RANDOM()'} LIMIT 30`);
    rows = [...p, ...m, ...t];
  } else {
    // Smart Anki queue: Learning -> Overdue/Due -> New (respecting format, level & simulado filters)
    const clauses = [];
    const params = [];
    if (state.filterType !== 'all') {
      clauses.push(`q.qtype = ?`);
      params.push(state.filterType);
    }
    if (state.filterLevel !== 'all') {
      clauses.push(`q.difficulty = ?`);
      params.push(state.filterLevel);
    }
    if (state.filterSim !== 'all') {
      clauses.push(`q.simulado = ?`);
      params.push(Number(state.filterSim));
    }
    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    rows = sqlAll(
      `SELECT q.id
       FROM questions q
       JOIN srs_state s ON s.question_id = q.id
       ${whereSql}
       ORDER BY
         CASE WHEN s.status = 'learning' THEN 0
              WHEN s.due_at IS NOT NULL AND s.due_at <= ? THEN 1
              WHEN s.status = 'new' THEN 2
              ELSE 3 END,
         s.lapses DESC,
         s.ease_factor ASC,
         q.id ASC
       LIMIT 30`,
      [...params, now]
    );
  }

  return rows.map((r) => r.id);
}

function startAnkiSession(mode, extra = {}) {
  clearInterval(state.session.timerInterval);
  const queue = buildQueue(mode, extra);
  if (!queue.length) {
    showToast('Nenhuma questão encontrada para esse filtro.');
    return;
  }

  let label = '⚡ Revisão Inteligente (Anki)';
  if (mode === 'open_portugues') label = '📘 Reforço Português — 42 Flashcards Abertos';
  if (mode === 'open') label = '🃏 Perguntas Abertas (Clique p/ Virar)';
  if (mode === 'weak') label = '🔥 Treino Intensivo de Falhas';
  if (mode === 'mock') label = `⏱️ Simulado 50q (${state.filterSim === 'all' || state.filterSim === '0' ? 'Aleatório' : 'Simulado 0' + state.filterSim})`;
  if (mode === 'topic') label = `🎯 Foco: ${extra.category}`;
  if (mode === 'discipline') label = `📚 ${extra.discipline}`;

  // Record session start in SQLite
  state.db.run(
    `INSERT INTO study_sessions (started_at, mode, cards_studied, correct_count) VALUES (?, ?, 0, 0)`,
    [nowIso(), label]
  );
  const sid = sqlOne(`SELECT last_insert_rowid() AS id`).id;

  state.session = {
    active: true,
    mode,
    modeLabel: label,
    queue,
    currentIndex: 0,
    answeredCount: 0,
    correctCount: 0,
    wrongCount: 0,
    requeuedCount: 0,
    cardStartTime: Date.now(),
    selectedOption: null,
    revealed: false,
    timerInterval: null,
    mockRemainingSec: mode === 'mock' ? 180 * 60 : 0,
    isMock: mode === 'mock',
    sessionDbId: sid
  };

  $('studyModeBadge').textContent = label;
  startSessionTimer();
  switchView('study');
  renderCurrentCard();
}

function startSessionTimer() {
  clearInterval(state.session.timerInterval);
  state.session.timerInterval = setInterval(() => {
    if (!state.session.active) return;
    if (state.session.isMock) {
      state.session.mockRemainingSec = Math.max(0, state.session.mockRemainingSec - 1);
      $('studyTimer').textContent = `⏱️ ${formatTimeHHMMSS(state.session.mockRemainingSec)}`;
      if (state.session.mockRemainingSec === 0) {
        finishSession();
      }
    } else {
      const elapsed = Math.floor((Date.now() - state.session.cardStartTime) / 1000);
      $('studyTimer').textContent = `⏱️ ${formatTimeMMSS(elapsed)}`;
    }
  }, 1000);
}

// -------------------- Render Flashcard --------------------
function previewIntervals(srs) {
  const ef = srs.ease_factor || 2.5;
  const iv = srs.interval_days || 0;
  const reps = srs.repetitions || 0;

  const goodDays = reps === 0 ? 1 : reps === 1 ? 3 : Math.max(2, Math.round(iv * ef));
  const easyDays = Math.max(3, Math.round(Math.max(1, iv) * ef * 1.35));
  return {
    again: 'Volta já (nesta sessão)',
    hard: iv < 1 ? '4 horas' : `${Math.max(1, Math.round(iv * 0.8))} dia(s)`,
    good: `${goodDays} dia(s)`,
    easy: `${easyDays} dia(s)`
  };
}

function renderCurrentCard() {
  const sess = state.session;
  if (sess.currentIndex >= sess.queue.length) {
    finishSession();
    return;
  }

  const qId = sess.queue[sess.currentIndex];
  const q = state.qMap.get(qId);
  const srs = sqlOne(`SELECT * FROM srs_state WHERE question_id = ?`, [qId]);

  sess.cardStartTime = Date.now();
  sess.selectedOption = null;
  sess.revealed = false;

  const pct = Math.round((sess.currentIndex / sess.queue.length) * 100);
  $('studyProgressFill').style.width = `${pct}%`;
  $('studyQueueInfo').textContent = `Carta ${sess.currentIndex + 1} de ${sess.queue.length}${sess.requeuedCount ? ` • 🔁 ${sess.requeuedCount} repetida(s)` : ''}`;

  const statusLabels = {
    new: '🆕 Nova',
    learning: '🔁 Em Fixação',
    review: '📅 Em Revisão',
    mastered: '⭐ Dominada'
  };

  if (q.qtype === 'open') {
    renderOpenFlashcard(q, srs, statusLabels);
    return;
  }

  const ctxHtml = q.context_text
    ? `<details class="context-box" open>
         <summary>📖 Texto de apoio: ${escapeHtml(q.context_title || 'Leia para responder')}</summary>
         <p>${escapeHtml(q.context_text).replace(/\n\n/g, '</p><p>')}</p>
       </details>`
    : '';

  const codeHtml = q.code_block
    ? `<pre class="code-block"><code>${escapeHtml(q.code_block)}</code></pre>`
    : '';

  const optsHtml = ['A', 'B', 'C', 'D', 'E']
    .map((letter) => `
      <button class="opt-btn" data-opt="${letter}">
        <span class="opt-letter">${letter}</span>
        <span>${escapeHtml(q.options[letter])}</span>
      </button>
    `)
    .join('');

  $('studyStage').innerHTML = `
    <article class="flashcard">
      <div class="card-banner">
        <img src="${topicImageFor(q.discipline)}" alt="${escapeHtml(q.discipline)}" />
        <div class="card-banner-content">
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <span class="badge badge-cyan">${q.code} • Simulado 0${q.simulado}</span>
            ${diffBadgeHtml(q.difficulty)}
            <span class="badge badge-purple">${escapeHtml(q.category)}</span>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <span class="badge badge-amber">${statusLabels[srs.status] || 'Nova'}</span>
            ${srs.lapses > 0 ? `<span class="badge badge-red">⚠ ${srs.lapses} erro(s)</span>` : ''}
          </div>
        </div>
      </div>

      <div class="card-body">
        <div class="muted" style="font-size:0.78rem; margin-bottom:8px;">
          ${escapeHtml(q.discipline)} › <strong>${escapeHtml(q.subtopic)}</strong>
        </div>
        ${ctxHtml}
        <p class="question-prompt">${escapeHtml(q.prompt)}</p>
        ${codeHtml}
        <div class="options-list" id="optionsList">${optsHtml}</div>
        <div id="answerRevealMount"></div>
      </div>
    </article>
  `;

  document.querySelectorAll('#optionsList .opt-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleOptionSelect(btn.dataset.opt));
  });
}

function renderOpenFlashcard(q, srs, statusLabels) {
  const prev = previewIntervals(srs);
  const diag = window.STUDY_DIAGRAMS && window.STUDY_DIAGRAMS[q.diagram_key];
  const diagHtml = diag
    ? `<div class="diagram-box">
         <div class="diagram-title">🧠 Esquema Visual de Memorização — ${escapeHtml(diag.title)}</div>
         ${diag.svg}
       </div>`
    : '';

  const bannerHtml = `
    <div class="card-banner">
      <img src="${topicImageFor(q.discipline)}" alt="${escapeHtml(q.discipline)}" />
      <div class="card-banner-content">
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          <span class="badge badge-purple">🃏 ${q.code} • Pergunta Aberta</span>
          ${diffBadgeHtml(q.difficulty)}
          <span class="badge badge-cyan">${escapeHtml(q.category)}</span>
        </div>
        <div style="display:flex; gap:6px; align-items:center;">
          <span class="badge badge-amber">${statusLabels[srs.status] || 'Nova'}</span>
          ${srs.lapses > 0 ? `<span class="badge badge-red">⚠ ${srs.lapses} erro(s)</span>` : ''}
        </div>
      </div>
    </div>
  `;

  $('studyStage').innerHTML = `
    <div class="flip-scene">
      <div class="flip-card" id="openFlipCard">
        <!-- FRENTE DO CARTÃO (CLICÁVEL PARA VIRAR) -->
        <article class="flip-face flip-front" id="openCardFront" role="button" tabindex="0" aria-label="Clique no cartão para virar e ver a resposta">
          ${bannerHtml}
          <div class="card-body">
            <div class="muted" style="font-size:0.78rem; margin-bottom:6px;">
              ${escapeHtml(q.discipline)} › <strong>${escapeHtml(q.subtopic)}</strong>
            </div>
            <p class="open-question-text">${escapeHtml(q.prompt)}</p>
            <textarea id="openDraftInput" class="open-draft-input" placeholder="Opcional: digite aqui sua resposta mental rápida antes de virar o cartão..."></textarea>
            <div class="tap-to-flip-bar">
              <span>👆 Clique ou toque em qualquer lugar do cartão para VIRAR e ver a resposta</span>
            </div>
          </div>
        </article>

        <!-- VERSO DO CARTÃO (RESPOSTA + EXPLICAÇÃO + ANKI) -->
        <article class="flip-face flip-back" id="openCardBack">
          ${bannerHtml}
          <div class="card-body">
            <div class="flip-back-bar" id="btnFlipBackToFront" title="Clique para voltar à pergunta">
              <span><strong>Pergunta:</strong> ${escapeHtml(q.prompt).slice(0, 95)}${q.prompt.length > 95 ? '...' : ''}</span>
              <span style="color:var(--primary-bright); font-weight:700; white-space:nowrap;">🔄 Ver frente</span>
            </div>

            <div id="userDraftEchoMount"></div>

            <div class="open-answer-box">
              <div style="font-size:0.76rem; text-transform:uppercase; letter-spacing:0.4px; color:var(--success); margin-bottom:5px; font-weight:800;">✅ Resposta-Chave (Memorize!)</div>
              ${escapeHtml(q.answer)}
            </div>

            <div class="explanation-box">
              <strong>Detalhamento:</strong><br/>${escapeHtml(q.explanation)}
            </div>

            <div class="tip-box">
              <strong>💡 Dica AVANÇASP:</strong> ${escapeHtml(q.tip)}
            </div>

            ${diagHtml}

            <div class="anki-prompt">Você acertou mentalmente? Avalie para agendar a repetição (Anki SM-2):</div>
            <div class="anki-grid">
              <button class="anki-btn anki-1" data-rate="1">1 • Errei / De novo<small>${prev.again}</small></button>
              <button class="anki-btn anki-2" data-rate="2">2 • Difícil<small>${prev.hard}</small></button>
              <button class="anki-btn anki-3" data-rate="3">3 • Bom<small>${prev.good}</small></button>
              <button class="anki-btn anki-4" data-rate="4">4 • Fácil<small>${prev.easy}</small></button>
            </div>
          </div>
        </article>
      </div>
    </div>
  `;

  const draftEl = $('openDraftInput');
  draftEl.addEventListener('click', (e) => e.stopPropagation());
  draftEl.addEventListener('keydown', (e) => e.stopPropagation());

  $('openCardFront').addEventListener('click', () => toggleOpenCardFlip(true));
  $('btnFlipBackToFront').addEventListener('click', () => toggleOpenCardFlip(false));

  document.querySelectorAll('#openCardBack .anki-btn').forEach((btn) => {
    btn.addEventListener('click', () => recordAnkiRating(Number(btn.dataset.rate)));
  });
}

function toggleOpenCardFlip(forceFlip) {
  const card = $('openFlipCard');
  if (!card) return;
  const shouldFlip = typeof forceFlip === 'boolean' ? forceFlip : !card.classList.contains('is-flipped');
  card.classList.toggle('is-flipped', shouldFlip);
  state.session.revealed = shouldFlip;

  if (shouldFlip) {
    const draftVal = ($('openDraftInput')?.value || '').trim();
    const mount = $('userDraftEchoMount');
    if (mount) {
      mount.innerHTML = draftVal
        ? `<div class="user-draft-echo"><strong>📝 Sua resposta anotada:</strong><br/>${escapeHtml(draftVal)}</div>`
        : '';
    }
    if (navigator.vibrate) navigator.vibrate(18);
  }
}

function handleOptionSelect(chosenLetter) {
  const sess = state.session;
  if (sess.revealed) return;
  sess.selectedOption = chosenLetter;
  revealCardAnswer(chosenLetter);
}

function revealCardAnswer(chosenLetter) {
  const sess = state.session;
  if (sess.revealed) return;
  sess.revealed = true;

  const qId = sess.queue[sess.currentIndex];
  const q = state.qMap.get(qId);
  const srs = sqlOne(`SELECT * FROM srs_state WHERE question_id = ?`, [qId]);
  const isCorrect = chosenLetter === q.answer;
  const isFlipOnly = !chosenLetter;

  // Highlight options
  document.querySelectorAll('#optionsList .opt-btn').forEach((btn) => {
    btn.disabled = true;
    const lt = btn.dataset.opt;
    if (lt === q.answer) btn.classList.add('correct');
    if (chosenLetter && lt === chosenLetter && !isCorrect) btn.classList.add('wrong');
  });

  // Subtle mobile haptic feedback
  if (navigator.vibrate) {
    navigator.vibrate(isFlipOnly ? 15 : isCorrect ? 25 : [35, 35, 35]);
  }

  let bannerClass = 'flip';
  let bannerText = `🔄 Flashcard Virado — Gabarito Oficial: Letra ${q.answer}`;
  if (!isFlipOnly) {
    if (isCorrect) {
      bannerClass = 'ok';
      bannerText = `✅ Acertou! Gabarito: ${q.answer}`;
    } else {
      bannerClass = 'err';
      bannerText = `❌ Você marcou ${chosenLetter} • Gabarito correto: ${q.answer}`;
    }
  }

  const diag = window.STUDY_DIAGRAMS && window.STUDY_DIAGRAMS[q.diagram_key];
  const diagHtml = diag
    ? `<div class="diagram-box">
         <div class="diagram-title">🧠 Esquema Visual de Memorização — ${escapeHtml(diag.title)}</div>
         ${diag.svg}
       </div>`
    : '';

  const prev = previewIntervals(srs);
  const suggestedHint = !isFlipOnly && !isCorrect
    ? 'Recomendado: clique em "1 — Errei / De novo" para esta questão voltar ainda nesta sessão!'
    : 'Avalie o quanto foi fácil lembrar (algoritmo Anki SM-2):';

  $('answerRevealMount').innerHTML = `
    <div class="answer-reveal">
      <div class="result-banner ${bannerClass}">
        <span>${bannerText}</span>
        <span style="font-size:0.78rem;">Ease: ${(srs.ease_factor || 2.5).toFixed(2)}</span>
      </div>

      <div class="explanation-box">
        <strong>Comentário Completo:</strong><br/>${escapeHtml(q.explanation)}
      </div>

      <div class="tip-box">
        <strong>💡 Dica AVANÇASP:</strong> ${escapeHtml(q.tip)}
      </div>

      ${diagHtml}

      <div class="anki-prompt">${suggestedHint}</div>
      <div class="anki-grid">
        <button class="anki-btn anki-1" data-rate="1">1 • Errei / De novo<small>${prev.again}</small></button>
        <button class="anki-btn anki-2" data-rate="2">2 • Difícil<small>${prev.hard}</small></button>
        <button class="anki-btn anki-3" data-rate="3">3 • Bom<small>${prev.good}</small></button>
        <button class="anki-btn anki-4" data-rate="4">4 • Fácil<small>${prev.easy}</small></button>
      </div>
    </div>
  `;

  document.querySelectorAll('.anki-btn').forEach((btn) => {
    btn.addEventListener('click', () => recordAnkiRating(Number(btn.dataset.rate)));
  });

  // Smooth scroll to reveal box on mobile
  $('answerRevealMount').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function recordAnkiRating(rating) {
  const sess = state.session;
  const qId = sess.queue[sess.currentIndex];
  const q = state.qMap.get(qId);
  const srs = sqlOne(`SELECT * FROM srs_state WHERE question_id = ?`, [qId]);

  const elapsedMs = Math.max(300, Date.now() - sess.cardStartTime);
  const isOpen = q.qtype === 'open';
  const selected = isOpen ? 'OPEN' : (sess.selectedOption || (rating >= 3 ? q.answer : 'FLIP'));
  const isCorrect = isOpen
    ? (rating >= 3 ? 1 : 0)
    : (sess.selectedOption ? (sess.selectedOption === q.answer ? 1 : 0) : (rating >= 3 ? 1 : 0));

  // SM-2 Spaced Repetition adapted for intense exam prep
  let ef = srs.ease_factor || 2.5;
  let reps = srs.repetitions || 0;
  let interval = srs.interval_days || 0;
  let lapses = srs.lapses || 0;
  let status = srs.status || 'new';

  if (rating === 1) {
    reps = 0;
    lapses += 1;
    interval = 0.003; // ~4 minutes
    ef = Math.max(1.3, ef - 0.25);
    status = 'learning';
  } else if (rating === 2) {
    if (!isCorrect) lapses += 1;
    interval = interval < 1 ? 0.17 : Math.max(1, Number((interval * 0.85).toFixed(1)));
    ef = Math.max(1.3, ef - 0.15);
    status = 'learning';
  } else if (rating === 3) {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.max(2, Math.round(interval * ef));
    status = reps >= 3 ? 'mastered' : 'review';
  } else {
    reps += 1;
    ef = Math.min(3.0, ef + 0.15);
    interval = Math.max(3, Math.round(Math.max(1, interval) * ef * 1.35));
    status = reps >= 2 ? 'mastered' : 'review';
  }

  const now = nowIso();
  const dueAt = addDaysIso(interval);

  // Save attempt + update srs_state in SQLite
  state.db.run(
    `INSERT INTO attempts (question_id, answered_at, selected_option, is_correct, anki_rating, response_time_ms, mode)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [qId, now, selected, isCorrect, rating, elapsedMs, sess.mode]
  );

  state.db.run(
    `UPDATE srs_state
     SET status = ?, ease_factor = ?, interval_days = ?, repetitions = ?, lapses = ?,
         due_at = ?, last_reviewed_at = ?, last_rating = ?,
         total_attempts = total_attempts + 1,
         total_correct = total_correct + ?,
         total_wrong = total_wrong + ?
     WHERE question_id = ?`,
    [status, ef, interval, reps, lapses, dueAt, now, rating, isCorrect, isCorrect ? 0 : 1, qId]
  );

  sess.answeredCount += 1;
  if (isCorrect) sess.correctCount += 1;
  else sess.wrongCount += 1;

  state.db.run(
    `UPDATE study_sessions SET cards_studied = ?, correct_count = ?, ended_at = ? WHERE id = ?`,
    [sess.answeredCount, sess.correctCount, now, sess.sessionDbId]
  );

  // Anki in-session repetition: if rated "1 (Again)" and NOT in mock exam mode, re-insert card 3 positions ahead!
  if (rating === 1 && !sess.isMock) {
    const insertPos = Math.min(sess.queue.length, sess.currentIndex + 3);
    sess.queue.splice(insertPos, 0, qId);
    sess.requeuedCount += 1;
    showToast(`🔁 ${q.code} agendada para repetir daqui a 2–3 cartas!`);
  } else if (rating === 2 && !sess.isMock && !isCorrect) {
    const insertPos = Math.min(sess.queue.length, sess.currentIndex + 5);
    sess.queue.splice(insertPos, 0, qId);
    sess.requeuedCount += 1;
    showToast(`🔁 ${q.code} marcada como Difícil — voltará em breve!`);
  }

  await persistDatabase(true);

  sess.currentIndex += 1;
  renderCurrentCard();
}

function finishSession() {
  const sess = state.session;
  clearInterval(sess.timerInterval);
  sess.active = false;
  $('studyProgressFill').style.width = '100%';

  const acc = sess.answeredCount ? Math.round((100 * sess.correctCount) / sess.answeredCount) : 0;
  const limeiraScore = sess.isMock ? (sess.correctCount * 0.2).toFixed(2) : null;
  const passedHtml = limeiraScore !== null
    ? `<p style="font-size:1.05rem; margin:8px 0;"><strong>Nota Oficial Simulada (Limeira): ${limeiraScore} / 10,00</strong> ${Number(limeiraScore) >= 5.0 ? '✅ HABILITADA (mín. 5,00)' : '⚠️ Abaixo do corte mínimo (5,00)'}</p>`
    : '';

  $('studyStage').innerHTML = `
    <div class="panel" style="text-align:center; padding:28px 18px;">
      <div style="font-size:2.6rem; margin-bottom:6px;">${acc >= 80 ? '🏆' : acc >= 60 ? '🎯' : '🔥'}</div>
      <h2 style="font-size:1.35rem;">Sessão Concluída e Gravada no SQLite!</h2>
      <p class="muted">${escapeHtml(sess.modeLabel)}</p>
      ${passedHtml}
      <div class="kpi-grid" style="margin:18px 0;">
        <div class="kpi"><div class="kpi-label">Respondidas</div><div class="kpi-value">${sess.answeredCount}</div></div>
        <div class="kpi"><div class="kpi-label">Acertos</div><div class="kpi-value" style="color:var(--success);">${sess.correctCount}</div></div>
        <div class="kpi"><div class="kpi-label">Erros</div><div class="kpi-value" style="color:var(--danger);">${sess.wrongCount}</div></div>
        <div class="kpi"><div class="kpi-label">Aproveitamento</div><div class="kpi-value" style="color:var(--primary-bright);">${acc}%</div></div>
      </div>
      <div class="cta-row" style="justify-content:center;">
        <button id="btnPostReports" class="btn btn-primary">📊 Ver Relatório do que Estudar</button>
        <button id="btnPostWeak" class="btn btn-danger">🔥 Repetir Minhas Falhas</button>
        <button id="btnPostHome" class="btn btn-surface">🏠 Voltar ao Início</button>
      </div>
    </div>
  `;

  $('btnPostReports').addEventListener('click', () => switchView('reports'));
  $('btnPostWeak').addEventListener('click', () => startAnkiSession('weak'));
  $('btnPostHome').addEventListener('click', () => switchView('home'));
  refreshAllViews();
}

// -------------------- Reports & Failure Analytics (Pure SQLite Views) --------------------
function refreshReports() {
  // 1. Priority Weak Topics
  const weakTopics = sqlAll(`SELECT * FROM v_weak_topics LIMIT 10`);
  if (!weakTopics.length) {
    $('reportPriorityList').innerHTML = `
      <p class="muted">Ainda não há tentativas suficientes para ranquear suas falhas. Responda algumas cartas na aba <strong>Estudar (Anki)</strong> e o SQLite calculará automaticamente exatamente o que você precisa reforçar primeiro!</p>
    `;
  } else {
    $('reportPriorityList').innerHTML = weakTopics
      .map((w, idx) => {
        const acc = w.accuracy_pct ?? 0;
        const badgeClass = acc < 60 ? 'badge-red' : acc < 80 ? 'badge-amber' : 'badge-green';
        const urgency = acc < 60 ? 'URGENTE' : acc < 80 ? 'REFORÇAR' : 'REVISAR';
        return `
          <div class="priority-item">
            <div class="priority-left">
              <div class="priority-title">#${idx + 1} ${escapeHtml(w.category)} <span class="badge ${badgeClass}">${urgency} • ${acc}%</span></div>
              <div class="priority-sub">${escapeHtml(w.discipline)} • ${w.attempts} tent. • ${w.wrong} erro(s) • ${w.lapses} lapse(s) Anki • Score de Prioridade: <strong>${w.priority_score}</strong></div>
              <div class="progress-bar"><div class="progress-fill" style="width:${acc}%; background:${acc < 60 ? '#ef4444' : acc < 80 ? '#f59e0b' : '#10b981'};"></div></div>
            </div>
            <button class="btn btn-primary btn-sm train-topic-btn" data-cat="${escapeHtml(w.category)}">⚡ Treinar Agora</button>
          </div>
        `;
      })
      .join('');

    document.querySelectorAll('.train-topic-btn').forEach((btn) => {
      btn.addEventListener('click', () => startAnkiSession('topic', { category: btn.dataset.cat }));
    });
  }

  // 2. By Discipline
  const discs = sqlAll(`SELECT * FROM v_discipline_summary`);
  $('reportByDiscipline').innerHTML = discs
    .map((d) => {
      const acc = d.accuracy_pct || 0;
      const color = acc >= 80 ? '#10b981' : acc >= 60 ? '#f59e0b' : '#ef4444';
      return `
        <div class="bar-row">
          <div class="bar-head">
            <span>${escapeHtml(d.discipline)}</span>
            <span>${acc}% (${d.total_correct || 0}/${d.total_attempts || 0})</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${acc}%; background:${color};"></div></div>
          <div class="muted" style="font-size:0.75rem;">Estudadas: ${d.studied_questions || 0}/${d.total_questions} • Dominadas: ${d.mastered_questions || 0}</div>
        </div>
      `;
    })
    .join('');

  // 3. By Difficulty
  const diffNames = { facil: '🟢 Nível Fácil', medio: '🟡 Nível Médio', dificil: '🔴 Difícil / Pegadinha' };
  const diffs = sqlAll(`SELECT * FROM v_difficulty_summary`);
  $('reportByDifficulty').innerHTML = diffs
    .map((d) => {
      const acc = d.accuracy_pct || 0;
      return `
        <div class="bar-row">
          <div class="bar-head">
            <span>${diffNames[d.difficulty] || d.difficulty}</span>
            <span>${acc}% (${d.correct || 0}/${d.attempts || 0})</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${acc}%;"></div></div>
          <div class="muted" style="font-size:0.75rem;">Total no banco: ${d.total_questions} questões</div>
        </div>
      `;
    })
    .join('');

  // 4. Heatmap of all 25 subtopics
  const cats = sqlAll(
    `SELECT q.category, q.discipline, COUNT(q.id) AS total,
            SUM(s.total_attempts) AS att, SUM(s.total_correct) AS cor, SUM(s.total_wrong) AS wrg
     FROM questions q
     JOIN srs_state s ON s.question_id = q.id
     GROUP BY q.category, q.discipline
     ORDER BY q.discipline, q.category`
  );
  $('reportHeatmap').innerHTML = cats
    .map((c) => {
      const att = c.att || 0;
      const acc = att > 0 ? Math.round((100 * (c.cor || 0)) / att) : null;
      let cls = 'heat-gray';
      if (acc !== null) cls = acc < 60 ? 'heat-red' : acc < 80 ? 'heat-amber' : 'heat-green';
      return `
        <div class="heat-cell ${cls}" data-cat="${escapeHtml(c.category)}">
          <div style="font-weight:700; font-size:0.83rem; margin-bottom:3px;">${escapeHtml(c.category)}</div>
          <div style="font-size:0.74rem; color:var(--text-muted);">${c.total}q • ${acc === null ? 'Não estudado' : `${acc}% (${c.cor}/${att})`}</div>
        </div>
      `;
    })
    .join('');

  document.querySelectorAll('#reportHeatmap .heat-cell').forEach((cell) => {
    cell.addEventListener('click', () => startAnkiSession('topic', { category: cell.dataset.cat }));
  });

  // 5. Critical Questions Table
  const crit = sqlAll(`SELECT * FROM v_critical_questions LIMIT 25`);
  if (!crit.length) {
    $('reportCriticalTable').innerHTML = `<p class="muted">Nenhuma questão crítica ainda. Continue praticando!</p>`;
  } else {
    $('reportCriticalTable').innerHTML = `
      <table class="data-table">
        <thead>
          <tr><th>Código</th><th>Subtópico</th><th>Nível</th><th>Erros</th><th>Lapses</th><th>Ease</th><th>Ação</th></tr>
        </thead>
        <tbody>
          ${crit.map((r) => `
            <tr>
              <td><strong>${r.code}</strong></td>
              <td>${escapeHtml(r.category)}</td>
              <td>${diffBadgeHtml(r.difficulty)}</td>
              <td style="color:var(--danger); font-weight:700;">${r.total_wrong}</td>
              <td>${r.lapses}</td>
              <td>${r.ease_factor}</td>
              <td><button class="btn btn-surface btn-sm review-one-btn" data-code="${r.code}">Revisar</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    document.querySelectorAll('.review-one-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = state.questions.find((x) => x.code === btn.dataset.code);
        if (q) {
          startAnkiSession('topic', { category: q.category });
        }
      });
    });
  }
}

function exportReportMarkdown() {
  const discs = sqlAll(`SELECT * FROM v_discipline_summary`);
  const weak = sqlAll(`SELECT * FROM v_weak_topics`);
  const crit = sqlAll(`SELECT * FROM v_critical_questions LIMIT 30`);
  const lines = [
    `# Relatório de Diagnóstico de Falhas — Limeira 2026 (AVANÇASP)`,
    `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
    ``,
    `## 1. Resumo por Disciplina`,
    `| Disciplina | Estudadas | Tentativas | Acertos | Erros | Acerto % |`,
    `|---|---|---|---|---|---|`,
    ...discs.map((d) => `| ${d.discipline} | ${d.studied_questions}/${d.total_questions} | ${d.total_attempts} | ${d.total_correct} | ${d.total_wrong} | ${d.accuracy_pct}% |`),
    ``,
    `## 2. O que Estudar Primeiro (Prioridade Máxima)`,
    `| # | Subtópico | Disciplina | Erros | Lapses Anki | Acerto % | Score |`,
    `|---|---|---|---|---|---|---|`,
    ...weak.map((w, i) => `| ${i + 1} | ${w.category} | ${w.discipline} | ${w.wrong} | ${w.lapses} | ${w.accuracy_pct}% | ${w.priority_score} |`),
    ``,
    `## 3. Questões Críticas para Revisão`,
    ...crit.map((c) => `- **${c.code}** (${c.category} • ${c.difficulty}): ${c.total_wrong} erro(s), ${c.lapses} lapse(s) — ${c.prompt_preview}...`)
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `relatorio_falhas_limeira_${new Date().toISOString().slice(0, 10)}.md`;
  a.click();
  showToast('📄 Relatório de falhas baixado (.md)!');
}

// -------------------- Database Panel, Export/Import & GitHub Sync --------------------
function updateDbPanelMeta(byteLen) {
  const cnt = sqlOne(`SELECT COUNT(*) AS c FROM attempts`).c;
  $('dbSizeKb').textContent = `${(byteLen / 1024).toFixed(1)} KB`;
  $('dbAttemptsCount').textContent = cnt;
  $('dbLastSaved').textContent = state.lastSavedAt ? state.lastSavedAt.toLocaleTimeString('pt-BR') : 'Pronto';
  $('dbSyncMode').textContent = state.localServerSync
    ? 'Auto-sync direto em db/estudos.sqlite (PC)'
    : 'Offline PWA (IndexedDB) + Export/GitHub';
}

function downloadSqliteFile() {
  const bytes = state.db.export();
  const blob = new Blob([bytes], { type: 'application/x-sqlite3' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'estudos.sqlite';
  a.click();
  showToast('⬇️ Arquivo estudos.sqlite baixado!');
}

async function importSqliteFile(file) {
  try {
    const buf = await file.arrayBuffer();
    const u8 = new Uint8Array(buf);
    const testDb = new state.SQL.Database(u8);
    // Validate schema
    testDb.exec(`SELECT COUNT(*) FROM questions; SELECT COUNT(*) FROM srs_state;`);
    state.db.close();
    state.db = testDb;
    await persistDatabase(false);
    refreshAllViews();
    showToast('✅ Banco SQLite importado com sucesso!');
  } catch (e) {
    showToast('❌ Arquivo inválido. Selecione um estudos.sqlite gerado por este app.');
    console.error(e);
  }
}

async function resetProgress() {
  if (!confirm('Tem certeza que deseja zerar todo o histórico de tentativas e revisão Anki?')) return;
  state.db.run(`DELETE FROM attempts; DELETE FROM study_sessions;`);
  state.db.run(`
    UPDATE srs_state
    SET status = 'new', ease_factor = 2.5, interval_days = 0.0,
        repetitions = 0, lapses = 0, due_at = NULL,
        last_reviewed_at = NULL, last_rating = NULL,
        total_attempts = 0, total_correct = 0, total_wrong = 0;
  `);
  await persistDatabase(false);
  refreshAllViews();
  showToast('🗑️ Progresso zerado com sucesso.');
}

function saveGithubCfg() {
  const cfg = {
    repo: $('ghRepo').value.trim(),
    branch: $('ghBranch').value.trim() || 'main',
    token: $('ghToken').value.trim()
  };
  localStorage.setItem('ankiti_gh_cfg', JSON.stringify(cfg));
  $('ghStatusMsg').textContent = 'Configuração salva apenas localmente neste dispositivo.';
  showToast('💾 Configuração do GitHub salva!');
}

async function pushSqliteToGithub() {
  const repo = $('ghRepo').value.trim();
  const branch = $('ghBranch').value.trim() || 'main';
  const token = $('ghToken').value.trim();
  if (!repo || !token) {
    $('ghStatusMsg').textContent = 'Informe o repositório (ex.: vitoriahellen/simulados) e um GitHub Personal Access Token.';
    return;
  }
  saveGithubCfg();
  const apiUrl = `https://api.github.com/repos/${repo}/contents/db/estudos.sqlite`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };

  try {
    $('ghStatusMsg').textContent = 'Consultando SHA atual de db/estudos.sqlite no GitHub...';
    let sha = undefined;
    const getResp = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getResp.ok) {
      const meta = await getResp.json();
      sha = meta.sha;
    }
    const bytes = state.db.export();
    const content = uint8ToBase64(bytes);
    const body = {
      message: `chore(db): atualizar estudos.sqlite (${new Date().toLocaleString('pt-BR')})`,
      content,
      branch,
      ...(sha ? { sha } : {})
    };
    $('ghStatusMsg').textContent = 'Enviando db/estudos.sqlite ao GitHub...';
    const putResp = await fetch(apiUrl, { method: 'PUT', headers, body: JSON.stringify(body) });
    if (!putResp.ok) {
      const errText = await putResp.text();
      throw new Error(`HTTP ${putResp.status}: ${errText.slice(0, 180)}`);
    }
    $('ghStatusMsg').textContent = `✅ Sincronizado com sucesso em ${repo} (${new Date().toLocaleTimeString('pt-BR')})!`;
    showToast('☁️ db/estudos.sqlite salvo no GitHub!');
  } catch (e) {
    $('ghStatusMsg').textContent = `❌ Erro ao sincronizar: ${e.message}`;
  }
}

async function pullSqliteFromGithub() {
  const repo = $('ghRepo').value.trim();
  const branch = $('ghBranch').value.trim() || 'main';
  const token = $('ghToken').value.trim();
  if (!repo) return;
  const apiUrl = `https://api.github.com/repos/${repo}/contents/db/estudos.sqlite?ref=${encodeURIComponent(branch)}`;
  const headers = { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  try {
    $('ghStatusMsg').textContent = 'Baixando db/estudos.sqlite do GitHub...';
    const resp = await fetch(apiUrl, { headers });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const u8 = base64ToUint8(data.content);
    const nextDb = new state.SQL.Database(u8);
    nextDb.exec(`SELECT COUNT(*) FROM questions;`);
    state.db.close();
    state.db = nextDb;
    await persistDatabase(true);
    refreshAllViews();
    $('ghStatusMsg').textContent = `✅ Banco puxado do GitHub em ${new Date().toLocaleTimeString('pt-BR')}!`;
    showToast('📥 db/estudos.sqlite atualizado do GitHub!');
  } catch (e) {
    $('ghStatusMsg').textContent = `❌ Erro ao puxar: ${e.message}`;
  }
}

function runSqlConsoleQuery() {
  const q = $('sqlInput').value.trim();
  if (!q) return;
  try {
    const res = state.db.exec(q);
    if (!res.length) {
      $('sqlOutput').innerHTML = `<p class="muted">Consulta executada sem linhas retornadas.</p>`;
      return;
    }
    const { columns, values } = res[0];
    $('sqlOutput').innerHTML = `
      <table class="data-table">
        <thead><tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
        <tbody>
          ${values.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    `;
  } catch (e) {
    $('sqlOutput').innerHTML = `<p style="color:var(--danger); font-weight:700;">Erro SQL: ${escapeHtml(e.message)}</p>`;
  }
}

// -------------------- Event Binding --------------------
function bindEvents() {
  // Navigation
  document.querySelectorAll('.nav-pill, .bnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // Theme
  $('btnTheme').addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light');
    localStorage.setItem('ankiti_theme', isLight ? 'light' : 'dark');
    $('btnTheme').textContent = isLight ? '🌙 Tema' : '☀️ Tema';
  });

  // PWA Install Button
  $('btnInstallTop').addEventListener('click', async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    const { outcome } = await state.deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') $('btnInstallTop').classList.add('hidden');
    state.deferredInstallPrompt = null;
  });

  // Dashboard buttons
  $('btnStartAnki').addEventListener('click', () => startAnkiSession('anki'));
  $('btnStartPortOpen').addEventListener('click', () => startAnkiSession('open_portugues'));
  $('btnStartOpen').addEventListener('click', () => startAnkiSession('open'));
  $('btnStartWeak').addEventListener('click', () => startAnkiSession('weak'));
  $('btnStartMock').addEventListener('click', () => startAnkiSession('mock'));
  $('btnStartFiltered').addEventListener('click', () => startAnkiSession('anki'));
  $('btnOpenReportsFromHome').addEventListener('click', () => switchView('reports'));

  // Filter chips
  document.querySelectorAll('#typeChips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#typeChips .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      state.filterType = chip.dataset.qtype;
    });
  });

  document.querySelectorAll('#levelChips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#levelChips .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      state.filterLevel = chip.dataset.level;
    });
  });

  document.querySelectorAll('#simChips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#simChips .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      state.filterSim = chip.dataset.sim;
    });
  });

  // Discipline visual cards
  document.querySelectorAll('.deck-card').forEach((card) => {
    card.addEventListener('click', () => startAnkiSession('discipline', { discipline: card.dataset.discipline }));
  });

  // Study controls
  $('btnFlipMode').addEventListener('click', () => {
    const qId = state.session.queue[state.session.currentIndex];
    const q = state.qMap.get(qId);
    if (q && q.qtype === 'open') {
      toggleOpenCardFlip();
    } else {
      revealCardAnswer(null);
    }
  });
  $('btnExitStudy').addEventListener('click', () => {
    clearInterval(state.session.timerInterval);
    state.session.active = false;
    switchView('home');
  });

  // Reports controls
  $('btnTrainTopWeak').addEventListener('click', () => startAnkiSession('weak'));
  $('btnExportReportMd').addEventListener('click', exportReportMarkdown);

  // Database & Sync controls
  $('btnDownloadSqlite').addEventListener('click', downloadSqliteFile);
  $('inputImportSqlite').addEventListener('change', (e) => {
    if (e.target.files[0]) importSqliteFile(e.target.files[0]);
    e.target.value = '';
  });
  $('btnResetDb').addEventListener('click', resetProgress);
  $('btnSaveGhCfg').addEventListener('click', saveGithubCfg);
  $('btnPushGithub').addEventListener('click', pushSqliteToGithub);
  $('btnPullGithub').addEventListener('click', pullSqliteFromGithub);

  // SQL Console
  $('btnRunSql').addEventListener('click', runSqlConsoleQuery);
  document.querySelectorAll('.sql-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('sqlInput').value = btn.dataset.sql;
      runSqlConsoleQuery();
    });
  });

  // Keyboard shortcuts on desktop (A-E to answer, Space to flip, 1-4 for Anki rating)
  document.addEventListener('keydown', (e) => {
    if (!$('view-study').classList.contains('active') || !state.session.active) return;
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    const key = e.key.toUpperCase();
    const qId = state.session.queue[state.session.currentIndex];
    const q = state.qMap.get(qId);
    if (!state.session.revealed) {
      if (q && q.qtype !== 'open' && ['A', 'B', 'C', 'D', 'E'].includes(key)) handleOptionSelect(key);
      if (e.code === 'Space') {
        e.preventDefault();
        if (q && q.qtype === 'open') toggleOpenCardFlip(true);
        else revealCardAnswer(null);
      }
    } else {
      if (e.code === 'Space' && q && q.qtype === 'open') {
        e.preventDefault();
        toggleOpenCardFlip(false);
      } else if (['1', '2', '3', '4'].includes(key)) {
        recordAnkiRating(Number(key));
      }
    }
  });
}

window.addEventListener('DOMContentLoaded', initApp);
