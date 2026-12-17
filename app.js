import { generate } from './pbn.js';
import { ARTS } from './art.js';

const RES = 300; // 塗り絵の内部解像度(長辺)
const DETAILS = {
  normal: { label: 'ふつう', piece: 480, minArea: 16 },
  fine: { label: '細かい', piece: 260, minArea: 14 },
  ultra: { label: 'とても細かい', piece: 150, minArea: 12 },
};
const LS_USER = 'pbn-user-v1', LS_PROG = 'pbn-prog-v1:';
const HL = [196, 203, 216];
const $ = (s) => document.querySelector(s);

/* ---------- 保存 ---------- */
const store = {
  user() { try { return JSON.parse(localStorage.getItem(LS_USER)) || []; } catch { return []; } },
  setUser(l) { localStorage.setItem(LS_USER, JSON.stringify(l)); },
  prog(id) { try { return JSON.parse(localStorage.getItem(LS_PROG + id)); } catch { return null; } },
  setProg(id, v) { try { localStorage.setItem(LS_PROG + id, JSON.stringify(v)); } catch { /* 容量不足は無視 */ } },
  delProg(id) { localStorage.removeItem(LS_PROG + id); },
};

// pictures/pictures.json に載っている画像(リポジトリに追加された絵柄)
let repoPics = [];
async function loadRepoPictures() {
  try {
    const res = await fetch('pictures/pictures.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const list = await res.json();
    repoPics = (Array.isArray(list) ? list : []).filter((e) => e && e.file).map((e) => ({
      id: 'pic:' + e.file,
      title: e.title || e.file.replace(/\.[^.]+$/, ''),
      colors: Math.min(24, Math.max(3, +e.colors || 12)),
      detail: DETAILS[e.detail] ? e.detail : 'fine',
      src: 'pictures/' + encodeURIComponent(e.file),
      repo: true,
    }));
  } catch { /* 一覧が無くても動く */ }
}
const puzzles = () => [...ARTS.map((a) => ({ ...a, builtin: true })), ...repoPics, ...store.user()];
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const textColor = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b > 165 ? '#2b2d42' : '#ffffff');

async function sourceCanvas(p) {
  const c = document.createElement('canvas');
  if (p.builtin) {
    c.width = RES; c.height = RES;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, RES, RES);
    x.save(); x.scale(RES / 300, RES / 300); p.draw(x); x.restore();
  } else {
    const im = await loadImg(p.src);
    const k = Math.min(1, RES / Math.max(im.width, im.height));
    c.width = Math.max(1, Math.round(im.width * k));
    c.height = Math.max(1, Math.round(im.height * k));
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
  }
  return c;
}

