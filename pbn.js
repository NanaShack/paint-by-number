// 画像 → 番号付き塗り絵(領域分割)を生成するエンジン
// AI等は使わず、k-means減色 + 連結成分 + ボロノイ細分化 で作る

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cdist(px, i, c, j) {
  const dr = px[i] - c[j], dg = px[i + 1] - c[j + 1], db = px[i + 2] - c[j + 2];
  return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
}

function nearest(px, i, C, k) {
  let best = 0, bd = Infinity;
  for (let j = 0; j < k; j++) {
    const d = cdist(px, i, C, j * 3);
    if (d < bd) { bd = d; best = j; }
  }
  return best;
}

function kmeans(px, N, K, R) {
  const step = Math.max(1, Math.floor(N / 9000));
  const S = [];
  for (let i = 0; i < N; i += step) S.push(i * 3);
  const n = S.length;
  const C = new Float32Array(K * 3);
  const f = S[Math.floor(R() * n)];
  C.set(px.subarray(f, f + 3), 0);
  const D = new Float64Array(n).fill(Infinity);
  let k = 1;
  for (; k < K; k++) {
    let sum = 0;
    for (let s = 0; s < n; s++) {
      const d = cdist(px, S[s], C, (k - 1) * 3);
      if (d < D[s]) D[s] = d;
      sum += D[s];
    }
    if (sum < 1) break;
    let t = R() * sum, s = 0;
    for (; s < n - 1; s++) { t -= D[s]; if (t <= 0) break; }
    C.set(px.subarray(S[s], S[s] + 3), k * 3);
  }
  const sums = new Float64Array(k * 4);
  for (let it = 0; it < 14; it++) {
    sums.fill(0);
    for (let s = 0; s < n; s++) {
      const i = S[s], j = nearest(px, i, C, k) * 4;
      sums[j] += px[i]; sums[j + 1] += px[i + 1]; sums[j + 2] += px[i + 2]; sums[j + 3]++;
    }
    for (let j = 0; j < k; j++) {
      const c = sums[j * 4 + 3];
      if (c > 0) { C[j * 3] = sums[j * 4] / c; C[j * 3 + 1] = sums[j * 4 + 1] / c; C[j * 3 + 2] = sums[j * 4 + 2] / c; }
    }
  }
  return { C, k };
}

function modeFilter(m, W, H, K) {
  const out = new Uint8Array(m.length);
  const cnt = new Int32Array(K);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      cnt.fill(0);
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy; if (yy < 0 || yy >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx; if (xx < 0 || xx >= W) continue;
          cnt[m[yy * W + xx]]++;
        }
      }
      const p = y * W + x;
      let best = m[p], bc = cnt[best];
      for (let k = 0; k < K; k++) if (cnt[k] > bc) { bc = cnt[k]; best = k; }
      out[p] = best;
    }
  }
  return out;
}

// 同じ値の4近傍連結成分
function label(src, W, H) {
  const N = W * H, map = new Int32Array(N).fill(-1), stack = new Int32Array(N);
  let n = 0;
  for (let p = 0; p < N; p++) {
    if (map[p] >= 0) continue;
    const v = src[p];
    map[p] = n;
    let sp = 0;
    stack[sp++] = p;
    while (sp) {
      const q = stack[--sp], x = q % W;
      if (x > 0 && map[q - 1] < 0 && src[q - 1] === v) { map[q - 1] = n; stack[sp++] = q - 1; }
      if (x < W - 1 && map[q + 1] < 0 && src[q + 1] === v) { map[q + 1] = n; stack[sp++] = q + 1; }
      if (q >= W && map[q - W] < 0 && src[q - W] === v) { map[q - W] = n; stack[sp++] = q - W; }
      if (q + W < N && map[q + W] < 0 && src[q + W] === v) { map[q + W] = n; stack[sp++] = q + W; }
    }
    n++;
  }
  return { map, count: n };
}

function compact(map, count, rcol) {
  const id = new Int32Array(count).fill(-1);
  const nc = [];
  let n = 0;
  for (let p = 0; p < map.length; p++) {
    const r = map[p];
    if (id[r] < 0) { id[r] = n++; nc.push(rcol[r]); }
    map[p] = id[r];
  }
  return { map, count: n, rcol: Int32Array.from(nc) };
}

