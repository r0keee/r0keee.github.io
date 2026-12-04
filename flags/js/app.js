import { COUNTRIES, PACKS, NAMES, packCodes } from './data.js';
import { RATIOS } from './ratios.js';

/* ============================================================
   Storage
   state = {
     cards:   { [code]: { s: 'k' | 'l', n: seen, c: correct, t: lastSeen } },
     packs:   { [packId]: { wrong: [codes], last: timestamp, mode } },
     session: { packId, mode, queue, i, known, learning, history } | null
   }
   ============================================================ */
const STORAGE_KEY = 'flags.v1';

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && typeof raw === 'object') {
      return { cards: raw.cards || {}, packs: raw.packs || {}, session: raw.session || null };
    }
  } catch { /* corrupted or unavailable storage: start fresh */ }
  return { cards: {}, packs: {}, session: null };
}

let state = load();

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage full / private mode */ }
}

/* ============================================================
   Helpers
   ============================================================ */
const $ = (sel) => document.querySelector(sel);
const PACK_BY_ID = Object.fromEntries(PACKS.map((p) => [p.id, p]));
const REGION_OF = {};
for (const [region, list] of Object.entries(COUNTRIES)) for (const [code] of list) REGION_OF[code] = region;
const REGION_LABEL = Object.fromEntries(PACKS.filter((p) => p.id !== 'world').map((p) => [p.id, p.name]));
const THUMBS = {
  world: ['br', 'jp', 'ca'],
  europe: ['se', 'gr', 'ch'],
  asia: ['kr', 'in', 'jp'],
  africa: ['za', 'ke', 'gh'],
  northAmerica: ['ca', 'mx', 'jm'],
  southAmerica: ['br', 'ar', 'co'],
  oceania: ['au', 'nz', 'fj'],
};

const flagSrc = (code) => `flags/${code}.svg`;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'style') node.style.cssText = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(children)) if (c != null) node.append(c);
  return node;
}

const icon = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

function packStats(pack) {
  const codes = packCodes(pack);
  let known = 0;
  let learning = 0;
  for (const c of codes) {
    const s = state.cards[c]?.s;
    if (s === 'k') known++;
    else if (s === 'l') learning++;
  }
  const wrong = (state.packs[pack.id]?.wrong || []).filter((c) => codes.includes(c));
  return { codes, total: codes.length, known, learning, unseen: codes.length - known - learning, wrong };
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  t.style.animation = 'none';
  void t.offsetWidth;
  t.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 1800);
}

// Two-tap confirmation for destructive buttons (no blocking browser dialogs).
function confirmTap(button, label, action) {
  if (button.dataset.armed) {
    delete button.dataset.armed;
    button.textContent = label;
    action();
    return;
  }
  button.dataset.armed = '1';
  button.textContent = 'Tap again to confirm';
  setTimeout(() => {
    if (button.dataset.armed) {
      delete button.dataset.armed;
      button.textContent = label;
    }
  }, 3000);
}

/* ============================================================
   Views
   ============================================================ */
const views = { home: $('#home'), study: $('#study'), results: $('#results') };
let currentView = 'home';

function show(name) {
  for (const [k, v] of Object.entries(views)) v.hidden = k !== name;
  const v = views[name];
  v.classList.remove('view-enter');
  void v.offsetWidth;
  v.classList.add('view-enter');
  currentView = name;
  window.scrollTo(0, 0);
}