/* ---------- ギャラリー ---------- */
async function renderGallery() {
  const grid = $('#grid');
  grid.innerHTML = '';
  const add = document.createElement('button');
  add.className = 'card new';
  add.innerHTML = '<div class="plus"><b>＋</b>写真から作る</div>';
  add.onclick = openCreate;
  grid.append(add);
  for (const p of puzzles()) {
    const pr = store.prog(p.id);
    const pct = pr && pr.n ? Math.floor((pr.filled.length / pr.n) * 100) : 0;
    const done = !!(pr && pr.done);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="thumb"><canvas></canvas>${done ? '<span class="badge">完成</span>' : ''}</div>
      <div class="meta"><div class="ttl"></div><div class="sub">${DETAILS[p.detail]?.label || ''}・${p.colors}色${pct && !done ? `・${pct}%` : ''}</div>
      <div class="bar"><i style="width:${done ? 100 : pct}%"></i></div></div>`;
    card.querySelector('.ttl').textContent = p.title;
    const tc = card.querySelector('canvas');
    if (!done) tc.classList.add('gray');
    sourceCanvas(p).then((src) => { tc.width = src.width; tc.height = src.height; tc.getContext('2d').drawImage(src, 0, 0); })
      .catch(() => { card.querySelector('.sub').textContent = '画像を読み込めません'; });
    card.onclick = () => openPuzzle(p);
    if (!p.builtin && !p.repo) {
      const del = document.createElement('button');
      del.className = 'del'; del.textContent = '✕'; del.title = '削除';
      del.onclick = (e) => {
        e.stopPropagation();
        if (!confirm(`「${p.title}」を削除しますか?`)) return;
        store.setUser(store.user().filter((u) => u.id !== p.id));
        store.delProg(p.id);
        renderGallery();
      };
      card.append(del);
    }
    grid.append(card);
  }
}

/* ---------- 写真から作成 ---------- */
let createSrc = null;
function openCreate() {
  createSrc = null;
  $('#file').value = '';
  $('#ctitle').value = '';
  $('.pick').classList.remove('has');
  $('#cgo').disabled = true;
  $('#create').showModal();
}
$('#ccol').oninput = (e) => { $('#ccolv').textContent = e.target.value; };
$('#file').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const url = URL.createObjectURL(f);
    const im = await loadImg(url);
    URL.revokeObjectURL(url);
    const s = RES / Math.max(im.width, im.height);
    const c = $('#cprev');
    c.width = Math.max(1, Math.round(im.width * s));
    c.height = Math.max(1, Math.round(im.height * s));
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
    createSrc = c.toDataURL('image/jpeg', 0.9);
    $('.pick').classList.add('has');
    $('#cgo').disabled = false;
    if (!$('#ctitle').value) $('#ctitle').value = f.name.replace(/\.[^.]+$/, '').slice(0, 20);
  } catch {
    alert('画像を読み込めませんでした');
  }
};
$('#create').addEventListener('close', () => {
  if ($('#create').returnValue !== 'ok' || !createSrc) return;
  const p = {
    id: 'u' + Date.now(), title: $('#ctitle').value.trim() || 'マイぬりえ',
    colors: +$('#ccol').value, detail: $('#cdet').value, src: createSrc,
  };
  try {
    store.setUser([...store.user(), p]);
  } catch {
    alert('保存容量がいっぱいです。不要な塗り絵を削除してください。');
    return;
  }
  renderGallery();
  openPuzzle(p);
});

/* ---------- プレイ ---------- */
const cache = new Map();
const cv = $('#view');
const ctx = cv.getContext('2d');
let G = null;
let rafPending = false;

async function openPuzzle(p) {
  $('#loading').classList.remove('hidden');
  await sleep(40);
  let P = cache.get(p.id);
  try {
    if (!P) {
      const c = await sourceCanvas(p);
      const d = DETAILS[p.detail] || DETAILS.fine;
      P = generate(c.getContext('2d').getImageData(0, 0, c.width, c.height),
        { colors: p.colors, piece: d.piece, minArea: d.minArea, seed: hash(p.id) });
      cache.set(p.id, P);
    }
  } catch {
    alert('絵を読み込めませんでした');
    return;
  } finally {
    $('#loading').classList.add('hidden');
  }
  startPlay(p, P);
}

function startPlay(p, P) {
  const pr = store.prog(p.id);
  const filled = new Uint8Array(P.count);
  if (pr && pr.n === P.count && pr.sig === P.sig) for (const r of pr.filled) if (r < P.count) filled[r] = 1;
  const byColor = P.palette.map(() => []);
  for (let r = 0; r < P.count; r++) byColor[P.rcol[r]].push(r);
  const remain = P.palette.map((_, i) => byColor[i].filter((r) => !filled[r]).length);

  const fc = document.createElement('canvas');
  fc.width = P.W; fc.height = P.H;
  const fctx = fc.getContext('2d');
  const final = document.createElement('canvas');
  final.width = P.W; final.height = P.H;
  const fin = final.getContext('2d');
  const fimg = fin.createImageData(P.W, P.H);
  for (let i = 0; i < P.W * P.H; i++) {
    const c = P.palette[P.rcol[P.map[i]]];
    fimg.data[i * 4] = c[0]; fimg.data[i * 4 + 1] = c[1]; fimg.data[i * 4 + 2] = c[2]; fimg.data[i * 4 + 3] = 255;
  }
  fin.putImageData(fimg, 0, 0);

  G = {
    p, P, filled, byColor, remain, sel: -1, z: 1, ox: 0, oy: 0, peek: false,
    nFilled: filled.reduce((a, b) => a + b, 0), fc, fctx, img: fctx.createImageData(P.W, P.H),
    final, segs: buildSegs(P), flash: null, pulse: null, done: false,
  };
  G.done = G.nFilled === P.count;
  for (let r = 0; r < P.count; r++) paintRegion(r);
  $('#ptitle').textContent = p.title;
  $('#gallery').classList.add('hidden');
  $('#play').classList.remove('hidden');
  buildPalette();
  const first = remain.findIndex((n) => n > 0);
  select(first >= 0 ? first : 0);
  resize();
  fit();
  updateProgress();
  window.scrollTo(0, 0);
}

function buildSegs(P) {
  const { W, H, map } = P, a = [];
  for (let x = 0; x < W - 1; x++) {
    let y0 = -1;
    for (let y = 0; y <= H; y++) {
      const b = y < H && map[y * W + x] !== map[y * W + x + 1];
      if (b && y0 < 0) y0 = y;
      if (!b && y0 >= 0) { a.push(x + 1, y0, x + 1, y); y0 = -1; }
    }
  }
  for (let y = 0; y < H - 1; y++) {
    let x0 = -1;
    for (let x = 0; x <= W; x++) {
      const b = x < W && map[y * W + x] !== map[(y + 1) * W + x];
      if (b && x0 < 0) x0 = x;
      if (!b && x0 >= 0) { a.push(x0, y + 1, x, y + 1); x0 = -1; }
    }
  }
  return Float32Array.from(a);
}

function paintRegion(r) {
  const { P, img } = G, d = img.data;
  const c = G.filled[r] ? P.palette[P.rcol[r]] : P.rcol[r] === G.sel ? HL : [255, 255, 255];
  for (let k = P.start[r]; k < P.start[r + 1]; k++) {
    const i = P.order[k] * 4;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
}
const flushFill = () => G.fctx.putImageData(G.img, 0, 0);

function buildPalette() {
  const el = $('#palette');
  el.innerHTML = '';
  G.P.palette.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'sw';
    b.style.setProperty('--c', `rgb(${c})`);
    b.style.setProperty('--tc', textColor(c));
    b.innerHTML = `<span class="num">${i + 1}</span><span class="cnt"></span>`;
    b.onclick = () => select(i);
    el.append(b);
  });
  updatePalette();
}

function updatePalette() {
  [...$('#palette').children].forEach((b, i) => {
    b.classList.toggle('sel', i === G.sel);
    b.classList.toggle('fin', G.remain[i] === 0);
    b.querySelector('.cnt').textContent = G.remain[i];
  });
}

function select(i) {
  const old = G.sel;
  G.sel = i;
  for (const c of [old, i]) if (c >= 0) for (const r of G.byColor[c]) if (!G.filled[r]) paintRegion(r);
  flushFill();
  updatePalette();
  $('#palette').children[i]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  req();
}

function updateProgress() {
  const pct = Math.floor((G.nFilled / G.P.count) * 100);
  $('#pct').textContent = pct + '%';
  $('#progfill').style.width = pct + '%';
}

function save() {
  const filled = [];
  for (let r = 0; r < G.P.count; r++) if (G.filled[r]) filled.push(r);
  store.setProg(G.p.id, { n: G.P.count, sig: G.P.sig, filled, done: G.done });
}

function fillRegion(r) {
  const c = G.P.rcol[r];
  G.filled[r] = 1;
  G.remain[c]--;
  G.nFilled++;
  paintRegion(r);
  flushFill();
  G.pulse = { r, t: performance.now(), fill: true };
  updateProgress();
  if (G.remain[c] === 0) {
    let next = -1;
    for (let k = 1; k <= G.P.palette.length; k++) {
      const j = (c + k) % G.P.palette.length;
      if (G.remain[j] > 0) { next = j; break; }
    }
    if (next >= 0) select(next); else updatePalette();
  } else updatePalette();
  if (G.nFilled === G.P.count) { G.done = true; save(); setTimeout(complete, 350); } else save();
  req();
}

/* ---------- 表示 ---------- */
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth, h = cv.clientHeight;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  G && req();
}
function fit() {
  const w = cv.clientWidth, h = cv.clientHeight;
  G.z = Math.min(w / G.P.W, h / G.P.H) * 0.94;
  G.minZ = G.z * 0.7;
  G.ox = (w - G.P.W * G.z) / 2;
  G.oy = (h - G.P.H * G.z) / 2;
  req();
}
function clampView() {
  const w = cv.clientWidth, h = cv.clientHeight;
  G.z = Math.min(40, Math.max(G.minZ, G.z));
  G.ox = Math.min(w * 0.6, Math.max(w * 0.4 - G.P.W * G.z, G.ox));
  G.oy = Math.min(h * 0.6, Math.max(h * 0.4 - G.P.H * G.z, G.oy));
}
function zoomAt(f, cx, cy) {
  const nz = Math.min(40, Math.max(G.minZ, G.z * f));
  G.ox = cx - ((cx - G.ox) * nz) / G.z;
  G.oy = cy - ((cy - G.oy) * nz) / G.z;
  G.z = nz;
}
function req() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(draw);
}

function draw() {
  rafPending = false;
  if (!G) return;
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth, h = cv.clientHeight;
  const { P, z, ox, oy } = G;
  const now = performance.now();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#ebe7e0';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,.08)';
  ctx.fillRect(ox + 2, oy + 3, P.W * z, P.H * z);
  ctx.imageSmoothingEnabled = false;
  const showFinal = G.peek || G.done;
  ctx.drawImage(showFinal ? G.final : G.fc, ox, oy, P.W * z, P.H * z);
  let hidden = 0, animating = false;

  if (!showFinal) {
    // 境界線
    const x0 = -ox / z, y0 = -oy / z, x1 = (w - ox) / z, y1 = (h - oy) / z;
    const s = G.segs;
    ctx.beginPath();
    for (let i = 0; i < s.length; i += 4) {
      const ax = s[i], ay = s[i + 1], bx = s[i + 2], by = s[i + 3];
      if (bx < x0 || ax > x1 || by < y0 || ay > y1) continue;
      ctx.moveTo(ox + ax * z, oy + ay * z);
      ctx.lineTo(ox + bx * z, oy + by * z);
    }
    ctx.strokeStyle = 'rgba(70,78,100,.55)';
    ctx.lineWidth = Math.max(0.5, Math.min(1.4, z * 0.12));
    ctx.stroke();

    // 番号
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fl = G.flash && now - G.flash.t < 500 ? G.flash.r : -1;
    if (fl >= 0) animating = true;
    let lastFont = '';
    for (let r = 0; r < P.count; r++) {
      if (G.filled[r]) continue;
      const n = P.rcol[r] + 1;
      let fs = P.lr[r] * z * (n >= 10 ? 1.05 : 1.35);
      if (fs > 34) fs = 34;
      const sx = ox + P.lx[r] * z, sy = oy + P.ly[r] * z;
      if (sx < -40 || sy < -40 || sx > w + 40 || sy > h + 40) continue;
      if (fs < 6.5) { hidden++; continue; }
      const isSel = P.rcol[r] === G.sel;
      const font = `${isSel ? 800 : 500} ${fs.toFixed(1)}px system-ui, sans-serif`;
      if (font !== lastFont) { ctx.font = font; lastFont = font; }
      ctx.fillStyle = r === fl ? '#e63946' : isSel ? '#22253a' : '#7d8396';
      ctx.fillText(n, sx, sy + fs * 0.04);
    }
  }

  // ヒント・塗った時のリング
  if (G.pulse) {
    const t = (now - G.pulse.t) / (G.pulse.fill ? 350 : 1400);
    if (t < 1) {
      animating = true;
      const r = G.pulse.r;
      const sx = ox + P.lx[r] * z, sy = oy + P.ly[r] * z;
      const rad = Math.max(10, P.lr[r] * z) * (G.pulse.fill ? 1 + t * 1.5 : 1.6 + Math.sin(t * Math.PI * 4) * 0.4);
      ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = G.pulse.fill ? `rgba(255,255,255,${1 - t})` : `rgba(230,57,70,${1 - t * 0.6})`;
      ctx.lineWidth = G.pulse.fill ? 3 : 3.5;
      ctx.stroke();
    } else G.pulse = null;
  }
  if (G.anim) {
    const a = G.anim, t = Math.min(1, (now - a.t) / 450), e = 1 - Math.pow(1 - t, 3);
    G.z = a.z0 + (a.z1 - a.z0) * e;
    G.ox = a.cx - a.lx * G.z; G.oy = a.cy - a.ly * G.z;
    if (t >= 1) G.anim = null;
    animating = true;
  }
  $('#tip').classList.toggle('hidden', hidden < 5 || G.tipSeen);
  if (animating) req();
}

/* ---------- 入力 ---------- */
const ptrs = new Map();
let tap = null, pinch = null;
const pos = (e) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };

cv.addEventListener('pointerdown', (e) => {
  if (!G) return;
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, pos(e));
  G.anim = null;
  if (ptrs.size === 1) { const p = pos(e); tap = { x: p.x, y: p.y, t: performance.now(), moved: false }; }
  else { tap = null; pinch = null; }
});
cv.addEventListener('pointermove', (e) => {
  if (!G || !ptrs.has(e.pointerId)) return;
  const prev = ptrs.get(e.pointerId), cur = pos(e);
  ptrs.set(e.pointerId, cur);
  if (ptrs.size === 1) {
    if (tap && !tap.moved && Math.hypot(cur.x - tap.x, cur.y - tap.y) > 8) tap.moved = true;
    if (!tap || tap.moved) { G.ox += cur.x - prev.x; G.oy += cur.y - prev.y; clampView(); req(); }
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (pinch) {
      zoomAt(d / pinch.d, m.x, m.y);
      G.ox += m.x - pinch.m.x; G.oy += m.y - pinch.m.y;
      clampView();
      G.tipSeen = true;
      req();
    }
    pinch = { d, m };
  }
});
const up = (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (e.type === 'pointerup' && tap && !tap.moved && ptrs.size === 0 && performance.now() - tap.t < 700) handleTap(tap.x, tap.y);
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 0) tap = null;
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => {
  if (!G) return;
  e.preventDefault();
  const p = pos(e);
  zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), p.x, p.y);
  clampView();
  G.tipSeen = true;
  req();
}, { passive: false });

function handleTap(sx, sy) {
  if (G.done || G.sel < 0) return;
  const { P } = G;
  const lx = (sx - G.ox) / G.z, ly = (sy - G.oy) / G.z;
  if (lx < 0 || ly < 0 || lx >= P.W || ly >= P.H) return;
  const r = P.map[(ly | 0) * P.W + (lx | 0)];
  if (!G.filled[r] && P.rcol[r] === G.sel) { fillRegion(r); return; }
  // 指のズレを許容: 近くに選択色の未塗り領域があればそれを塗る
  const rad = Math.min(5, Math.ceil(9 / G.z));
  let best = -1, bd = Infinity;
  for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
    const x = (lx | 0) + dx, y = (ly | 0) + dy;
    if (x < 0 || y < 0 || x >= P.W || y >= P.H) continue;
    const q = P.map[y * P.W + x], dd = dx * dx + dy * dy;
    if (!G.filled[q] && P.rcol[q] === G.sel && dd < bd) { bd = dd; best = q; }
  }
  if (best >= 0 && bd <= rad * rad) { fillRegion(best); return; }
  if (!G.filled[r]) {
    G.flash = { r, t: performance.now() };
    navigator.vibrate?.(30);
    req();
  }
}

function hint() {
  if (!G || G.done) return;
  let c = G.sel;
  if (c < 0 || G.remain[c] === 0) { c = G.remain.findIndex((n) => n > 0); if (c < 0) return; select(c); }
  const cx = cv.clientWidth / 2, cy = cv.clientHeight / 2;
  // 画面中央から一番近い未塗り領域
  const lcx = (cx - G.ox) / G.z, lcy = (cy - G.oy) / G.z;
  let best = -1, bd = Infinity;
  for (const r of G.byColor[c]) {
    if (G.filled[r]) continue;
    const d = (G.P.lx[r] - lcx) ** 2 + (G.P.ly[r] - lcy) ** 2;
    if (d < bd) { bd = d; best = r; }
  }
  if (best < 0) return;
  const z1 = Math.min(40, Math.max(G.z, 20 / Math.max(1, G.P.lr[best])));
  // 画面中央に best が来るよう補間
  const sx0 = G.ox + G.P.lx[best] * G.z, sy0 = G.oy + G.P.ly[best] * G.z;
  const start = performance.now();
  const z0 = G.z;
  const step = () => {
    const t = Math.min(1, (performance.now() - start) / 450), e = 1 - Math.pow(1 - t, 3);
    G.z = z0 + (z1 - z0) * e;
    const px = sx0 + (cx - sx0) * e, py = sy0 + (cy - sy0) * e;
    G.ox = px - G.P.lx[best] * G.z; G.oy = py - G.P.ly[best] * G.z;
    req();
    if (t < 1) requestAnimationFrame(step);
    else { G.pulse = { r: best, t: performance.now(), fill: false }; req(); }
  };
  step();
}

/* ---------- 完成 ---------- */
function complete() {
  const { P } = G;
  const s = Math.max(1, Math.floor(1200 / Math.max(P.W, P.H)));
  const dc = $('#donecv');
  dc.width = P.W * s; dc.height = P.H * s;
  const x = dc.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(G.final, 0, 0, dc.width, dc.height);
  $('#done').classList.remove('hidden');
  const box = $('#confetti');
  box.innerHTML = '';
  for (let i = 0; i < 70; i++) {
    const el = document.createElement('i');
    el.style.left = Math.random() * 100 + 'vw';
    el.style.background = `rgb(${P.palette[i % P.palette.length]})`;
    el.style.animationDuration = 1.8 + Math.random() * 1.8 + 's';
    el.style.animationDelay = Math.random() * 0.6 + 's';
    box.append(el);
  }
  setTimeout(() => { box.innerHTML = ''; }, 4500);
  req();
}

function backToGallery() {
  G = null;
  $('#done').classList.add('hidden');
  $('#confetti').innerHTML = '';
  $('#play').classList.add('hidden');
  $('#gallery').classList.remove('hidden');
  renderGallery();
}

$('#back').onclick = backToGallery;
$('#dback').onclick = backToGallery;
$('#dclose').onclick = () => $('#done').classList.add('hidden');
$('#hint').onclick = hint;
$('#reset').onclick = () => {
  if (!G || !confirm('最初からやり直しますか?')) return;
  store.delProg(G.p.id);
  startPlay(G.p, G.P);
};
$('#dl').onclick = () => {
  const a = document.createElement('a');
  a.download = `${G?.p.title || 'nurie'}.png`;
  a.href = $('#donecv').toDataURL('image/png');
  a.click();
};
const peek = (on) => { if (G && !G.done) { G.peek = on; req(); } };
const pk = $('#peek');
pk.addEventListener('pointerdown', (e) => { e.preventDefault(); peek(true); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) pk.addEventListener(ev, () => peek(false));
pk.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', () => { if (G) { resize(); clampView(); req(); } });
window.addEventListener('keydown', (e) => {
  if (!G) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 9 && n <= G.P.palette.length) select(n - 1);
  if (e.key === '+' || e.key === '=') { zoomAt(1.25, cv.clientWidth / 2, cv.clientHeight / 2); clampView(); req(); }
  if (e.key === '-') { zoomAt(0.8, cv.clientWidth / 2, cv.clientHeight / 2); clampView(); req(); }
});

window.__pbn = { get G() { return G; }, fillRegion, generate };
renderGallery();
loadRepoPictures().then(() => { if (repoPics.length && !G) renderGallery(); });
