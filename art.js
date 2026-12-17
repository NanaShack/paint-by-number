// 収録イラスト(すべてコードで描くオリジナル)。300x300 の座標で描く
const TAU = Math.PI * 2;
const lg = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [o, col] of st) g.addColorStop(o, col); return g; };
const circ = (c, x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); };
const ell = (c, x, y, rx, ry, rot, f) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = f; c.fill(); };
const rect = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const poly = (c, pts, f) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = f; c.fill(); };

function cloud(c, x, y, s, a, b) {
  ell(c, x, y + 6 * s, 42 * s, 13 * s, 0, b);
  circ(c, x - 18 * s, y, 15 * s, a); circ(c, x + 2 * s, y - 8 * s, 20 * s, a); circ(c, x + 22 * s, y + 1 * s, 14 * s, a);
}

function sunset(c) {
  rect(c, 0, 0, 300, 175, lg(c, 0, 0, 0, 175, [[0, '#26235e'], [0.4, '#7b3a7e'], [0.65, '#d9576b'], [0.85, '#f39a50'], [1, '#fcd47c']]));
  ell(c, 70, 60, 50, 9, 0, '#4c3a80'); ell(c, 95, 52, 30, 8, 0, '#4c3a80');
  ell(c, 230, 95, 55, 8, 0, '#c4547a'); ell(c, 205, 88, 28, 7, 0, '#c4547a');
  ell(c, 60, 128, 40, 6, 0, '#ee8a5c'); ell(c, 250, 140, 34, 5, 0, '#f7b46a');
  circ(c, 150, 172, 40, '#ffe08a'); circ(c, 150, 172, 27, '#fff2c2');
  c.beginPath(); c.moveTo(0, 173); c.quadraticCurveTo(30, 148, 70, 158); c.quadraticCurveTo(96, 165, 112, 173); c.closePath(); c.fillStyle = '#3b2552'; c.fill();
  rect(c, 0, 172, 300, 128, lg(c, 0, 172, 0, 300, [[0, '#4a4f8e'], [0.5, '#2b3470'], [1, '#151b45']]));
  for (let i = 0; i < 7; i++) {
    const w = 80 - i * 9, y = 178 + i * 13;
    rect(c, 150 - w / 2 + (i % 2 ? 7 : -7), y, w, 5, i < 3 ? '#ffd98a' : '#f3a35c');
  }
  c.strokeStyle = '#6a6fb0'; c.lineWidth = 3; c.lineCap = 'round';
  for (const [x, y] of [[40, 200], [70, 230], [30, 262], [250, 262], [220, 282], [90, 285], [270, 205]]) {
    c.beginPath(); c.moveTo(x - 12, y); c.quadraticCurveTo(x, y - 6, x + 12, y); c.stroke();
  }
  poly(c, [[198, 228], [264, 228], [253, 243], [209, 243]], '#1a1230');
  rect(c, 229, 168, 4, 60, '#1a1230');
  poly(c, [[234, 170], [234, 224], [263, 224]], '#2e2150');
  poly(c, [[227, 178], [227, 224], [203, 224]], '#4a3577');
  c.strokeStyle = '#221838'; c.lineWidth = 3;
  for (const [x, y, s] of [[90, 95, 9], [112, 84, 7], [205, 45, 8], [180, 58, 6]]) {
    c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s / 2, y - s * 0.7, x, y); c.quadraticCurveTo(x + s / 2, y - s * 0.7, x + s, y); c.stroke();
  }
}

function weed(c, x, y, h, col, dir) {
  c.beginPath(); c.moveTo(x - 7, y);
  c.bezierCurveTo(x - 22 * dir, y - h * 0.35, x + 20 * dir, y - h * 0.65, x + 4 * dir, y - h);
  c.bezierCurveTo(x + 30 * dir, y - h * 0.62, x - 4 * dir, y - h * 0.32, x + 8, y);
  c.closePath(); c.fillStyle = col; c.fill();
}