/* ---------- Home ---------- */
function renderHome() {
  $('#today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  // Overview ring (whole world)
  const w = packStats(PACK_BY_ID.world);
  const C = 2 * Math.PI * 40;
  const kLen = (w.known / w.total) * C;
  const lLen = (w.learning / w.total) * C;
  $('#overview').innerHTML = `
    <div class="mini-ring">
      <svg viewBox="0 0 100 100">
        <circle class="bg" cx="50" cy="50" r="40"/>
        <circle class="seg-learning" cx="50" cy="50" r="40" stroke-dasharray="${lLen} ${C}" stroke-dashoffset="${-kLen}"/>
        <circle class="seg-known" cx="50" cy="50" r="40" stroke-dasharray="${kLen} ${C}"/>
      </svg>
      <div class="center">${Math.round((w.known / w.total) * 100)}%</div>
    </div>
    <div class="overview-text">
      <h3>${w.known} of ${w.total} flags</h3>
      <p class="muted">${w.known === w.total ? 'You know every flag. Impressive.' : w.known === 0 && w.learning === 0 ? 'Pick a pack to start learning.' : `${w.unseen} not seen yet`}</p>
      <div class="legend">
        <span><i class="dot known"></i>Know ${w.known}</span>
        <span><i class="dot learning"></i>Learning ${w.learning}</span>
      </div>
    </div>`;

  // Resume card
  const resume = $('#resume');
  resume.innerHTML = '';
  const s = state.session;
  if (s && s.i < s.queue.length) {
    const pack = PACK_BY_ID[s.packId];
    resume.append(el('button', {
      class: 'resume',
      type: 'button',
      onclick: () => openStudy(),
      html: `<span class="resume-icon">${icon('play')}</span>
             <span><b>Continue ${pack.name}</b><span>${s.i} of ${s.queue.length} · ${modeLabel(s.mode)}</span></span>`,
    }));
  }

  // Pack list
  const list = $('#pack-list');
  list.innerHTML = '';
  for (const pack of PACKS) {
    const st = packStats(pack);
    const kPct = (st.known / st.total) * 100;
    const lPct = (st.learning / st.total) * 100;
    const meta = [`${st.known}/${st.total} learned`];
    if (st.wrong.length) meta.push(`${st.wrong.length} to review`);
    const row = el('button', { class: 'pack-row', type: 'button', onclick: () => openSheet(pack) }, [
      el('span', { class: 'thumbs', html: THUMBS[pack.id].map((c) => `<img src="${flagSrc(c)}" alt="">`).join('') }),
      el('span', { class: 'pack-body', html: `
        <div class="pack-name">${pack.name}</div>
        <div class="pack-meta">${meta.join(' · ')}</div>
        <div class="bar"><i class="k" style="width:${kPct}%"></i><i class="l" style="width:${lPct}%"></i></div>` }),
      el('span', { class: 'chev', html: icon('chevron') }),
    ]);
    list.append(el('li', {}, row));
  }
}

function modeLabel(mode) {
  return { all: 'Whole pack', mistakes: 'Last mistakes', unlearned: 'Not learned yet' }[mode] || '';
}

/* ---------- Pack sheet ---------- */
let sheetPack = null;

function openSheet(pack) {
  sheetPack = pack;
  const st = packStats(pack);
  $('#sheet-title').textContent = pack.name;
  $('#sheet-sub').textContent = pack.subtitle || `${st.total} countries`;
  $('#sheet-stats').innerHTML = `
    <div class="stat known"><b>${st.known}</b><span>Know</span></div>
    <div class="stat learning"><b>${st.learning}</b><span>Learning</span></div>
    <div class="stat"><b>${st.unseen}</b><span>Not seen</span></div>`;

  const notLearned = st.total - st.known;
  const last = state.packs[pack.id]?.last;
  const opts = $('#sheet-options');
  opts.innerHTML = '';
  opts.append(
    option('blue', 'stack', 'Whole pack', 'All flags, shuffled', st.total, () => startSession(pack.id, 'all')),
    option('orange', 'target', 'Last mistakes',
      st.wrong.length ? `Wrong ones from your last session${last ? ' · ' + relTime(last) : ''}` : last ? 'No mistakes last time' : 'Finish a session first',
      st.wrong.length, () => startSession(pack.id, 'mistakes'), !st.wrong.length),
    option('purple', 'sparkle', 'Not learned yet', 'New and still-learning flags', notLearned,
      () => startSession(pack.id, 'unlearned'), !notLearned),
  );

  const reset = $('#sheet-reset');
  reset.textContent = 'Reset pack progress';
  delete reset.dataset.armed;

  $('#sheet').hidden = false;
  $('#sheet-backdrop').hidden = false;
  $('#sheet').classList.remove('closing');
  $('#sheet-backdrop').classList.remove('closing');
}

function option(color, iconId, title, sub, count, onclick, disabled = false) {
  return el('button', { class: 'option', type: 'button', onclick, disabled }, [
    el('span', { class: `option-icon ${color}`, html: icon(iconId) }),
    el('span', { class: 'option-text', html: `<b>${title}</b><span>${sub}</span>` }),
    el('span', { class: 'option-count', text: String(count) }),
    el('span', { class: 'chev', html: icon('chevron') }),
  ]);
}

function closeSheet() {
  const sheet = $('#sheet');
  if (sheet.hidden) return;
  sheet.classList.add('closing');
  $('#sheet-backdrop').classList.add('closing');
  setTimeout(() => {
    sheet.hidden = true;
    $('#sheet-backdrop').hidden = true;
  }, 240);
}

function relTime(ts) {
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

// Drag the sheet down to dismiss
(function sheetDrag() {
  const sheet = $('#sheet');
  let startY = null;
  let dy = 0;
  sheet.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    startY = e.clientY;
    dy = 0;
    sheet.setPointerCapture(e.pointerId);
    sheet.style.transition = 'none';
  });
  sheet.addEventListener('pointermove', (e) => {
    if (startY == null) return;
    dy = Math.max(0, e.clientY - startY);
    sheet.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (startY == null) return;
    startY = null;
    sheet.style.transition = 'transform 0.25s ease';
    if (dy > 90) {
      sheet.style.transform = 'translateY(100%)';
      $('#sheet-backdrop').classList.add('closing');
      setTimeout(() => {
        sheet.hidden = true;
        $('#sheet-backdrop').hidden = true;
        sheet.style.transform = '';
        sheet.style.transition = '';
      }, 250);
    } else {
      sheet.style.transform = '';
      setTimeout(() => { sheet.style.transition = ''; }, 250);
    }
  };
  sheet.addEventListener('pointerup', end);
  sheet.addEventListener('pointercancel', end);
})();

/* ============================================================
   Study session
   ============================================================ */
function startSession(packId, mode) {
  const pack = PACK_BY_ID[packId];
  const st = packStats(pack);
  let codes;
  if (mode === 'mistakes') codes = st.wrong;
  else if (mode === 'unlearned') codes = st.codes.filter((c) => state.cards[c]?.s !== 'k');
  else codes = st.codes;
  if (!codes.length) return;

  state.session = { packId, mode, queue: shuffle(codes), i: 0, known: [], learning: [], history: [] };
  save();
  closeSheet();
  openStudy();
}

function openStudy() {
  const s = state.session;
  if (!s) return;
  $('#study-pack').textContent = `${PACK_BY_ID[s.packId].name} · ${modeLabel(s.mode)}`;
  show('study');
  buildDeck();
  updateStudyHud();
}

function updateStudyHud() {
  const s = state.session;
  const n = s.queue.length;
  $('#study-count').textContent = `${Math.min(s.i + 1, n)} of ${n}`;
  $('#study-progress').style.width = `${(s.i / n) * 100}%`;
  $('#tally-known').textContent = s.known.length;
  $('#tally-learning').textContent = s.learning.length;
  $('#study-undo').disabled = !s.history.length;
}

function bump(id) {
  const b = $(id);
  b.classList.add('bump');
  setTimeout(() => b.classList.remove('bump'), 180);
}

function makeCard(code) {
  const ratio = RATIOS[code] || 1.5;
  const noEdge = code === 'np' ? ' no-edge' : '';
  const name = NAMES[code];
  const card = el('div', { class: 'card', 'data-code': code }, [
    el('div', { class: 'card-inner', html: `
      <div class="face front">
        <div class="flag-stage"><img class="flag${noEdge}" src="${flagSrc(code)}" alt="Flag to identify" style="--r:${ratio}" draggable="false"></div>
      </div>
      <div class="face back">
        <div class="flag-stage"><img class="flag${noEdge}" src="${flagSrc(code)}" alt="" style="--r:${ratio}" draggable="false"></div>
        <p class="country-name">${name}</p>
        <p class="country-region">${REGION_LABEL[REGION_OF[code]]}</p>
      </div>` }),
    el('div', { class: 'tint' }),
    el('span', { class: 'stamp known', text: 'KNOW' }),
    el('span', { class: 'stamp learning', text: 'LEARNING' }),
  ]);
  attachDrag(card);
  return card;
}

let busy = false;

function buildDeck(enterFrom = 0) {
  const s = state.session;
  const deck = $('#deck');
  deck.innerHTML = '';
  const next = s.queue[s.i + 1];
  if (next) {
    const b = makeCard(next);
    b.classList.add('behind');
    deck.append(b);
  }
  const cur = s.queue[s.i];
  if (cur) {
    const c = makeCard(cur);
    deck.append(c);
    if (enterFrom) {
      // Animate an undone card flying back in
      c.style.transform = `translateX(${enterFrom * window.innerWidth}px) rotate(${enterFrom * 20}deg)`;
      void c.offsetWidth;
      c.style.transition = 'transform 0.4s var(--ease)';
      c.style.transform = '';
      setTimeout(() => { c.style.transition = ''; }, 420);
    }
  }
  // Warm up the image after next
  const after = s.queue[s.i + 2];
  if (after) new Image().src = flagSrc(after);
}

const topCard = () => $('#deck .card:not(.behind):last-child');

function flip() {
  const c = topCard();
  if (!c || busy) return;
  c.classList.toggle('flipped');
}

function setDragVisual(card, dx) {
  const w = card.offsetWidth || 300;
  const p = Math.max(-1, Math.min(1, dx / (w * 0.35)));
  const known = card.querySelector('.stamp.known');
  const learning = card.querySelector('.stamp.learning');
  const tint = card.querySelector('.tint');
  known.style.opacity = Math.max(0, p);
  learning.style.opacity = Math.max(0, -p);
  tint.style.opacity = Math.abs(p);
  tint.style.color = p >= 0 ? 'var(--green)' : 'var(--orange)';
}

function attachDrag(card) {
  let id = null;
  let sx = 0, sy = 0, dx = 0, dy = 0;
  let lastX = 0, lastT = 0, vx = 0;
  let moved = false;

  card.addEventListener('pointerdown', (e) => {
    if (busy || card.classList.contains('behind') || id !== null) return;
    id = e.pointerId;
    sx = e.clientX; sy = e.clientY;
    dx = dy = vx = 0;
    lastX = e.clientX; lastT = performance.now();
    moved = false;
    card.setPointerCapture(id);
    card.style.transition = 'none';
    card.classList.add('dragging');
  });

  card.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    dx = e.clientX - sx;
    dy = e.clientY - sy;
    const now = performance.now();
    if (now - lastT > 0) vx = 0.8 * ((e.clientX - lastX) / (now - lastT)) + 0.2 * vx;
    lastX = e.clientX; lastT = now;
    if (!moved && Math.hypot(dx, dy) > 8) moved = true;
    if (!moved) return;
    card.style.transform = `translate(${dx}px, ${dy * 0.35}px) rotate(${dx * 0.06}deg)`;
    setDragVisual(card, dx);
  });

  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    card.classList.remove('dragging');
    if (!moved) {
      card.style.transition = '';
      if (e.type === 'pointerup') flip();
      return;
    }
    const w = card.offsetWidth;
    const fling = Math.abs(vx) > 0.5 && Math.sign(vx) === Math.sign(dx) && Math.abs(dx) > 30;
    if (Math.abs(dx) > w * 0.3 || fling) {
      commit(dx > 0, card, dx, dy * 0.35);
    } else {
      card.style.transition = 'transform 0.4s cubic-bezier(0.3, 1.4, 0.5, 1)';
      card.style.transform = '';
      setDragVisual(card, 0);
      setTimeout(() => { card.style.transition = ''; }, 400);
    }
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}

