// Desenha o Cookie e a Millie (pixel art 48x40, com volume e luz) e grava arte/sprites.js
// Rode: node arte/gerar.js
const fs = require('fs'), path = require('path');
const W = 48, H = 40;

// ---------- paletas: cada material é uma rampa do escuro para o claro ----------
const RAMP = {
  cookie: {
    B: ['#4E3424', '#6C4A33', '#8B6143', '#A87A54', '#C3966C'], // corpo, chocolate ao leite
    D: ['#19100F', '#251917', '#33241F', '#463229', '#614738'], // máscara, orelhas, rabo
    C: ['#B7A594', '#D9CBBB', '#F1E8DC', '#FFFCF6', '#FFFFFF'], // branco do peito e das patas
    L: ['#33231C', '#4A3327', '#6A4A35', '#86603F', '#A2784F'], // pernas (escurecem para baixo)
  },
  millie: {
    B: ['#5E4734', '#7F6347', '#A0805E', '#BF9E77', '#D9BD96'], // corpo, bege
    D: ['#1B1312', '#281C1A', '#382824', '#4B3832', '#655049'], // máscara, patas, rabo
    C: ['#A88B69', '#C9AE89', '#E2CCA9', '#F2E3C8', '#FBF2E0'], // juba clara
    L: ['#1F1614', '#30221F', '#45322B', '#5E463A', '#7A5F4C'], // pernas
  },
};
const TOK = { B: 'abcde', D: 'fghij', C: 'klmno', L: 'pqrst' };
const FIXED = {
  cookie: { u: '#160E0C', v: '#C6E6F3', w: '#7FB4D2', x: '#0E0D12', y: '#FFFFFF', z: '#B98A84', A: '#0E0908', F: '#E7A9A2', K: '#E9CDB8' },
  millie: { u: '#160E0C', v: '#A9DBF7', w: '#4F93CC', x: '#0E0D12', y: '#FFFFFF', z: '#B08A86', A: '#0D0807', F: '#D99C98', K: '#D8BBA6' },
};
const PAL = {};
for (const c of ['cookie', 'millie']) {
  PAL[c] = { ...FIXED[c] };
  for (const m in TOK) [...TOK[m]].forEach((t, i) => (PAL[c][t] = RAMP[c][m][i]));
}
const matOf = (t) => { for (const m in TOK) { const i = TOK[m].indexOf(t); if (i >= 0) return [m, i]; } return null; };
const darker = (t, n = 1) => { const m = matOf(t); return m ? TOK[m[0]][Math.max(0, m[1] - n)] : t; };