function fish(c, x, y, s, flip, body) {
  c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
  const fin = '#fbad7a';
  c.beginPath(); c.moveTo(-38, 0); c.quadraticCurveTo(-70, -42, -94, -36); c.quadraticCurveTo(-72, -10, -82, 0);
  c.quadraticCurveTo(-72, 10, -92, 38); c.quadraticCurveTo(-66, 40, -38, 0); c.fillStyle = fin; c.fill();
  c.beginPath(); c.moveTo(-18, -24); c.quadraticCurveTo(-2, -56, 24, -26); c.closePath(); c.fillStyle = fin; c.fill();
  c.beginPath(); c.moveTo(2, 22); c.quadraticCurveTo(-4, 44, -22, 42); c.quadraticCurveTo(-12, 30, -10, 20); c.closePath(); c.fillStyle = fin; c.fill();
  ell(c, 0, 0, 46, 30, 0, body);
  ell(c, 8, 13, 30, 12, 0.08, '#ffd2a6');
  ell(c, -14, -9, 15, 10, 0.2, '#d9441b');
  circ(c, 26, -7, 8.5, '#ffffff'); circ(c, 28, -7, 4.8, '#1d1d2b');
  c.restore();
}

function goldfish(c) {
  rect(c, 0, 0, 300, 300, lg(c, 0, 0, 0, 300, [[0, '#c4ecf6'], [0.6, '#74c6de'], [1, '#3f9cbc']]));
  poly(c, [[40, 0], [82, 0], [160, 300], [118, 300]], '#d9f4fb');
  poly(c, [[172, 0], [198, 0], [252, 300], [226, 300]], '#d9f4fb');
  c.beginPath(); c.moveTo(0, 262); c.quadraticCurveTo(150, 240, 300, 258); c.lineTo(300, 300); c.lineTo(0, 300); c.closePath(); c.fillStyle = '#ead7a4'; c.fill();
  for (const [x, y, rx, ry, col] of [[40, 282, 15, 9, '#b98d64'], [72, 290, 11, 7, '#7d6150'], [232, 282, 17, 10, '#cdb58f'], [264, 291, 12, 7, '#7d6150'], [150, 290, 13, 8, '#b98d64'], [190, 286, 8, 6, '#cdb58f']]) ell(c, x, y, rx, ry, 0, col);
  weed(c, 28, 268, 125, '#3e9a5c', 1); weed(c, 56, 268, 85, '#6cc47e', -1);
  weed(c, 270, 265, 140, '#3e9a5c', -1); weed(c, 244, 265, 82, '#6cc47e', 1);
  for (const [x, y, r] of [[200, 40, 7], [212, 22, 5], [190, 70, 4], [60, 60, 6], [72, 38, 4], [150, 230, 5]]) {
    circ(c, x, y, r, '#f2fcff');
  }
  fish(c, 122, 118, 1, false, '#f4622a');
  fish(c, 198, 196, 0.72, true, '#f7882f');
}

function flower(c, x, y, r) {
  rect(c, x - 3, y, 6, 300 - y, '#3d8a3b');
  ell(c, x - r * 0.65, y + r * 1.6, r * 0.6, r * 0.24, -0.5, '#57a64a');
  ell(c, x + r * 0.65, y + r * 2.3, r * 0.6, r * 0.24, 0.5, '#57a64a');
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; ell(c, x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74, r * 0.44, r * 0.16, a, '#f39a16'); }
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU; ell(c, x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64, r * 0.4, r * 0.14, a, '#ffd02b'); }
  circ(c, x, y, r * 0.42, '#6a3d1c'); circ(c, x, y, r * 0.25, '#94622f');
}

