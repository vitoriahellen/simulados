/* ============================================================================
 * AnkiTI Limeira 2026 — Soft-Indigo PWA + 300 Cartas (MCQ, Sim/Não, Abertas) + SQLite
 * ============================================================================ */

const IDB_NAME = 'ankiti_limeira_sqlite_v1';
const IDB_STORE = 'sqlite_files';
const IDB_KEY = 'estudos.sqlite';

const state = {
  SQL: null,
  db: null,
  questions: [],
  qMap: new Map(),
  filterType: 'all', // all | mcq | yesno | open
  filterLevel: 'all',
  filterSim: 'all',
  titleBonus: 0,
  lastRealProjection: null,
  localServerSync: false,
  lastSavedAt: null,
  deferredInstallPrompt: null,
  session: {
    active: false,
    mode: 'anki',
    modeLabel: 'Revisão Inteligente',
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

// -------------------- IndexedDB Persistence --------------------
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

function showToast(msg, duration = 2400) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), duration);
}

function nowIso() { return new Date().toISOString(); }
function addDaysIso(days) { return new Date(Date.now() + days * 86400 * 1000).toISOString(); }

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

function diffBadgeHtml(diff) {
  if (diff === 'facil') return '<span class="badge badge-green">Fácil</span>';
  if (diff === 'dificil') return '<span class="badge badge-red">Difícil</span>';
  return '<span class="badge badge-amber">Médio</span>';
}

function typeLabel(qtype) {
  if (qtype === 'yesno') return 'Sim ou Não';
  if (qtype === 'open') return 'Pergunta Aberta';
  return 'Múltipla Escolha';
}

// -------------------- SQLite Query Helpers --------------------
function sqlAll(query, params = []) {
  const stmt = state.db.prepare(query);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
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
      await fetch('/api/sync-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: bytes
      });
    } catch (_) {}
  }
  updateDbPanelMeta(bytes.length);
  if (!silent) showToast('💾 estudos.sqlite salvo!');
}

// -------------------- Bootstrap --------------------
async function initApp() {
  if (localStorage.getItem('ankiti_theme') === 'dark') {
    document.body.classList.add('dark');
    $('btnTheme').textContent = '☀️';
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    $('btnInstallTop').classList.remove('hidden');
  });

  try {
    const ping = await fetch('/api/ping', { cache: 'no-store' });
    if (ping.ok) state.localServerSync = true;
  } catch (_) {}

  const qResp = await fetch('./data/questions.json');
  state.questions = await qResp.json();
  state.questions.forEach((q) => state.qMap.set(q.id, q));

  $('cntFacil').textContent = state.questions.filter((q) => q.difficulty === 'facil').length;
  $('cntMedio').textContent = state.questions.filter((q) => q.difficulty === 'medio').length;
  $('cntDificil').textContent = state.questions.filter((q) => q.difficulty === 'dificil').length;

  state.SQL = await initSqlJs({ locateFile: (file) => `./vendor/${file}` });

  let dbBytes = await idbGetDbBytes();
  if (!dbBytes) {
    const dbResp = await fetch('./db/estudos.sqlite');
    dbBytes = new Uint8Array(await dbResp.arrayBuffer());
    await idbSaveDbBytes(dbBytes);
  }
  state.db = new state.SQL.Database(dbBytes);
  await ensureDbUpgraded();

  const savedCfg = JSON.parse(localStorage.getItem('ankiti_gh_cfg') || '{}');
  if (savedCfg.repo) $('ghRepo').value = savedCfg.repo;
  if (savedCfg.branch) $('ghBranch').value = savedCfg.branch;
  if (savedCfg.token) $('ghToken').value = savedCfg.token;

  bindEvents();
  updateCountdown();
  setInterval(updateCountdown, 60000);
  refreshAllViews();
  updateDbPanelMeta(state.db.export().length);
}

async function ensureDbUpgraded() {
  // Auto-migra bancos anteriores (150/210/240 cartas) para 300 cartas preservando 100% do historico!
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
    state.db.run(`INSERT OR REPLACE INTO app_meta(key, value) VALUES ('schema_version', '1.3.0')`);
    changed = true;
  }
  if (changed) await persistDatabase(true);
}

function updateCountdown() {
  const examDate = new Date('2026-12-13T09:00:00-03:00');
  const diffMs = examDate.getTime() - Date.now();
  const badge = $('countdownBadge');
  if (diffMs <= 0) {
    badge.textContent = '🎯 Dia da Prova — Boa sorte!';
    return;
  }
  const days = Math.floor(diffMs / 86400000);
  const hrs = Math.floor((diffMs % 86400000) / 3600000);
  badge.textContent = `⏳ Faltam ${days}d ${hrs}h • 13/12 às 09h`;
}

// -------------------- Navigation --------------------
function switchView(viewName) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  $(`view-${viewName}`).classList.add('active');
  document.body.classList.toggle('study-immersive', viewName === 'study');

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

// -------------------- Weekly Activity Pill Chart (Reference Visual!) --------------------
function renderWeeklyPillChart() {
  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const today = new Date();
  const days = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = d.toISOString().slice(0, 10);
    days.push({ key, label: dayNames[d.getDay()], isToday: offset === 0, total: 0, correct: 0 });
  }

  const rows = sqlAll(
    `SELECT substr(answered_at, 1, 10) AS day, COUNT(*) AS total, SUM(is_correct) AS correct
     FROM attempts
     WHERE answered_at >= ?
     GROUP BY day`,
    [days[0].key]
  );
  const map = new Map(rows.map((r) => [r.day, r]));
  let maxVal = 10;
  days.forEach((d) => {
    const r = map.get(d.key);
    if (r) {
      d.total = r.total || 0;
      d.correct = r.correct || 0;
      if (d.total > maxVal) maxVal = d.total;
    }
  });

  const todayCount = days[days.length - 1].total;
  $('weeklySummaryText').textContent = `${todayCount} carta${todayCount === 1 ? '' : 's'} hoje`;

  $('weeklyBars').innerHTML = days
    .map((d) => {
      const pct = d.total > 0 ? Math.max(24, Math.round((100 * d.total) / maxVal)) : 0;
      const acc = d.total > 0 ? (100 * d.correct) / d.total : 100;
      const cls = d.total === 0 ? 'empty' : acc < 65 ? 'warn' : '';
      return `
        <div class="w-col" title="${d.label}: ${d.total} respondidas (${d.correct} acertos)">
          <div class="w-pill-track">
            <div class="w-pill-fill ${cls}" style="height:${pct}%"></div>
          </div>
          <span class="w-day ${d.isToday ? 'today' : ''}">${d.label}</span>
        </div>
      `;
    })
    .join('');
}