// ---------- tela ----------
const LX = -0.38, LY = -0.72, LZ = 0.58; // luz de cima, vindo da esquerda
class Art {
  constructor() { this.g = Array.from({ length: H }, () => Array(W).fill('.')); }
  get(x, y) { return x >= 0 && y >= 0 && x < W && y < H ? this.g[y][x] : '.'; }
  set(x, y, t) { if (x >= 0 && y >= 0 && x < W && y < H) this.g[y][x] = t; }
  // hit(x,y) -> null ou {nx,ny}: normal aproximada
  shape(hit, mat, o = {}) {
    const inn = new Set();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = hit(x + 0.5, y + 0.5);
      if (!n) continue;
      if (o.only && !o.only.some((m) => TOK[m].includes(this.g[y][x]))) continue;
      const nz = Math.sqrt(Math.max(0, 1 - n.nx * n.nx - n.ny * n.ny));
      let l = n.nx * LX + n.ny * LY + nz * LZ; // -1..1
      l = 0.5 + 0.55 * l + (o.bias || 0) + (o.fade ? o.fade(x, y) : 0);
      if (o.fur) l += 0.1 * Math.sin((x * 0.9 + y * 1.7) * 1.25 + Math.sin(y * 1.1) * 1.4) * (n.ny > -0.75 ? 1 : 0.3);
      const i = Math.max(0, Math.min(4, Math.floor(l * 5)));
      this.g[y][x] = mat === 'E' ? 'z' : TOK[mat][i];
      inn.add(y * W + x);
    }
    if (o.edge) for (const k of inn) { // linha interna onde a forma encosta em outra
      const x = k % W, y = (k - x) / W;
      for (const [dx, dy] of o.edge === 'all' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 1], [1, 0], [-1, 0]]) {
        const q = (y + dy) * W + x + dx;
        if (!inn.has(q) && this.get(x + dx, y + dy) !== '.') this.set(x + dx, y + dy, darker(this.get(x + dx, y + dy), o.edgeN || 1));
      }
    }
    return inn;
  }
  ell(cx, cy, rx, ry, mat, o = {}) {
    const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
    return this.shape((x, y) => {
      const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
      let r = Math.hypot(u, v);
      if (o.tuft) { const a = Math.atan2(v, u); const w = ((a * o.tuft) / (2 * Math.PI) + 10) % 1; r *= 1 + (o.tuftK || 0.12) * (w - 0.35); }
      if (r > 1) return null;
      return { nx: (u * c - v * s) * 0.95, ny: (u * s + v * c) * 0.95 };
    }, mat, o);
  }
  // tubo que segue uma curva, com raio variável
  tube(pts, radii, mat, o = {}) {
    const N = 40, P = [];
    for (let i = 0; i <= N; i++) {
      let p = pts.map((q) => q.slice()); const s = i / N;
      while (p.length > 1) p = p.slice(1).map((q, j) => [p[j][0] + (q[0] - p[j][0]) * s, p[j][1] + (q[1] - p[j][1]) * s]);
      const f = s * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f));
      let r = radii[k] + (radii[k + 1] - radii[k]) * (f - k);
      if (o.tuft) r += (o.tuftK || 0.5) * (((s * o.tuft) % 1) - 0.4);
      P.push([p[0][0], p[0][1], r]);
    }
    return this.shape((x, y) => {
      let best = null;
      for (const [a, b, r] of P) { const d = Math.hypot(x - a, y - b) / r; if (d <= 1 && (!best || d < best.d)) best = { d, nx: (x - a) / r * 0.95, ny: (y - b) / r * 0.95 }; }
      return best;
    }, mat, o);
  }
  poly(pts, mat, o = {}) {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const R = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
    return this.shape((x, y) => {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c ? { nx: (x - cx) / R * 0.7, ny: (y - cy) / R * 0.7 } : null;
    }, mat, o);
  }
  // carimbo desenhado à mão; '.' não mexe, letras são tokens
  stamp(x0, y0, rows) { rows.forEach((r, y) => [...r].forEach((t, x) => { if (t !== '.' && t !== ' ') this.set(x0 + x, y0 + y, t); })); }
  finish() {
    if (arguments[0] === false) return this.g.map((r) => r.join(''));
    // contorno só do lado de fora
    const out = this.g.map((r) => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (this.g[y][x] !== '.') continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => this.get(x + a, y + b) !== '.')) out[y][x] = 'u';
    }
    return out.map((r) => r.join(''));
  }
}