function sunflowers(c) {
  rect(c, 0, 0, 300, 300, lg(c, 0, 0, 0, 220, [[0, '#6fbff0'], [1, '#dcf2fc']]));
  cloud(c, 70, 52, 1.1, '#ffffff', '#e4f0f8'); cloud(c, 225, 80, 0.85, '#ffffff', '#e4f0f8');
  ell(c, 60, 250, 170, 70, 0, '#8ccf6d'); ell(c, 262, 262, 170, 80, 0, '#5fae52');
  rect(c, 0, 262, 300, 40, '#4b9445');
  flower(c, 80, 150, 36); flower(c, 205, 122, 46); flower(c, 145, 218, 30); flower(c, 258, 218, 27); flower(c, 28, 228, 22);
}

function star(c, x, y, s, f) {
  poly(c, [[x, y - s], [x + s * 0.3, y - s * 0.3], [x + s, y], [x + s * 0.3, y + s * 0.3], [x, y + s], [x - s * 0.3, y + s * 0.3], [x - s, y], [x - s * 0.3, y - s * 0.3]], f);
}

function nightcat(c) {
  rect(c, 0, 0, 300, 300, lg(c, 0, 0, 0, 260, [[0, '#0c1238'], [0.6, '#24316d'], [1, '#3e4d90']]));
  circ(c, 205, 92, 54, '#f9eab0');
  circ(c, 188, 78, 11, '#eedb92'); circ(c, 224, 112, 8, '#eedb92'); circ(c, 216, 66, 6, '#eedb92');
  for (const [x, y, s] of [[30, 40, 7], [72, 92, 5], [122, 30, 8], [40, 150, 6], [140, 108, 5], [272, 30, 6], [282, 168, 7], [105, 165, 5], [160, 60, 4]]) star(c, x, y, s, '#fff4c4');
  rect(c, 0, 186, 62, 114, '#151c40'); rect(c, 56, 160, 52, 140, '#1d2752'); rect(c, 246, 176, 54, 124, '#151c40');
  for (const [x, y] of [[12, 200], [36, 200], [12, 226], [66, 176], [88, 176], [88, 204], [258, 190], [280, 190], [258, 218]]) rect(c, x, y, 11, 14, '#f4c24f');
  poly(c, [[0, 248], [150, 214], [300, 248], [300, 300], [0, 300]], '#3a2f52');
  c.strokeStyle = '#2a2140'; c.lineWidth = 3;
  for (const y of [262, 280]) { c.beginPath(); c.moveTo(0, y); c.lineTo(300, y); c.stroke(); }
  const k = '#06060c';
  ell(c, 170, 208, 20, 24, 0, k); circ(c, 170, 178, 15, k);
  poly(c, [[158, 172], [160, 154], [169, 166]], k); poly(c, [[182, 172], [180, 154], [171, 166]], k);
  c.strokeStyle = k; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(186, 226); c.quadraticCurveTo(214, 226, 208, 196); c.stroke();
  ell(c, 164, 177, 3.5, 2.5, 0, '#ffd94a'); ell(c, 176, 177, 3.5, 2.5, 0, '#ffd94a');
}

function balloon(c, x, y, r, cols) {
  c.save();
  c.beginPath(); c.arc(x, y, r, Math.PI * 0.8, Math.PI * 2.2); c.lineTo(x + r * 0.3, y + r * 1.22); c.lineTo(x - r * 0.3, y + r * 1.22); c.closePath();
  c.clip();
  const m = 7;
  for (let i = 0; i < m; i++) ell(c, x, y + r * 0.1, r * (1 - i / m) * 1.08, r * 1.5, 0, cols[i % cols.length]);
  c.restore();
  rect(c, x - r * 0.3, y + r * 1.18, r * 0.6, Math.max(3, r * 0.08), '#5b3a1c');
  c.strokeStyle = '#5b3a1c'; c.lineWidth = Math.max(1.5, r * 0.035);
  c.beginPath(); c.moveTo(x - r * 0.28, y + r * 1.24); c.lineTo(x - r * 0.18, y + r * 1.45); c.moveTo(x + r * 0.28, y + r * 1.24); c.lineTo(x + r * 0.18, y + r * 1.45); c.stroke();
  rect(c, x - r * 0.2, y + r * 1.43, r * 0.4, r * 0.26, '#a06a35');
}