// -------------------- Dashboard --------------------
function refreshDashboard() {
  renderWeeklyPillChart();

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
      SUM(CASE WHEN total_attempts > 0 THEN 1 ELSE 0 END) AS studied,
      SUM(CASE WHEN total_wrong > 0 OR lapses > 0 THEN 1 ELSE 0 END) AS critical
     FROM srs_state`
  );

  const totalQ = state.questions.length;
  const att = stats.att || 0;
  const cor = stats.cor || 0;
  const acc = att > 0 ? Math.round((100 * cor) / att) : 0;
  const studied = stats.studied || 0;
  const mastered = stats.mastered || 0;
  const critical = stats.critical || 0;
  const due = dueRow ? dueRow.cnt : totalQ;

  const proj = computeRealProjection();
  $('kpiProjScore').textContent = proj.totalScore.toFixed(2).replace('.', ',');
  $('kpiProjSub').textContent = proj.totalAttempts > 0
    ? `${proj.estHits.toFixed(1)}/50 • Ver simulador →`
    : 'Meta: 8,40+ / 10 →';
  $('kpiAcc').textContent = `${acc}%`;
  $('kpiAccSub').textContent = `${att} tentativa(s)`;
  $('kpiMastered').textContent = `${mastered} / ${totalQ}`;
  $('kpiDueSubHome').textContent = `${due} para revisar`;
  $('kpiCritical').textContent = critical;

  // Featured white continue card
  const fillPct = Math.max(8, Math.round((100 * studied) / totalQ));
  $('continueFillBg').style.width = `${fillPct}%`;
  $('continueSubText').textContent = `Anki SM-2 • ${studied}/${totalQ} vistas • ${due} pendentes hoje`;

  $('weakDeckBadge').textContent = `${critical} crítica${critical === 1 ? '' : 's'}`;
  $('weakDeckMeta').textContent = critical > 0
    ? 'Revisar agora os tópicos com mais erros'
    : 'Nenhuma falha ainda — comece a praticar!';

  // Discipline decks
  const discs = sqlAll(`SELECT * FROM v_discipline_summary`);
  const dMap = new Map(discs.map((d) => [d.discipline, d]));

  const updateDeck = (discName, metaId, badgeId) => {
    const d = dMap.get(discName);
    if (!d) return;
    $(metaId).textContent = `${d.studied_questions || 0}/${d.total_questions} vistas • Acerto: ${d.accuracy_pct || 0}% • Dominadas: ${d.mastered_questions || 0}`;
    $(badgeId).textContent = `${d.total_questions} cartas`;
  };
  updateDeck('Conhecimentos Específicos', 'deckMetaTI', 'deckBadgeTI');
  updateDeck('Língua Portuguesa', 'deckMetaPort', 'deckBadgePort');
  updateDeck('Matemática e Raciocínio Lógico', 'deckMetaMat', 'deckBadgeMat');
}

// -------------------- Queue Builder --------------------
function buildQueue(mode, extra = {}) {
  const now = nowIso();
  let rows = [];

  if (mode === 'weak') {
    rows = sqlAll(
      `SELECT q.id FROM questions q
       JOIN srs_state s ON s.question_id = q.id
       WHERE s.total_wrong > 0 OR s.lapses > 0 OR s.ease_factor < 2.35
       ORDER BY s.lapses DESC, s.total_wrong DESC, s.ease_factor ASC
       LIMIT 35`
    );
    if (!rows.length) {
      showToast('Ainda sem falhas! Iniciando deck com pegadinhas difíceis.');
      rows = sqlAll(`SELECT id FROM questions WHERE difficulty = 'dificil' ORDER BY RANDOM() LIMIT 20`);
    }
  } else if (mode === 'open_portugues') {
    const clauses = [`q.qtype = 'open'`, `q.discipline = 'Língua Portuguesa'`];
    const params = [];
    if (state.filterLevel !== 'all') { clauses.push(`q.difficulty = ?`); params.push(state.filterLevel); }
    rows = sqlAll(
      `SELECT q.id FROM questions q JOIN srs_state s ON s.question_id = q.id
       WHERE ${clauses.join(' AND ')}
       ORDER BY CASE WHEN s.status='learning' THEN 0 WHEN s.due_at IS NOT NULL AND s.due_at<=? THEN 1 WHEN s.status='new' THEN 2 ELSE 3 END, s.lapses DESC, q.id ASC`,
      [...params, now]
    );
  } else if (mode === 'yesno') {
    const clauses = [`q.qtype = 'yesno'`];
    const params = [];
    if (state.filterLevel !== 'all') { clauses.push(`q.difficulty = ?`); params.push(state.filterLevel); }
    rows = sqlAll(
      `SELECT q.id FROM questions q JOIN srs_state s ON s.question_id = q.id
       WHERE ${clauses.join(' AND ')}
       ORDER BY CASE WHEN s.status='learning' THEN 0 WHEN s.due_at IS NOT NULL AND s.due_at<=? THEN 1 WHEN s.status='new' THEN 2 ELSE 3 END, s.lapses DESC, q.id ASC`,
      [...params, now]
    );
  } else if (mode === 'open') {
    const clauses = [`q.qtype = 'open'`];
    const params = [];
    if (state.filterLevel !== 'all') { clauses.push(`q.difficulty = ?`); params.push(state.filterLevel); }
    rows = sqlAll(
      `SELECT q.id FROM questions q JOIN srs_state s ON s.question_id = q.id
       WHERE ${clauses.join(' AND ')}
       ORDER BY CASE WHEN s.status='learning' THEN 0 WHEN s.due_at IS NOT NULL AND s.due_at<=? THEN 1 WHEN s.status='new' THEN 2 ELSE 3 END, s.lapses DESC, q.id ASC`,
      [...params, now]
    );
  } else if (mode === 'topic' && extra.category) {
    rows = sqlAll(
      `SELECT q.id FROM questions q JOIN srs_state s ON s.question_id = q.id
       WHERE q.category = ?
       ORDER BY (s.lapses*3 + s.total_wrong*2) DESC, CASE WHEN s.status='new' THEN 1 ELSE 0 END DESC, q.id ASC`,
      [extra.category]
    );
  } else if (mode === 'discipline' && extra.discipline) {
    let where = `WHERE q.discipline = ?`;
    const params = [extra.discipline];
    if (state.filterType !== 'all') { where += ` AND q.qtype = ?`; params.push(state.filterType); }
    if (state.filterLevel !== 'all') { where += ` AND q.difficulty = ?`; params.push(state.filterLevel); }
    rows = sqlAll(
      `SELECT q.id FROM questions q JOIN srs_state s ON s.question_id = q.id
       ${where}
       ORDER BY CASE WHEN s.status='learning' THEN 0 WHEN s.due_at IS NOT NULL AND s.due_at<=? THEN 1 WHEN s.status='new' THEN 2 ELSE 3 END, s.lapses DESC, q.id ASC`,
      [...params, now]
    );
  } else if (mode === 'mock') {
    const simNum = Number(state.filterSim);
    const simClause = state.filterSim !== 'all' && simNum >= 1 && simNum <= 3 ? `AND simulado = ${simNum}` : '';
    const p = sqlAll(`SELECT id FROM questions WHERE qtype = 'mcq' AND discipline = 'Língua Portuguesa' ${simClause} ORDER BY ${simClause ? 'id ASC' : 'RANDOM()'} LIMIT 10`);
    const m = sqlAll(`SELECT id FROM questions WHERE qtype = 'mcq' AND discipline = 'Matemática e Raciocínio Lógico' ${simClause} ORDER BY ${simClause ? 'id ASC' : 'RANDOM()'} LIMIT 10`);
    const t = sqlAll(`SELECT id FROM questions WHERE qtype = 'mcq' AND discipline = 'Conhecimentos Específicos' ${simClause} ORDER BY ${simClause ? 'id ASC' : 'RANDOM()'} LIMIT 30`);
    rows = [...p, ...m, ...t];
  } else {
    const clauses = [];
    const params = [];
    if (state.filterType !== 'all') { clauses.push(`q.qtype = ?`); params.push(state.filterType); }
    if (state.filterLevel !== 'all') { clauses.push(`q.difficulty = ?`); params.push(state.filterLevel); }
    if (state.filterSim !== 'all') { clauses.push(`q.simulado = ?`); params.push(Number(state.filterSim)); }
    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    rows = sqlAll(
      `SELECT q.id FROM questions q JOIN srs_state s ON s.question_id = q.id
       ${whereSql}
       ORDER BY CASE WHEN s.status='learning' THEN 0 WHEN s.due_at IS NOT NULL AND s.due_at<=? THEN 1 WHEN s.status='new' THEN 2 ELSE 3 END, s.lapses DESC, s.ease_factor ASC, q.id ASC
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
    showToast('Nenhuma carta encontrada para esse filtro.');
    return;
  }

  let label = 'Revisão Anki';
  if (mode === 'open_portugues') label = 'Português Anti-Erro';
  if (mode === 'yesno') label = 'Sim ou Não';
  if (mode === 'open') label = 'Perguntas Abertas';
  if (mode === 'weak') label = 'Minhas Falhas';
  if (mode === 'mock') label = 'Simulado 50q';
  if (mode === 'topic') label = extra.category;
  if (mode === 'discipline') label = extra.discipline;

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
      $('studyTimer').textContent = formatTimeHHMMSS(state.session.mockRemainingSec);
      if (state.session.mockRemainingSec === 0) finishSession();
    } else {
      const elapsed = Math.floor((Date.now() - state.session.cardStartTime) / 1000);
      $('studyTimer').textContent = formatTimeMMSS(elapsed);
    }
  }, 1000);
}