function answer(knew) {
  const card = topCard();
  if (!card || busy) return;
  setDragVisual(card, knew ? 200 : -200);
  commit(knew, card, 0, 0);
}

function commit(knew, card, fromX, fromY) {
  if (busy) return;
  busy = true;
  const s = state.session;
  const code = s.queue[s.i];
  const dir = knew ? 1 : -1;

  // Fly out
  setDragVisual(card, dir * 1000);
  card.style.transition = 'transform 0.38s cubic-bezier(0.4, 0, 0.8, 0.6)';
  card.style.transform = `translate(${dir * (window.innerWidth + card.offsetWidth)}px, ${fromY + 40}px) rotate(${dir * 28}deg)`;

  // Record answer
  s.history.push({ code, knew, prev: state.cards[code] || null });
  const prev = state.cards[code] || { n: 0, c: 0 };
  state.cards[code] = { s: knew ? 'k' : 'l', n: prev.n + 1, c: prev.c + (knew ? 1 : 0), t: Date.now() };
  (knew ? s.known : s.learning).push(code);
  s.i++;
  save();
  updateStudyHud();
  bump(knew ? '#tally-known' : '#tally-learning');

  // Promote the card behind
  const behind = $('#deck .card.behind');
  if (behind) {
    behind.classList.add('promote');
    behind.classList.remove('behind');
  }

  setTimeout(() => {
    card.remove();
    if (behind) behind.classList.remove('promote');
    busy = false;
    if (s.i >= s.queue.length) {
      finishSession();
      return;
    }
    const nextCode = s.queue[s.i + 1];
    if (nextCode) {
      const b = makeCard(nextCode);
      b.classList.add('behind');
      $('#deck').prepend(b);
    }
    const after = s.queue[s.i + 2];
    if (after) new Image().src = flagSrc(after);
  }, 300);
}