// ---------- cabeça (3/4 olhando para a direita) ----------
const EYE = { // 5x5
  open: ['.vvv.', 'vyxxv', 'vvxxw', 'wvxxw', '.www.'],
  half: ['.....', 'fffff', 'vvxxw', 'wvxxw', '.www.'],
  shut: ['.....', '.....', 'K...K', '.KKK.', '.....'],
  happy: ['.....', '.KKK.', 'K...K', '.....', '.....'],
  mad: ['f....', 'fff..', 'vxfff', 'wvxxw', '.www.'],
  wide: ['.vvv.', 'vvvvv', 'vyxvv', 'wvxvw', '.www.'],
};
const flip = (rows) => rows.map((r) => [...r].reverse().join(''));
function head(a, cx, cy, who, o = {}) {
  a.head = [cx, cy];
  const ck = who === 'cookie', eye = o.eye || 'open', back = o.back, t = o.turn == null ? 1 : o.turn; // turn: quanto o rosto vira
  const earH = ck ? 10 : 8, earW = ck ? 6.6 : 6, flat = o.earsBack;
  const ear = (s) => {
    const bx = cx + s * 5.5, by = cy - 4.4;
    const tip = flat ? [bx + s * 6, by - earH * 0.3] : [bx + s * (ck ? 2.6 : 2.7), by - earH * 0.86];
    a.poly([[bx - s * earW * 0.7, by - 0.6], tip, [bx + s * earW * 0.55, by + 3.4]], 'D', { bias: -0.04 });
    if (!back && !flat) {
      a.poly([[bx - s * earW * 0.2, by + 0.2], [tip[0] - s * 0.5, tip[1] + 2.4], [bx + s * earW * 0.3, by + 2.2]], 'D', { bias: 0.3 });
      a.poly([[bx - s * earW * 0.02, by + 0.4], [tip[0] - s * 0.7, tip[1] + 4.6], [bx + s * earW * 0.24, by + 1.6]], 'E');
    }
  };
  ear(-1); ear(1);
  if (ck) {
    a.ell(cx, cy - 1.2, 8, 7.4, 'L', { bias: -0.12, edge: 1 });
    a.ell(cx, cy + 1.6, 9.8, 6.2, 'L', { bias: -0.04, edge: 1 });
    if (back) return;
    a.ell(cx + t * 0.5, cy - 2.6, 5.6, 5.6, 'D', { bias: -0.1 });
    a.ell(cx + t * 0.8, cy + 1.6, 8.2, 5.6, 'D', { bias: -0.2 });
  } else {
    a.ell(cx, cy - 0.8, 8.4, 7.6, 'B', { bias: -0.06, edge: 1, fur: 1 });
    a.ell(cx, cy + 2, 10.4, 6.6, 'B', { bias: -0.04, tuft: 15, tuftK: 0.16, edge: 1 });
    if (back) return;
    a.ell(cx + t * 0.6, cy - 4, 3, 4.4, 'D', { bias: -0.06 });
    a.ell(cx + t * 0.8, cy + 1.8, 8, 5.6, 'D', { bias: -0.08 });
    for (const s of [-1, 1]) a.ell(cx + t * 0.8 + s * 4.9, cy - 3.1, 2.3, 1.5, 'B', { only: ['D', 'B'], bias: -0.24, rot: s * 0.35 });
  }
  const fx = Math.round(cx + t), fy = Math.round(cy);
  const E = EYE[eye];
  a.stamp(fx - 7, fy - 2, E); a.stamp(fx + 2, fy - 2, eye === 'mad' ? ['....f', '..fff', 'fffxw', 'vxxvw', '.www.'] : E);
  if (ck) a.stamp(fx - 3, fy + 3, [
    '..AAA..',
    '.nAAAn.',
    '.nnAnn.',
    'fnnFnnf',
    '..mnm..']);
  else a.stamp(fx - 3, fy + 2, [
    '...h...',
    '..iii..',
    '..AAA..',
    '.i.A.i.',
    '..AhA..']);
  if (!o.noWhiskers) for (const s of [-1, 1]) for (const [dx, dy, tk] of ck ? [[6, 4, 'm'], [7, 4, 'm'], [6, 6, 'l'], [7, 6, 'l'], [8, 7, 'l']] : [[7, 4, 'K'], [8, 4, 'K'], [7, 6, 'K']]) { const X = fx - 0 + s * dx - (s < 0 ? 0 : 0), Y = fy + dy - 1; if (a.get(X, Y) !== '.') a.set(X, Y, tk); }
}

module.exports = { W, H, Art, head, EYE, PAL, RAMP, TOK };
// recorta e comprime: [x, y, largura, "linhas em RLE", centro da cabeça x, y]
function pack(f, hd) {
  let x0 = 99, y0 = 99, x1 = 0, y1 = 0;
  f.forEach((r, y) => [...r].forEach((t, x) => { if (t !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
  const all = f.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1)).join('');
  const rle = all.replace(/(.)\1*/g, (m, c) => (m.length > 1 ? m.length : '') + c);
  return hd ? [x0, y0, x1 - x0 + 1, rle, +hd[0].toFixed(1), +hd[1].toFixed(1)] : [x0, y0, x1 - x0 + 1, rle];
}
module.exports.pack = pack;
if (require.main === module) {
  const { build } = require('./poses.js'), { props } = require('./props.js');
  const data = { w: W, h: H, pal: PAL, cookie: build('cookie'), millie: build('millie'), props: props() };
  fs.writeFileSync(path.join(__dirname, 'sprites.js'), '// Gerado por arte/gerar.js — não editar à mão\nwindow.CAT_SPRITES = ' + JSON.stringify(data) + ';\n');
  console.log('ok', JSON.stringify(data).length);
}