// 小さすぎる領域を隣に吸収。sliverA未満で同色の隣がある領域(細分化の切れ端)も同色側へ吸収
function mergeSmall(map, count, rcol, W, H, minA, sliverA = 0) {
  for (let pass = 0; pass < 12; pass++) {
    const area = new Int32Array(count);
    for (let p = 0; p < map.length; p++) area[map[p]]++;
    const cand = new Uint8Array(count);
    let any = false;
    for (let r = 0; r < count; r++) {
      if (area[r] === 0) continue;
      if (area[r] < minA) { cand[r] = 1; any = true; }
      else if (area[r] < sliverA) { cand[r] = 2; any = true; }
    }
    if (!any) break;
    const nb = new Map();
    const add = (a, b) => {
      let m = nb.get(a);
      if (!m) { m = new Map(); nb.set(a, m); }
      m.set(b, (m.get(b) || 0) + 1);
    };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = y * W + x, a = map[p];
        if (x < W - 1) { const b = map[p + 1]; if (a !== b) { if (cand[a]) add(a, b); if (cand[b]) add(b, a); } }
        if (y < H - 1) { const b = map[p + W]; if (a !== b) { if (cand[a]) add(a, b); if (cand[b]) add(b, a); } }
      }
    }
    const par = new Int32Array(count);
    for (let i = 0; i < count; i++) par[i] = i;
    const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    let merged = false;
    for (const [a, m] of nb) {
      let best = -1, bs = -1;
      for (const [b, c] of m) {
        if (cand[a] === 2 && rcol[b] !== rcol[a]) continue;
        const s = c * (cand[b] ? 1 : 4) * (rcol[b] === rcol[a] ? 2 : 1);
        if (s > bs) { bs = s; best = b; }
      }
      if (best >= 0) {
        const ra = find(a), rb = find(best);
        if (ra !== rb) { par[ra] = rb; merged = true; }
      }
    }
    if (!merged) break;
    const bestA = new Int32Array(count).fill(-1), col = new Int32Array(count);
    for (let r = 0; r < count; r++) {
      if (area[r] === 0) continue;
      const t = find(r);
      if (area[r] > bestA[t]) { bestA[t] = area[r]; col[t] = rcol[r]; }
    }
    for (let p = 0; p < map.length; p++) map[p] = find(map[p]);
    for (let r = 0; r < count; r++) if (bestA[r] >= 0) rcol[r] = col[r];
  }
  return compact(map, count, rcol);
}

// 大きな領域をジッター付き格子のボロノイで細かいピースに分割
function subdivide(map, count, rcol, W, H, piece, R) {
  const N = W * H;
  const area = new Int32Array(count);
  for (let p = 0; p < N; p++) area[map[p]]++;
  const s = Math.sqrt(piece);
  const gw = Math.ceil(W / s) + 1, gh = Math.ceil(H / s) + 1;
  const sx = new Float32Array(gw * gh), sy = new Float32Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const i = gy * gw + gx;
    sx[i] = (gx + 0.5 + (R() - 0.5) * 0.9) * s;
    sy[i] = (gy + 0.5 + (R() - 0.5) * 0.9) * s;
  }
  const S = gw * gh + 1;
  const key = new Int32Array(N);
  const thr = piece * 1.6;
  for (let p = 0; p < N; p++) {
    const r = map[p];
    if (area[r] <= thr) { key[p] = r * S + S - 1; continue; }
    const x = (p % W) + 0.5, y = ((p / W) | 0) + 0.5;
    const cx = Math.floor(x / s), cy = Math.floor(y / s);
    let best = 0, bd = Infinity;
    for (let dy = -1; dy <= 1; dy++) {
      const yy = cy + dy; if (yy < 0 || yy >= gh) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const xx = cx + dx; if (xx < 0 || xx >= gw) continue;
        const i = yy * gw + xx, ddx = sx[i] - x, ddy = sy[i] - y, d = ddx * ddx + ddy * ddy;
        if (d < bd) { bd = d; best = i; }
      }
    }
    key[p] = r * S + best;
  }
  const L = label(key, W, H);
  const nc = new Int32Array(L.count).fill(-1);
  for (let p = 0; p < N; p++) { const r = L.map[p]; if (nc[r] < 0) nc[r] = rcol[Math.floor(key[p] / S)]; }
  return { map: L.map, count: L.count, rcol: nc };
}

function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