// -------------------- Card Renderers (White Stacked Card over Royal Blue!) --------------------
function previewIntervals(srs) {
  const ef = srs.ease_factor || 2.5;
  const iv = srs.interval_days || 0;
  const reps = srs.repetitions || 0;
  const goodDays = reps === 0 ? 1 : reps === 1 ? 3 : Math.max(2, Math.round(iv * ef));
  const easyDays = Math.max(3, Math.round(Math.max(1, iv) * ef * 1.35));
  return {
    again: 'Volta já',
    hard: iv < 1 ? '4h' : `${Math.max(1, Math.round(iv * 0.8))}d`,
    good: `${goodDays}d`,
    easy: `${easyDays}d`
  };
}

function buildAnkiGridHtml(srs) {
  const prev = previewIntervals(srs);
  return `
    <div class="anki-prompt">Avalie sua memória (Anki SM-2):</div>
    <div class="anki-grid">
      <button class="anki-btn anki-1" data-rate="1">1 • Errei<small>${prev.again}</small></button>
      <button class="anki-btn anki-2" data-rate="2">2 • Difícil<small>${prev.hard}</small></button>
      <button class="anki-btn anki-3" data-rate="3">3 • Bom<small>${prev.good}</small></button>
      <button class="anki-btn anki-4" data-rate="4">4 • Fácil<small>${prev.easy}</small></button>
    </div>
  `;
}

function buildDiagramHtml(q) {
  const diag = window.STUDY_DIAGRAMS && window.STUDY_DIAGRAMS[q.diagram_key];
  if (!diag) return '';
  return `<div class="diagram-box"><div class="diagram-title">🧠 Esquema Visual — ${escapeHtml(diag.title)}</div>${diag.svg}</div>`;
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

  const pct = Math.max(4, Math.round(((sess.currentIndex + 1) / sess.queue.length) * 100));
  $('studyProgressFill').style.width = `${pct}%`;
  $('studyQueueInfo').textContent = `${sess.currentIndex + 1}/${sess.queue.length}`;

  if (q.qtype === 'yesno') return renderYesNoCard(q, srs);
  if (q.qtype === 'open') return renderOpenFlashcard(q, srs);
  return renderMcqCard(q, srs);
}

// 1) YES / NO CARD (With Split ✕ / ✓ Footer — Identical to Reference!)
function renderYesNoCard(q, srs) {
  $('studyStage').innerHTML = `
    <div class="card-stack">
      <article class="white-card">
        <div class="white-card-top">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <span class="badge badge-indigo">${q.code} • Sim ou Não</span>
            ${diffBadgeHtml(q.difficulty)}
          </div>
          ${srs.lapses > 0 ? `<span class="badge badge-red">⚠ ${srs.lapses}x</span>` : ''}
        </div>
        <div class="white-card-sub">${escapeHtml(q.discipline)} • ${escapeHtml(q.category)}</div>

        <div class="white-card-body">
          <div class="question-center-title">${escapeHtml(q.subtopic)}</div>
          <p class="question-center-text">${escapeHtml(q.prompt)}</p>
        </div>

        <div class="card-split-actions">
          <button class="split-btn btn-no" id="btnYnNo" data-yn="NAO">✕ NÃO</button>
          <button class="split-btn btn-yes" id="btnYnYes" data-yn="SIM">✓ SIM</button>
        </div>
      </article>
    </div>

    <div id="belowCardMount">
      <div class="glass-note-box" style="text-align:center; opacity:0.9;">
        Julgue a afirmação acima tocando em <strong>✕ NÃO</strong> ou <strong>✓ SIM</strong>.
      </div>
    </div>
  `;

  $('btnYnNo').addEventListener('click', () => handleYesNoSelect('NAO'));
  $('btnYnYes').addEventListener('click', () => handleYesNoSelect('SIM'));
}

function handleYesNoSelect(choice) {
  const sess = state.session;
  if (sess.revealed) return;
  sess.revealed = true;
  sess.selectedOption = choice;

  const q = state.qMap.get(sess.queue[sess.currentIndex]);
  const srs = sqlOne(`SELECT * FROM srs_state WHERE question_id = ?`, [q.id]);
  const isCorrect = choice === q.answer;

  const btnNo = $('btnYnNo');
  const btnYes = $('btnYnYes');
  btnNo.disabled = true;
  btnYes.disabled = true;

  if (q.answer === 'SIM') btnYes.classList.add('selected-ok');
  else btnNo.classList.add('selected-ok');
  if (!isCorrect) {
    (choice === 'SIM' ? btnYes : btnNo).classList.add('selected-err');
  }

  if (navigator.vibrate) navigator.vibrate(isCorrect ? 22 : [35, 30, 35]);

  const pillCls = isCorrect ? 'ok' : 'err';
  const pillTxt = isCorrect
    ? `✓ Acertou! Resposta: ${q.answer === 'SIM' ? 'SIM' : 'NÃO'}`
    : `✕ Errou! A resposta correta é ${q.answer === 'SIM' ? 'SIM' : 'NÃO'}`;

  $('belowCardMount').innerHTML = `
    <div class="glass-note-box">
      <div class="glass-status-pill ${pillCls}">${pillTxt}</div><br/>
      <strong>Por quê?</strong><br/>${escapeHtml(q.explanation)}
      <div class="glass-tip"><strong>💡 Dica AVANÇASP:</strong> ${escapeHtml(q.tip)}</div>
    </div>
    ${buildDiagramHtml(q)}
    ${buildAnkiGridHtml(srs)}
  `;

  document.querySelectorAll('.anki-btn').forEach((btn) => {
    btn.addEventListener('click', () => recordAnkiRating(Number(btn.dataset.rate)));
  });
}