function undo() {
  const s = state.session;
  if (!s || busy || !s.history.length) return;
  const last = s.history.pop();
  if (last.prev) state.cards[last.code] = last.prev;
  else delete state.cards[last.code];
  const list = last.knew ? s.known : s.learning;
  const idx = list.lastIndexOf(last.code);
  if (idx >= 0) list.splice(idx, 1);
  s.i--;
  save();
  buildDeck(last.knew ? 1 : -1);
  updateStudyHud();
}

function closeStudy() {
  if (busy) return;
  renderHome();
  show('home');
}

/* ---------- Results ---------- */
function finishSession() {
  const s = state.session;
  state.packs[s.packId] = { wrong: s.learning.slice(), last: Date.now(), mode: s.mode };
  state.session = null;
  save();
  renderResults(s);
  show('results');
}

let lastResult = null;

function renderResults(s) {
  lastResult = s;
  const total = s.queue.length;
  const k = s.known.length;
  const l = s.learning.length;
  const pct = total ? Math.round((k / total) * 100) : 0;
  const pack = PACK_BY_ID[s.packId];

  $('#results-pct').textContent = `${pct}%`;
  $('#results-title').textContent = pct === 100 ? 'Perfect!' : pct >= 80 ? 'Great job' : pct >= 50 ? 'Good progress' : 'Keep going';
  $('#results-sub').textContent = `${pack.name} · ${modeLabel(s.mode)}`;
  $('#results-known').textContent = k;
  $('#results-learning').textContent = l;

  const fg = $('#results-ring .ring-fg');
  const C = 2 * Math.PI * 52;
  fg.style.transition = 'none';
  fg.style.strokeDashoffset = C;
  void fg.getBoundingClientRect();
  fg.style.transition = '';
  requestAnimationFrame(() => { fg.style.strokeDashoffset = C * (1 - k / (total || 1)); });

  const missed = $('#results-missed');
  missed.innerHTML = '';
  const MAX = 24;
  for (const code of s.learning.slice(0, MAX)) {
    missed.append(el('img', { src: flagSrc(code), alt: NAMES[code], title: NAMES[code] }));
  }
  if (l > MAX) missed.append(el('span', { class: 'muted', style: 'align-self:center;font-size:13px', text: `+${l - MAX} more` }));

  const review = $('#results-review');
  review.hidden = !l;
  review.textContent = `Review ${l} ${l === 1 ? 'mistake' : 'mistakes'}`;
}