function balloons(c) {
  rect(c, 0, 0, 300, 300, lg(c, 0, 0, 0, 300, [[0, '#5fb3ee'], [1, '#e3f4fd']]));
  cloud(c, 60, 70, 1, '#ffffff', '#dceaf5'); cloud(c, 240, 160, 1.2, '#ffffff', '#dceaf5'); cloud(c, 120, 230, 0.7, '#ffffff', '#dceaf5');
  ell(c, 80, 305, 170, 60, 0, '#7cc576'); ell(c, 245, 310, 150, 58, 0, '#4f9e55');
  balloon(c, 150, 110, 68, ['#e8455a', '#ffd166', '#2a9d8f', '#ffffff']);
  balloon(c, 252, 58, 26, ['#7b5cd6', '#ffb3c7']);
  balloon(c, 52, 160, 22, ['#ff8c42', '#ffffff']);
}

function sakura(c) {
  rect(c, 0, 0, 300, 300, lg(c, 0, 0, 0, 205, [[0, '#9fd0ff'], [1, '#eef8ff']]));
  poly(c, [[10, 205], [150, 58], [292, 205]], '#6d7fc4');
  poly(c, [[150, 58], [117, 93], [128, 90], [137, 101], [150, 88], [162, 101], [172, 90], [183, 93]], '#ffffff');
  ell(c, 60, 208, 110, 28, 0, '#5d9c74'); ell(c, 252, 212, 120, 30, 0, '#79b67c');
  rect(c, 0, 206, 300, 38, '#7dbbe6');
  poly(c, [[60, 206], [150, 242], [240, 206]], '#a6d1f2');
  c.beginPath(); c.moveTo(0, 240); c.quadraticCurveTo(150, 226, 300, 242); c.lineTo(300, 300); c.lineTo(0, 300); c.closePath(); c.fillStyle = '#8cc96f'; c.fill();
  poly(c, [[40, 300], [58, 300], [62, 222], [94, 178], [86, 173], [60, 204], [48, 158], [39, 161], [48, 222]], '#6b4430');
  for (const [x, y, r] of [[52, 138, 34], [98, 160, 30], [18, 186, 26], [82, 112, 26], [128, 190, 20], [10, 130, 22]]) {
    circ(c, x, y, r, '#f6b3c8');
    circ(c, x + r * 0.3, y + r * 0.25, r * 0.55, '#ef8aad');
    circ(c, x - r * 0.35, y - r * 0.3, r * 0.35, '#fde2ec');
  }
  for (const [x, y, a] of [[160, 150, 0.4], [190, 260, -0.3], [130, 270, 0.8], [230, 280, 0.2], [175, 120, -0.6]]) ell(c, x, y, 6, 3.5, a, '#f6b3c8');
  rect(c, 262, 214, 5, 26, '#6b4430'); circ(c, 264, 206, 15, '#f6b3c8'); circ(c, 270, 210, 8, '#ef8aad');
}

export const ARTS = [
  { id: 'sunset', title: '夕焼けの海', colors: 12, detail: 'fine', draw: sunset },
  { id: 'goldfish', title: '金魚', colors: 12, detail: 'fine', draw: goldfish },
  { id: 'sunflower', title: 'ひまわり畑', colors: 12, detail: 'fine', draw: sunflowers },
  { id: 'nightcat', title: '月夜のねこ', colors: 10, detail: 'fine', draw: nightcat },
  { id: 'balloon', title: '熱気球', colors: 14, detail: 'ultra', draw: balloons },
  { id: 'sakura', title: '桜と山', colors: 12, detail: 'ultra', draw: sakura },
];