// 2) OPEN FLASHCARD (3D Flip on Tap + Sentence Draft Pill below!)
function renderOpenFlashcard(q, srs) {
  $('studyStage').innerHTML = `
    <div class="card-stack">
      <div class="flip-scene">
        <div class="flip-card" id="openFlipCard">
          <!-- FRENTE -->
          <article class="white-card flip-face flip-front" id="openCardFront" role="button" tabindex="0">
            <div class="white-card-top">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <span class="badge badge-purple">${q.code} • Aberta</span>
                ${diffBadgeHtml(q.difficulty)}
              </div>
              <button type="button" class="card-mini-flip-btn" title="Virar cartão">🔄</button>
            </div>
            <div class="white-card-sub">${escapeHtml(q.discipline)} • ${escapeHtml(q.category)}</div>
            <div class="white-card-body">
              <div class="question-center-title">${escapeHtml(q.subtopic)}</div>
              <p class="question-center-text">${escapeHtml(q.prompt)}</p>
            </div>
            <div class="tap-flip-footer">👆 Toque no cartão para virar e ver a resposta</div>
          </article>

          <!-- VERSO -->
          <article class="white-card flip-face flip-back" id="openCardBack">
            <div class="white-card-top">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <span class="badge badge-green">✓ Resposta-Chave</span>
                <span class="badge badge-indigo">${q.code}</span>
              </div>
              <button type="button" class="card-mini-flip-btn" id="btnFlipBackToFront" title="Voltar para a pergunta">↩</button>
            </div>
            <div class="white-card-sub">${escapeHtml(q.subtopic)}</div>
            <div class="white-card-body">
              <div class="open-answer-clean">${escapeHtml(q.answer)}</div>
              <div id="userDraftEchoMount"></div>
            </div>
            <div class="card-split-actions">
              <button class="split-btn btn-no" id="btnOpenQuickFail">✕ Errei</button>
              <button class="split-btn btn-yes" id="btnOpenQuickPass">✓ Acertei</button>
            </div>
          </article>
        </div>
      </div>
    </div>

    <!-- Caixa de rascunho estilo "Write your sentence... ➤" na frente -->
    <div id="openFrontDraftBar">
      <div class="draft-pill-bar">
        <input id="openDraftInput" type="text" placeholder="Opcional: anote sua resposta mental e envie..." />
        <button id="btnDraftFlip" class="draft-send-btn" title="Virar cartão">➤</button>
      </div>
    </div>

    <!-- Explicação detalhada anti-erro + Diagrama + Anki (mostrado ao virar!) -->
    <div id="belowOpenMount" class="hidden">
      <div class="glass-note-box">
        <strong>Explicação para nunca mais errar:</strong><br/>${escapeHtml(q.explanation)}
        <div class="glass-tip"><strong>💡 Dica AVANÇASP:</strong> ${escapeHtml(q.tip)}</div>
      </div>
      ${buildDiagramHtml(q)}
      ${buildAnkiGridHtml(srs)}
    </div>
  `;

  $('openCardFront').addEventListener('click', () => toggleOpenCardFlip(true));
  $('btnFlipBackToFront').addEventListener('click', () => toggleOpenCardFlip(false));
  $('btnDraftFlip').addEventListener('click', () => toggleOpenCardFlip(true));
  $('openDraftInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); toggleOpenCardFlip(true); }
  });

  // Quick ✕ / ✓ inside flipped card (1 = Errei/De novo, 3 = Bom)
  $('btnOpenQuickFail').addEventListener('click', () => recordAnkiRating(1));
  $('btnOpenQuickPass').addEventListener('click', () => recordAnkiRating(3));

  document.querySelectorAll('#belowOpenMount .anki-btn').forEach((btn) => {
    btn.addEventListener('click', () => recordAnkiRating(Number(btn.dataset.rate)));
  });
}

function toggleOpenCardFlip(forceFlip) {
  const card = $('openFlipCard');
  if (!card) return;
  const shouldFlip = typeof forceFlip === 'boolean' ? forceFlip : !card.classList.contains('is-flipped');
  card.classList.toggle('is-flipped', shouldFlip);
  state.session.revealed = shouldFlip;

  $('openFrontDraftBar').classList.toggle('hidden', shouldFlip);
  $('belowOpenMount').classList.toggle('hidden', !shouldFlip);

  if (shouldFlip) {
    const draftVal = ($('openDraftInput')?.value || '').trim();
    const mount = $('userDraftEchoMount');
    if (mount) {
      mount.innerHTML = draftVal
        ? `<div style="background:#f5f3ff; border-radius:12px; padding:9px 12px; font-size:0.84rem; color:#4c1d95;"><strong>Sua anotação:</strong> ${escapeHtml(draftVal)}</div>`
        : '';
    }
    if (navigator.vibrate) navigator.vibrate(18);
  }
}

// 3) MULTIPLE CHOICE CARD (White Stacked Card + A-E Options + Glass Explanation Below!)
function renderMcqCard(q, srs) {
  const ctxHtml = q.context_text
    ? `<details class="context-box" open>
         <summary>📖 Texto de apoio: ${escapeHtml(q.context_title || 'Leia')}</summary>
         <p style="margin:6px 0 0 0;">${escapeHtml(q.context_text).replace(/\n\n/g, '</p><p>')}</p>
       </details>`
    : '';

  const codeHtml = q.code_block ? `<pre class="code-block"><code>${escapeHtml(q.code_block)}</code></pre>` : '';

  const optsHtml = ['A', 'B', 'C', 'D', 'E']
    .map((letter) => `
      <button class="opt-btn" data-opt="${letter}">
        <span class="opt-letter">${letter}</span>
        <span>${escapeHtml(q.options[letter])}</span>
      </button>
    `)
    .join('');

  $('studyStage').innerHTML = `
    <div class="card-stack">
      <article class="white-card">
        <div class="white-card-top">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <span class="badge badge-cyan">${q.code} • Simulado 0${q.simulado}</span>
            ${diffBadgeHtml(q.difficulty)}
          </div>
          <button type="button" class="card-mini-flip-btn" id="btnMcqReveal" title="Ver gabarito sem marcar">🔄</button>
        </div>
        <div class="white-card-sub">${escapeHtml(q.discipline)} • ${escapeHtml(q.subtopic)}</div>
        <div class="white-card-body">
          ${ctxHtml}
          <p class="question-left-text">${escapeHtml(q.prompt)}</p>
          ${codeHtml}
          <div class="options-list" id="optionsList">${optsHtml}</div>
        </div>
      </article>
    </div>

    <div id="belowCardMount"></div>
  `;

  document.querySelectorAll('#optionsList .opt-btn').forEach((btn) => {
    btn.addEventListener('click', () => revealMcqAnswer(btn.dataset.opt));
  });
  $('btnMcqReveal').addEventListener('click', () => revealMcqAnswer(null));
}