/* ============================================================
   Wiring
   ============================================================ */
$('#sheet-close').addEventListener('click', closeSheet);
$('#sheet-backdrop').addEventListener('click', closeSheet);
$('#sheet-reset').addEventListener('click', (e) => {
  confirmTap(e.currentTarget, 'Reset pack progress', () => {
    for (const c of packCodes(sheetPack)) delete state.cards[c];
    for (const p of PACKS) {
      const w = state.packs[p.id];
      if (w) w.wrong = w.wrong.filter((c) => !packCodes(sheetPack).includes(c));
    }
    delete state.packs[sheetPack.id];
    if (state.session?.packId === sheetPack.id) state.session = null;
    save();
    renderHome();
    closeSheet();
    toast(`${sheetPack.name} reset`);
  });
});
$('#reset-all').addEventListener('click', (e) => {
  confirmTap(e.currentTarget, 'Reset all progress', () => {
    state = { cards: {}, packs: {}, session: null };
    save();
    renderHome();
    toast('All progress reset');
  });
});

$('#study-close').addEventListener('click', closeStudy);
$('#study-undo').addEventListener('click', undo);
$('#btn-known').addEventListener('click', () => answer(true));
$('#btn-learning').addEventListener('click', () => answer(false));
$('#btn-flip').addEventListener('click', flip);

$('#results-review').addEventListener('click', () => {
  if (lastResult) startSession(lastResult.packId, 'mistakes');
});
$('#results-restart').addEventListener('click', () => {
  if (lastResult) startSession(lastResult.packId, 'all');
});
$('#results-done').addEventListener('click', () => {
  renderHome();
  show('home');
});

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) {
    if (currentView === 'study' && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    return;
  }
  if (e.key === 'Escape') {
    if (!$('#sheet').hidden) closeSheet();
    else if (currentView === 'study') closeStudy();
    return;
  }
  if (currentView !== 'study') return;
  if (e.key === 'ArrowRight') { e.preventDefault(); answer(true); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); answer(false); }
  else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); flip(); }
  else if (e.key === 'Backspace' || e.key === 'z') { e.preventDefault(); undo(); }
});

// Block iOS pinch-zoom gestures inside the standalone app
document.addEventListener('gesturestart', (e) => e.preventDefault());

renderHome();
show('home');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