export function generate(img, opt = {}) {
  const { colors = 12, piece = 250, seed = 7, minArea = 14 } = opt;
  const W = img.width, H = img.height, N = W * H, d = img.data;
  const R = rng(seed);
  const px = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = d[i * 4 + 3] / 255;
    px[i * 3] = d[i * 4] * a + 255 * (1 - a);
    px[i * 3 + 1] = d[i * 4 + 1] * a + 255 * (1 - a);
    px[i * 3 + 2] = d[i * 4 + 2] * a + 255 * (1 - a);
  }
  const { C, k } = kmeans(px, N, colors, R);
  let cm = new Uint8Array(N);
  for (let i = 0; i < N; i++) cm[i] = nearest(px, i * 3, C, k);
  cm = modeFilter(cm, W, H, k);
  cm = modeFilter(cm, W, H, k);

  const L = label(cm, W, H);
  const rc0 = new Int32Array(L.count);
  for (let p = 0; p < N; p++) rc0[L.map[p]] = cm[p];
  let reg = mergeSmall(L.map, L.count, rc0, W, H, minArea);
  reg = subdivide(reg.map, reg.count, reg.rcol, W, H, piece, R);
  reg = mergeSmall(reg.map, reg.count, reg.rcol, W, H, minArea, piece * 0.3);
  const { map, count } = reg;

  // パレットの整理(使われた色だけ、色相順に番号付け)
  const used = [...new Set(reg.rcol)];
  const info = used.map((c) => {
    const rgb = [Math.round(C[c * 3]), Math.round(C[c * 3 + 1]), Math.round(C[c * 3 + 2])];
    const [h, s, l] = hsl(rgb);
    return { c, rgb, key: s < 0.15 ? -1 + l * 0.5 : h + l * 0.01 };
  });
  info.sort((a, b) => a.key - b.key);
  const remap = new Int32Array(k).fill(-1);
  info.forEach((o, i) => { remap[o.c] = i; });
  const palette = info.map((o) => o.rgb);
  const rcol = new Uint8Array(count);
  for (let r = 0; r < count; r++) rcol[r] = remap[reg.rcol[r]];

  // 番号の位置: 領域内で境界から最も遠い点(距離変換)
  const dist = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x, m = map[p];
    const border = x === 0 || y === 0 || x === W - 1 || y === H - 1 ||
      map[p - 1] !== m || map[p + 1] !== m || map[p - W] !== m || map[p + W] !== m;
    dist[p] = border ? 1 : 1e9;
  }
  const D2 = Math.SQRT2;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = y * W + x; if (dist[p] <= 1) continue;
    const m = map[p]; let v = dist[p];
    if (dist[p - 1] + 1 < v) v = dist[p - 1] + 1;
    if (dist[p - W] + 1 < v) v = dist[p - W] + 1;
    if (map[p - W - 1] === m && dist[p - W - 1] + D2 < v) v = dist[p - W - 1] + D2;
    if (map[p - W + 1] === m && dist[p - W + 1] + D2 < v) v = dist[p - W + 1] + D2;
    dist[p] = v;
  }
  for (let y = H - 2; y >= 1; y--) for (let x = W - 2; x >= 1; x--) {
    const p = y * W + x; if (dist[p] <= 1) continue;
    const m = map[p]; let v = dist[p];
    if (dist[p + 1] + 1 < v) v = dist[p + 1] + 1;
    if (dist[p + W] + 1 < v) v = dist[p + W] + 1;
    if (map[p + W + 1] === m && dist[p + W + 1] + D2 < v) v = dist[p + W + 1] + D2;
    if (map[p + W - 1] === m && dist[p + W - 1] + D2 < v) v = dist[p + W - 1] + D2;
    dist[p] = v;
  }
  const lx = new Float32Array(count), ly = new Float32Array(count), lr = new Float32Array(count);
  for (let p = 0; p < N; p++) {
    const r = map[p];
    if (dist[p] > lr[r]) { lr[r] = dist[p]; lx[r] = (p % W) + 0.5; ly[r] = ((p / W) | 0) + 0.5; }
  }

  // 領域ごとのピクセル一覧
  const start = new Int32Array(count + 1);
  for (let p = 0; p < N; p++) start[map[p] + 1]++;
  for (let r = 0; r < count; r++) start[r + 1] += start[r];
  const order = new Int32Array(N), pos = start.slice(0, count);
  for (let p = 0; p < N; p++) order[pos[map[p]]++] = p;

  return { W, H, map, count, rcol, palette, lx, ly, lr, order, start, sig: `${W}x${H}-${count}-${palette.length}` };
}