function revealMcqAnswer(chosenLetter) {
  const sess = state.session;
  if (sess.revealed) return;
  sess.revealed = true;
  sess.selectedOption = chosenLetter;

  const q = state.qMap.get(sess.queue[sess.currentIndex]);
  const srs = sqlOne(`SELECT * FROM srs_state WHERE question_id = ?`, [q.id]);
  const isCorrect = chosenLetter === q.answer;
  const isFlipOnly = !chosenLetter;

  document.querySelectorAll('#optionsList .opt-btn').forEach((btn) => {
    btn.disabled = true;
    const lt = btn.dataset.opt;
    if (lt === q.answer) btn.classList.add('correct');
    if (chosenLetter && lt === chosenLetter && !isCorrect) btn.classList.add('wrong');
  });

  if (navigator.vibrate) navigator.vibrate(isFlipOnly ? 15 : isCorrect ? 22 : [35, 30, 35]);

  const pillCls = isFlipOnly ? 'flip' : isCorrect ? 'ok' : 'err';
  const pillTxt = isFlipOnly
    ? `🔄 Gabarito Oficial: Letra ${q.answer}`
    : isCorrect
      ? `✓ Acertou! Gabarito: ${q.answer}`
      : `✕ Você marcou ${chosenLetter} • Correta: ${q.answer}`;

  $('belowCardMount').innerHTML = `
    <div class="glass-note-box">
      <div class="glass-status-pill ${pillCls}">${pillTxt}</div><br/>
      <strong>Comentário Completo:</strong><br/>${escapeHtml(q.explanation)}
      <div class="glass-tip"><strong>💡 Dica AVANÇASP:</strong> ${escapeHtml(q.tip)}</div>
    </div>
    ${buildDiagramHtml(q)}
    ${buildAnkiGridHtml(srs)}
  `;

  document.querySelectorAll('.anki-btn').forEach((btn) => {
    btn.addEventListener('click', () => recordAnkiRating(Number(btn.dataset.rate)));
  });

  $('belowCardMount').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// -------------------- Record Anki SM-2 Rating in SQLite --------------------
async function recordAnkiRating(rating) {
  const sess = state.session;
  const qId = sess.queue[sess.currentIndex];
  const q = state.qMap.get(qId);
  const srs = sqlOne(`SELECT * FROM srs_state WHERE question_id = ?`, [qId]);

  const elapsedMs = Math.max(300, Date.now() - sess.cardStartTime);
  let selected = sess.selectedOption;
  let isCorrect = 0;

  if (q.qtype === 'open') {
    selected = 'OPEN';
    isCorrect = rating >= 3 ? 1 : 0;
  } else if (q.qtype === 'yesno') {
    selected = sess.selectedOption || 'YN';
    isCorrect = sess.selectedOption === q.answer ? 1 : 0;
  } else {
    selected = sess.selectedOption || (rating >= 3 ? q.answer : 'FLIP');
    isCorrect = sess.selectedOption ? (sess.selectedOption === q.answer ? 1 : 0) : (rating >= 3 ? 1 : 0);
  }

  let ef = srs.ease_factor || 2.5;
  let reps = srs.repetitions || 0;
  let interval = srs.interval_days || 0;
  let lapses = srs.lapses || 0;
  let status = srs.status || 'new';

  if (rating === 1) {
    reps = 0;
    lapses += 1;
    interval = 0.003;
    ef = Math.max(1.3, ef - 0.25);
    status = 'learning';
  } else if (rating === 2) {
    if (!isCorrect) lapses += 1;
    interval = interval < 1 ? 0.17 : Math.max(1, Number((interval * 0.85).toFixed(1)));
    ef = Math.max(1.3, ef - 0.15);
    status = 'learning';
  } else if (rating === 3) {
    reps += 1;
    interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.max(2, Math.round(interval * ef));
    status = reps >= 3 ? 'mastered' : 'review';
  } else {
    reps += 1;
    ef = Math.min(3.0, ef + 0.15);
    interval = Math.max(3, Math.round(Math.max(1, interval) * ef * 1.35));
    status = reps >= 2 ? 'mastered' : 'review';
  }

  const now = nowIso();
  const dueAt = addDaysIso(interval);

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

  // Anki in-session repetition for missed/hard cards!
  if (rating === 1 && !sess.isMock) {
    const insertPos = Math.min(sess.queue.length, sess.currentIndex + 3);
    sess.queue.splice(insertPos, 0, qId);
    sess.requeuedCount += 1;
    showToast(`🔁 ${q.code} voltará daqui a 2–3 cartas!`);
  } else if (rating === 2 && !sess.isMock && !isCorrect) {
    const insertPos = Math.min(sess.queue.length, sess.currentIndex + 5);
    sess.queue.splice(insertPos, 0, qId);
    sess.requeuedCount += 1;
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
  const scoreHtml = limeiraScore !== null
    ? `<p style="font-size:1.05rem; margin:6px 0; color:#1e293b;"><strong>Nota Simulada (Limeira): ${limeiraScore} / 10,00</strong> ${Number(limeiraScore) >= 5.0 ? '✅ HABILITADA' : '⚠️ Abaixo de 5,00'}</p>`
    : '';

  $('studyStage').innerHTML = `
    <div class="card-stack">
      <div class="white-card" style="padding:26px 20px; text-align:center;">
        <div style="font-size:2.6rem; margin-bottom:6px;">${acc >= 80 ? '🏆' : acc >= 60 ? '🎯' : '🔥'}</div>
        <h2 style="margin:0 0 4px 0; color:#0f172a;">Sessão Salva no SQLite!</h2>
        <p class="muted" style="margin:0 0 14px 0;">${escapeHtml(sess.modeLabel)}</p>
        ${scoreHtml}
        <div class="kpi-grid" style="margin:14px 0;">
          <div class="kpi"><div class="kpi-label">Cartas</div><div class="kpi-value">${sess.answeredCount}</div></div>
          <div class="kpi"><div class="kpi-label">Acertos</div><div class="kpi-value" style="color:var(--success-dark);">${sess.correctCount}</div></div>
          <div class="kpi"><div class="kpi-label">Erros</div><div class="kpi-value" style="color:var(--danger);">${sess.wrongCount}</div></div>
          <div class="kpi"><div class="kpi-label">Acerto</div><div class="kpi-value" style="color:var(--indigo);">${acc}%</div></div>
        </div>
        <div class="cta-row" style="justify-content:center;">
          <button id="btnPostReports" class="btn btn-primary btn-sm">📊 Ver Falhas</button>
          <button id="btnPostWeak" class="btn btn-danger btn-sm">🔥 Repetir Erros</button>
          <button id="btnPostHome" class="btn btn-surface btn-sm">🏠 Início</button>
        </div>
      </div>
    </div>
  `;

  $('btnPostReports').addEventListener('click', () => switchView('reports'));
  $('btnPostWeak').addEventListener('click', () => startAnkiSession('weak'));
  $('btnPostHome').addEventListener('click', () => switchView('home'));
  refreshAllViews();
}

// -------------------- Limeira Real Score Projection & "What-If" Simulator --------------------
function computeRealProjection() {
  const discs = sqlAll(`SELECT * FROM v_discipline_summary`);
  const dMap = new Map(discs.map((d) => [d.discipline, d]));

  const pRow = dMap.get('Língua Portuguesa') || { accuracy_pct: 0, total_attempts: 0 };
  const mRow = dMap.get('Matemática e Raciocínio Lógico') || { accuracy_pct: 0, total_attempts: 0 };
  const tRow = dMap.get('Conhecimentos Específicos') || { accuracy_pct: 0, total_attempts: 0 };

  const portPct = pRow.total_attempts > 0 ? Number(pRow.accuracy_pct || 0) : 0;
  const matPct = mRow.total_attempts > 0 ? Number(mRow.accuracy_pct || 0) : 0;
  const tiPct = tRow.total_attempts > 0 ? Number(tRow.accuracy_pct || 0) : 0;

  const portPts = (portPct / 100) * 2.0;
  const matPts = (matPct / 100) * 2.0;
  const tiPts = (tiPct / 100) * 6.0;
  const totalScore = portPts + matPts + tiPts;
  const estHits = totalScore / 0.2;
  const totalAttempts = (pRow.total_attempts || 0) + (mRow.total_attempts || 0) + (tRow.total_attempts || 0);

  return {
    portPct, matPct, tiPct,
    portAtt: pRow.total_attempts || 0,
    matAtt: mRow.total_attempts || 0,
    tiAtt: tRow.total_attempts || 0,
    portPts, matPts, tiPts,
    totalScore, estHits, totalAttempts
  };
}

function classifyLimeiraTier(score) {
  if (score >= 8.4) return { label: '🟢 Zona da 1ª Vaga (Top AVANÇASP!)', cls: 'badge-green', color: '#22c55e' };
  if (score >= 7.0) return { label: '🔵 Competitiva (Cadastro Reserva Forte)', cls: 'badge-indigo', color: '#4b5dd6' };
  if (score >= 5.0) return { label: '🟡 Habilitada (precisa acelerar p/ vaga)', cls: 'badge-amber', color: '#f59e0b' };
  return { label: '🔴 Abaixo do corte mínimo (5,00)', cls: 'badge-red', color: '#ef4444' };
}

function renderScoreProjectionPanel() {
  const proj = computeRealProjection();
  state.lastRealProjection = proj;

  const fmt = (n) => n.toFixed(2).replace('.', ',');
  const tier = classifyLimeiraTier(proj.totalScore);

  // Gauge ring (circumference = 2 * pi * 58 = 364.42)
  const C = 364.42;
  const ratio = Math.max(0, Math.min(1, proj.totalScore / 10));
  const ring = $('projGaugeRing');
  ring.style.strokeDashoffset = (C * (1 - ratio)).toFixed(1);
  ring.style.stroke = proj.totalAttempts > 0 ? tier.color : '#94a3b8';

  $('projScoreBig').textContent = fmt(proj.totalScore);
  $('projHitsSmall').textContent = `${proj.estHits.toFixed(1).replace('.', ',')} / 50 acertos`;

  const badge = $('projTierBadge');
  badge.className = `badge ${proj.totalAttempts > 0 ? tier.cls : 'badge-indigo'}`;
  badge.textContent = proj.totalAttempts > 0 ? tier.label : 'Responda cartas p/ calibrar';

  $('projPtsPort').textContent = fmt(proj.portPts);
  $('projPctPort').textContent = proj.portAtt > 0 ? `${Math.round(proj.portPct)}% (${proj.portAtt}t)` : 'Sem dados ainda';
  $('projPtsMat').textContent = fmt(proj.matPts);
  $('projPctMat').textContent = proj.matAtt > 0 ? `${Math.round(proj.matPct)}% (${proj.matAtt}t)` : 'Sem dados ainda';
  $('projPtsTI').textContent = fmt(proj.tiPts);
  $('projPctTI').textContent = proj.tiAtt > 0 ? `${Math.round(proj.tiPct)}% (${proj.tiAtt}t)` : 'Sem dados ainda';

  if (proj.totalAttempts === 0) {
    $('projNarrative').innerHTML = `Responda algumas cartas das 3 matérias para calibrar sua projeção real — ou já brinque no <strong>Simulador "E se?"</strong> abaixo para planejar sua meta até 13/12!`;
  } else {
    const missing = [];
    if (proj.portAtt === 0) missing.push('Português');
    if (proj.matAtt === 0) missing.push('Matemática/RL');
    if (proj.tiAtt === 0) missing.push('TI Específicos');
    const missingNote = missing.length
      ? ` <span style="color:var(--warning);">(Falta calibrar: ${missing.join(', ')})</span>`
      : '';
    const gapToTop = Math.max(0, 8.4 - proj.totalScore);
    $('projNarrative').innerHTML = gapToTop > 0
      ? `Com seu aproveitamento atual, sua nota estimada é <strong>${fmt(proj.totalScore)} / 10,00</strong>. Faltam <strong>+${fmt(gapToTop)} pts</strong> (~${Math.ceil(gapToTop / 0.2)} acertos) para atingir a zona competitiva de <strong>8,40+</strong>.${missingNote}`
      : `Excelente! Sua projeção atual (<strong>${fmt(proj.totalScore)} / 10,00</strong>) já está na <strong>zona de disputa pela 1ª vaga</strong> da AVANÇASP!${missingNote}`;
  }

  syncWhatIfSlidersToReal();
}

function syncWhatIfSlidersToReal() {
  const proj = state.lastRealProjection || computeRealProjection();
  // If user has 0 attempts in all subjects, prefill a helpful example (Port 60%, Mat 70%, TI 85%)
  const hasAny = proj.totalAttempts > 0;
  $('simSliderPort').value = hasAny ? Math.round(proj.portPct) : 60;
  $('simSliderMat').value = hasAny ? Math.round(proj.matPct) : 70;
  $('simSliderTI').value = hasAny ? Math.round(proj.tiPct) : 85;
  updateWhatIfSimulation();
}

function updateWhatIfSimulation() {
  const proj = state.lastRealProjection || computeRealProjection();
  const fmt = (n) => n.toFixed(2).replace('.', ',');

  const p = Number($('simSliderPort').value);
  const m = Number($('simSliderMat').value);
  const t = Number($('simSliderTI').value);

  const pPts = (p / 100) * 2.0;
  const mPts = (m / 100) * 2.0;
  const tPts = (t / 100) * 6.0;
  const objScore = pPts + mPts + tPts;
  const finalScore = objScore + (state.titleBonus || 0);
  const estHits = objScore / 0.2;

  $('lblSimPort').textContent = `${p}% (${fmt(pPts)} / 2,00 pts)`;
  $('lblSimMat').textContent = `${m}% (${fmt(mPts)} / 2,00 pts)`;
  $('lblSimTI').textContent = `${t}% (${fmt(tPts)} / 6,00 pts)`;

  const tier = classifyLimeiraTier(objScore);
  const maxLabel = state.titleBonus > 0 ? '10,50' : '10,00';
  $('whatIfScoreText').textContent = `${fmt(finalScore)} / ${maxLabel}${state.titleBonus > 0 ? ` (Obj: ${fmt(objScore)} + Tít: ${fmt(state.titleBonus)})` : ''}`;
  $('whatIfSubText').textContent = `${estHits.toFixed(1).replace('.', ',')} de 50 acertos • ${tier.label}`;

  const delta = objScore - proj.totalScore;
  const sign = delta >= 0 ? '+' : '';
  $('whatIfDeltaBadge').textContent = proj.totalAttempts > 0
    ? `${sign}${fmt(delta)} pt vs real`
    : `Cenário simulado`;

  // Smart ROI insight based on edital weights + SQLite weak topics
  const weakTop = sqlAll(`SELECT category, discipline, accuracy_pct FROM v_weak_topics LIMIT 2`);
  const gainTI = ((Math.min(100, proj.tiPct + 10) - proj.tiPct) / 100) * 6.0;
  const gainPort = ((Math.min(100, proj.portPct + 20) - proj.portPct) / 100) * 2.0;

  let insight = `<strong>💡 Onde está o maior ganho de nota na prova de Limeira:</strong> `;
  if (weakTop.length) {
    const nomes = weakTop.map((w) => `<strong>${escapeHtml(w.category)}</strong> (${w.accuracy_pct}%)`).join(' e ');
    insight += `Seus pontos mais urgentes hoje são ${nomes}. `;
  }
  insight += `Lembre-se do peso do edital: subir <strong>+10% em TI</strong> rende até <strong>+${fmt(gainTI)} pt</strong> (3× mais impacto por % que Português/Mat!), enquanto subir <strong>+20% em Português</strong> soma <strong>+${fmt(gainPort)} pt</strong> (2 questões extras decisivas no desempate!).`;

  $('whatIfInsight').innerHTML = insight;
}

// -------------------- Reports (Pure SQLite Views) --------------------
function refreshReports() {
  renderScoreProjectionPanel();
  const weakTopics = sqlAll(`SELECT * FROM v_weak_topics LIMIT 10`);
  if (!weakTopics.length) {
    $('reportPriorityList').innerHTML = `<p class="muted">Responda algumas cartas primeiro para o SQLite calcular seu ranking de falhas!</p>`;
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
              <div class="priority-sub">${escapeHtml(w.discipline)} • ${w.attempts} tent. • ${w.wrong} erro(s) • ${w.lapses} lapse(s)</div>
              <div class="progress-bar"><div class="progress-fill" style="width:${acc}%; background:${acc < 60 ? '#ef4444' : acc < 80 ? '#f59e0b' : '#22c55e'};"></div></div>
            </div>
            <button class="btn btn-primary btn-sm train-topic-btn" data-cat="${escapeHtml(w.category)}">⚡ Treinar</button>
          </div>
        `;
      })
      .join('');

    document.querySelectorAll('.train-topic-btn').forEach((btn) => {
      btn.addEventListener('click', () => startAnkiSession('topic', { category: btn.dataset.cat }));
    });
  }

  const discs = sqlAll(`SELECT * FROM v_discipline_summary`);
  $('reportByDiscipline').innerHTML = discs
    .map((d) => {
      const acc = d.accuracy_pct || 0;
      const color = acc >= 80 ? '#22c55e' : acc >= 60 ? '#f59e0b' : '#ef4444';
      return `
        <div class="bar-row">
          <div class="bar-head"><span>${escapeHtml(d.discipline)}</span><span>${acc}% (${d.total_correct || 0}/${d.total_attempts || 0})</span></div>
          <div class="progress-bar"><div class="progress-fill" style="width:${acc}%; background:${color};"></div></div>
          <div class="muted" style="font-size:0.74rem;">Vistas: ${d.studied_questions || 0}/${d.total_questions} • Dominadas: ${d.mastered_questions || 0}</div>
        </div>
      `;
    })
    .join('');

  const diffNames = { facil: '🟢 Fácil', medio: '🟡 Médio', dificil: '🔴 Difícil' };
  const diffs = sqlAll(`SELECT * FROM v_difficulty_summary`);
  $('reportByDifficulty').innerHTML = diffs
    .map((d) => `
      <div class="bar-row">
        <div class="bar-head"><span>${diffNames[d.difficulty] || d.difficulty}</span><span>${d.accuracy_pct || 0}% (${d.correct || 0}/${d.attempts || 0})</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${d.accuracy_pct || 0}%;"></div></div>
      </div>
    `)
    .join('');

  const cats = sqlAll(
    `SELECT q.category, q.discipline, COUNT(q.id) AS total,
            SUM(s.total_attempts) AS att, SUM(s.total_correct) AS cor
     FROM questions q JOIN srs_state s ON s.question_id = q.id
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
          <div style="font-weight:700; font-size:0.82rem; margin-bottom:2px;">${escapeHtml(c.category)}</div>
          <div style="font-size:0.73rem; color:var(--text-muted);">${c.total} cartas • ${acc === null ? 'Novo' : `${acc}%`}</div>
        </div>
      `;
    })
    .join('');

  document.querySelectorAll('#reportHeatmap .heat-cell').forEach((cell) => {
    cell.addEventListener('click', () => startAnkiSession('topic', { category: cell.dataset.cat }));
  });

  const crit = sqlAll(`SELECT * FROM v_critical_questions LIMIT 25`);
  if (!crit.length) {
    $('reportCriticalTable').innerHTML = `<p class="muted">Nenhuma questão crítica ainda.</p>`;
  } else {
    $('reportCriticalTable').innerHTML = `
      <table class="data-table">
        <thead><tr><th>Código</th><th>Subtópico</th><th>Erros</th><th>Lapses</th><th>Ação</th></tr></thead>
        <tbody>
          ${crit.map((r) => `
            <tr>
              <td><strong>${r.code}</strong></td>
              <td>${escapeHtml(r.category)}</td>
              <td style="color:var(--danger); font-weight:800;">${r.total_wrong}</td>
              <td>${r.lapses}</td>
              <td><button class="btn btn-surface btn-sm review-one-btn" data-cat="${escapeHtml(r.category)}">Revisar</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    document.querySelectorAll('.review-one-btn').forEach((btn) => {
      btn.addEventListener('click', () => startAnkiSession('topic', { category: btn.dataset.cat }));
    });
  }
}

function exportReportMarkdown() {
  const discs = sqlAll(`SELECT * FROM v_discipline_summary`);
  const weak = sqlAll(`SELECT * FROM v_weak_topics`);
  const crit = sqlAll(`SELECT * FROM v_critical_questions LIMIT 30`);
  const lines = [
    `# Relatório de Diagnóstico de Falhas — Limeira 2026`,
    `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
    ``,
    `## 1. Resumo por Disciplina`,
    `| Disciplina | Vistas | Tentativas | Acertos | Erros | Acerto % |`,
    `|---|---|---|---|---|---|`,
    ...discs.map((d) => `| ${d.discipline} | ${d.studied_questions}/${d.total_questions} | ${d.total_attempts} | ${d.total_correct} | ${d.total_wrong} | ${d.accuracy_pct}% |`),
    ``,
    `## 2. Prioridade de Estudo`,
    `| # | Subtópico | Erros | Lapses | Acerto % | Score |`,
    `|---|---|---|---|---|---|`,
    ...weak.map((w, i) => `| ${i + 1} | ${w.category} | ${w.wrong} | ${w.lapses} | ${w.accuracy_pct}% | ${w.priority_score} |`),
    ``,
    `## 3. Cartas Críticas`,
    ...crit.map((c) => `- **${c.code}** (${c.category}): ${c.total_wrong} erro(s), ${c.lapses} lapse(s) — ${c.prompt_preview}...`)
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `relatorio_falhas_limeira_${new Date().toISOString().slice(0, 10)}.md`;
  a.click();
  showToast('📄 Relatório baixado (.md)!');
}

// -------------------- Database Panel & GitHub Sync --------------------
function updateDbPanelMeta(byteLen) {
  const cnt = sqlOne(`SELECT COUNT(*) AS c FROM attempts`).c;
  $('dbSizeKb').textContent = `${(byteLen / 1024).toFixed(1)} KB`;
  $('dbAttemptsCount').textContent = cnt;
  $('dbLastSaved').textContent = state.lastSavedAt ? state.lastSavedAt.toLocaleTimeString('pt-BR') : 'Pronto';
  $('dbSyncMode').textContent = state.localServerSync ? 'Auto-sync PC' : 'Offline PWA';
}

function downloadSqliteFile() {
  const blob = new Blob([state.db.export()], { type: 'application/x-sqlite3' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'estudos.sqlite';
  a.click();
  showToast('⬇️ estudos.sqlite baixado!');
}

async function importSqliteFile(file) {
  try {
    const u8 = new Uint8Array(await file.arrayBuffer());
    const testDb = new state.SQL.Database(u8);
    testDb.exec(`SELECT COUNT(*) FROM questions; SELECT COUNT(*) FROM srs_state;`);
    state.db.close();
    state.db = testDb;
    await ensureDbUpgraded();
    await persistDatabase(false);
    refreshAllViews();
    showToast('✅ Banco SQLite importado!');
  } catch (e) {
    showToast('❌ Arquivo SQLite inválido.');
  }
}

async function resetProgress() {
  if (!confirm('Zerar todo o histórico de respostas e revisão Anki?')) return;
  state.db.run(`DELETE FROM attempts; DELETE FROM study_sessions;`);
  state.db.run(`
    UPDATE srs_state SET status='new', ease_factor=2.5, interval_days=0.0, repetitions=0, lapses=0,
    due_at=NULL, last_reviewed_at=NULL, last_rating=NULL, total_attempts=0, total_correct=0, total_wrong=0;
  `);
  await persistDatabase(false);
  refreshAllViews();
  showToast('🗑️ Progresso zerado.');
}

function saveGithubCfg() {
  localStorage.setItem('ankiti_gh_cfg', JSON.stringify({
    repo: $('ghRepo').value.trim(),
    branch: $('ghBranch').value.trim() || 'main',
    token: $('ghToken').value.trim()
  }));
  $('ghStatusMsg').textContent = 'Configuração salva apenas localmente neste aparelho.';
  showToast('💾 Config salva!');
}

async function pushSqliteToGithub() {
  const repo = $('ghRepo').value.trim();
  const branch = $('ghBranch').value.trim() || 'main';
  const token = $('ghToken').value.trim();
  if (!repo || !token) {
    $('ghStatusMsg').textContent = 'Informe o repositório e o GitHub Personal Access Token.';
    return;
  }
  saveGithubCfg();
  const apiUrl = `https://api.github.com/repos/${repo}/contents/db/estudos.sqlite`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
  try {
    $('ghStatusMsg').textContent = 'Enviando db/estudos.sqlite ao GitHub...';
    let sha;
    const getResp = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getResp.ok) sha = (await getResp.json()).sha;
    const putResp = await fetch(apiUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: `chore(db): sync estudos.sqlite (${new Date().toLocaleString('pt-BR')})`,
        content: uint8ToBase64(state.db.export()),
        branch,
        ...(sha ? { sha } : {})
      })
    });
    if (!putResp.ok) throw new Error(`HTTP ${putResp.status}`);
    $('ghStatusMsg').textContent = `✅ Enviado para ${repo} (${new Date().toLocaleTimeString('pt-BR')})!`;
    showToast('☁️ Salvo no GitHub!');
  } catch (e) {
    $('ghStatusMsg').textContent = `❌ Erro: ${e.message}`;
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
    const resp = await fetch(apiUrl, { headers });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const u8 = base64ToUint8((await resp.json()).content);
    const nextDb = new state.SQL.Database(u8);
    nextDb.exec(`SELECT COUNT(*) FROM questions;`);
    state.db.close();
    state.db = nextDb;
    await ensureDbUpgraded();
    await persistDatabase(true);
    refreshAllViews();
    $('ghStatusMsg').textContent = `✅ Banco puxado do GitHub!`;
    showToast('📥 Atualizado do GitHub!');
  } catch (e) {
    $('ghStatusMsg').textContent = `❌ Erro: ${e.message}`;
  }
}

function runSqlConsoleQuery() {
  const q = $('sqlInput').value.trim();
  if (!q) return;
  try {
    const res = state.db.exec(q);
    if (!res.length) { $('sqlOutput').innerHTML = `<p class="muted">Sem linhas retornadas.</p>`; return; }
    const { columns, values } = res[0];
    $('sqlOutput').innerHTML = `
      <table class="data-table">
        <thead><tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
        <tbody>${values.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    `;
  } catch (e) {
    $('sqlOutput').innerHTML = `<p style="color:var(--danger); font-weight:700;">Erro SQL: ${escapeHtml(e.message)}</p>`;
  }
}

// -------------------- Event Binding --------------------
function bindEvents() {
  document.querySelectorAll('.nav-pill, .bnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  $('btnTheme').addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    localStorage.setItem('ankiti_theme', isDark ? 'dark' : 'light');
    $('btnTheme').textContent = isDark ? '☀️' : '🌙';
  });

  $('btnQuickPlus').addEventListener('click', () => startAnkiSession('anki'));

  $('btnInstallTop').addEventListener('click', async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    const { outcome } = await state.deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') $('btnInstallTop').classList.add('hidden');
    state.deferredInstallPrompt = null;
  });

  $('btnStartAnki').addEventListener('click', () => startAnkiSession('anki'));
  $('btnStartPortOpen').addEventListener('click', () => startAnkiSession('open_portugues'));
  $('btnStartYesNo').addEventListener('click', () => startAnkiSession('yesno'));
  $('btnStartOpen').addEventListener('click', () => startAnkiSession('open'));
  $('btnStartWeak').addEventListener('click', () => startAnkiSession('weak'));
  $('btnStartMock').addEventListener('click', () => startAnkiSession('mock'));
  $('btnStartFiltered').addEventListener('click', () => startAnkiSession('anki'));
  $('btnOpenReportsFromHome').addEventListener('click', () => switchView('reports'));
  $('kpiProjShortcut').addEventListener('click', () => switchView('reports'));

  // What-if simulator sliders & title bonus chips
  ['simSliderPort', 'simSliderMat', 'simSliderTI'].forEach((id) => {
    $(id).addEventListener('input', updateWhatIfSimulation);
  });
  $('btnResetWhatIf').addEventListener('click', syncWhatIfSlidersToReal);
  document.querySelectorAll('#titleBonusChips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#titleBonusChips .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      state.titleBonus = Number(chip.dataset.bonus || 0);
      updateWhatIfSimulation();
    });
  });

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

  document.querySelectorAll('.deck-card').forEach((card) => {
    card.addEventListener('click', () => startAnkiSession('discipline', { discipline: card.dataset.discipline }));
  });

  $('btnExitStudy').addEventListener('click', () => {
    clearInterval(state.session.timerInterval);
    state.session.active = false;
    switchView('home');
  });

  $('btnTrainTopWeak').addEventListener('click', () => startAnkiSession('weak'));
  $('btnExportReportMd').addEventListener('click', exportReportMarkdown);

  $('btnDownloadSqlite').addEventListener('click', downloadSqliteFile);
  $('inputImportSqlite').addEventListener('change', (e) => {
    if (e.target.files[0]) importSqliteFile(e.target.files[0]);
    e.target.value = '';
  });
  $('btnResetDb').addEventListener('click', resetProgress);
  $('btnSaveGhCfg').addEventListener('click', saveGithubCfg);
  $('btnPushGithub').addEventListener('click', pushSqliteToGithub);
  $('btnPullGithub').addEventListener('click', pullSqliteFromGithub);

  $('btnRunSql').addEventListener('click', runSqlConsoleQuery);
  document.querySelectorAll('.sql-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('sqlInput').value = btn.dataset.sql;
      runSqlConsoleQuery();
    });
  });

  // Keyboard shortcuts (A-E for MCQ, S/N for Sim/Nao, Space to flip, 1-4 for Anki)
  document.addEventListener('keydown', (e) => {
    if (!$('view-study').classList.contains('active') || !state.session.active) return;
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    const key = e.key.toUpperCase();
    const q = state.qMap.get(state.session.queue[state.session.currentIndex]);
    if (!q) return;

    if (!state.session.revealed) {
      if (q.qtype === 'mcq' && ['A', 'B', 'C', 'D', 'E'].includes(key)) revealMcqAnswer(key);
      if (q.qtype === 'yesno' && key === 'S') handleYesNoSelect('SIM');
      if (q.qtype === 'yesno' && key === 'N') handleYesNoSelect('NAO');
      if (e.code === 'Space') {
        e.preventDefault();
        if (q.qtype === 'open') toggleOpenCardFlip(true);
        else if (q.qtype === 'mcq') revealMcqAnswer(null);
      }
    } else {
      if (e.code === 'Space' && q.qtype === 'open') {
        e.preventDefault();
        toggleOpenCardFlip(false);
      } else if (['1', '2', '3', '4'].includes(key)) {
        recordAnkiRating(Number(key));
      }
    }
  });
}

window.addEventListener('DOMContentLoaded', initApp);
