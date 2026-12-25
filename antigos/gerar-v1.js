// Gera os sprites do Cookie e da Millie a partir de formas (elipses, triângulos, curvas)
// e grava em media/sprites.js. Rode: node tools/gen.js
const fs = require('fs');
const path = require('path');

const W = 34, H = 24;

function grid() { return Array.from({ length: H }, () => Array(W).fill('.')); }
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

function paint(g, t, pred, only) {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (pred(x + 0.5, y + 0.5) && (!only || only.includes(g[y][x]))) g[y][x] = t;
}
const ell = (g, cx, cy, rx, ry, t, only) =>
  paint(g, t, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, only);
function poly(g, pts, t, only) {
  paint(g, t, (x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }, only);
}
function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
const line = (g, x1, y1, x2, y2, r, t, only) => paint(g, t, (x, y) => segDist(x, y, x1, y1, x2, y2) <= r, only);
function curve(g, pts, r0, r1, t) {
  // bezier quadrática/cúbica com espessura variando de r0 a r1
  const n = 24;
  const at = (s) => {
    let p = pts.map((q) => q.slice());
    while (p.length > 1) p = p.slice(1).map((q, i) => [p[i][0] + (q[0] - p[i][0]) * s, p[i][1] + (q[1] - p[i][1]) * s]);
    return p[0];
  };
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1) / n);
    line(g, a[0], a[1], b[0], b[1], r0 + (r1 - r0) * (i / n), t);
  }
}
const px = (g, x, y, t) => { if (inside(x, y)) g[y][x] = t; };

function outline(g) {
  const out = g.map((r) => r.slice());
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (g[y][x] !== '.') continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside(x + dx, y + dy) && g[y + dy][x + dx] !== '.');
      if (n) out[y][x] = 'o';
    }
  return out;
}
const rows = (g) => g.map((r) => r.join(''));

// ---------------- Poses ----------------
// Tokens: B corpo, S sombra, F lado de longe (pernas), C peito, H rosto, R orelha,
// I orelha por dentro, E olho, K olho fechado, N nariz, M focinho, T rabo, L perna, P pata

function head(g, cx, cy, o) {
  const r = o.headR;
  // orelhas
  poly(g, [[cx - r * 0.95, cy - r * 0.15], [cx - r * 0.75, cy - r * 1.55], [cx - r * 0.05, cy - r * 0.75]], 'R');
  poly(g, [[cx + r * 0.05, cy - r * 0.75], [cx + r * 0.75, cy - r * 1.55], [cx + r * 0.95, cy - r * 0.15]], 'R');
  // cabeça + bochechas
  ell(g, cx, cy, r, r * 0.9, 'H');
  ell(g, cx, cy + r * 0.25, r * 1.12, r * 0.68, 'H');
  // orelha por dentro
  px(g, Math.floor(cx - r * 0.7), Math.floor(cy - r * 0.95), 'I');
  px(g, Math.floor(cx + r * 0.7), Math.floor(cy - r * 0.95), 'I');
  // olhos
  const ey = Math.floor(cy + 0.1);
  const exL = Math.floor(cx - r * 0.45), exR = Math.floor(cx + r * 0.45);
  if (o.sleep) {
    px(g, exL - 1, ey, 'K'); px(g, exL, ey, 'K');
    px(g, exR, ey, 'K'); px(g, exR + 1, ey, 'K');
  } else {
    px(g, exL, ey, 'E'); px(g, exR, ey, 'E');
    px(g, exL, ey - 1, 'G'); px(g, exR, ey - 1, 'G'); // brilho de cima do olho
  }
  // focinho + nariz
  const nx = Math.floor(cx), ny = Math.floor(cy + r * 0.45);
  if (o.whiteMuzzle) {
    px(g, nx - 1, ny + 1, 'M'); px(g, nx, ny + 1, 'M'); px(g, nx + 1, ny + 1, 'M');
    px(g, nx, ny, 'M');
    px(g, nx, ny + 2, 'M');
  }
  px(g, nx, ny, 'N');
}

function sitPose(o, blink) {
  const g = grid();
  const bx = 17;
  // rabo enrolado na frente
  curve(g, [[bx + 5, 21.5], [bx + 11, 22], [bx + 12, 15.5]], 1.3 * o.tailK, 1.0 * o.tailK, 'T');
  // corpo (pêra) + quadril
  ell(g, bx - 0.5, 16.5, 6.2 * o.fat, 6, 'B');
  ell(g, bx - 2.5, 19, 5.5 * o.fat, 3.6, 'B');
  ell(g, bx - 4.5, 19.5, 3, 2.8, 'S', ['B']);
  // peito
  ell(g, bx + 0.5, 14.5, 3.4 * o.chestK, 4.4, 'C', ['B']);
  if (o.ruff) ell(g, bx + 0.5, 12.8, 5.2, 2.6, 'C');
  // patas da frente (só a parte de baixo aparece)
  line(g, bx - 1, 18.5, bx - 1, 21.5, 0.95, 'L');
  line(g, bx + 2, 18.5, bx + 2, 21.5, 0.95, 'L');
  for (let y = 18; y <= 22; y++) px(g, bx, y, 'o');
  ell(g, bx - 1.2, 22, 1.4, 0.9, 'P');
  ell(g, bx + 2.2, 22, 1.4, 0.9, 'P');
  head(g, bx + 0.5, 8.5, { ...o, sleep: blink });
  return rows(outline(g));
}

function walkPose(o, phase) {
  const g = grid();
  const by = 13.5;
  const sw = [[-1.5, 1.5], [0, 0], [1.5, -1.5], [0, 0]][phase]; // balanço das pernas
  const lift = [[0, 0.8], [0, 0], [0.8, 0], [0, 0]][phase];
  // pernas do lado de longe (mais escuras)
  line(g, 9 + 1.2, by + 2, 9 + 1.2 + sw[1], 21.5 - lift[1], 1.0, 'F');
  line(g, 22 + 1.2, by + 2, 22 + 1.2 + sw[0], 21.5 - lift[0], 1.0, 'F');
  // rabo (curva pra cima)
  curve(g, [[7, by - 1], [2, by - 2], [2.5, by - 8], [4.5, by - 10]], 1.3 * o.tailK, 1.1 * o.tailK, 'T');
  // corpo
  ell(g, 15.5, by, 9.5 * o.fatW, 4.3 * o.fat, 'B');
  ell(g, 15.5, by + 2.6 * o.fat, 7, 1.8, 'S', ['B']);
  // peito / pescoço
  ell(g, 22.5, by - 1, 3.6 * o.chestK, 4.2, 'C');
  if (o.ruff) {
    ell(g, 22.5, by - 2.5, 4.4, 3, 'C');
  }
  // pernas do lado de perto
  line(g, 9, by + 2, 9 + sw[0], 21.5 - lift[0], 1.0, 'L');
  line(g, 22, by + 2, 22 + sw[1], 21.5 - lift[1], 1.0, 'L');
  ell(g, 9 + sw[0] + 0.4, 22 - lift[0], 1.3, 0.8, 'P');
  ell(g, 22 + sw[1] + 0.4, 22 - lift[1], 1.3, 0.8, 'P');
  head(g, 26, 7.5 + (phase % 2 ? 0.4 : 0), o);
  return rows(outline(g));
}

function sleepPose(o, breath) {
  const g = grid();
  const k = breath ? 0.35 : 0;
  // corpo enroladinho
  ell(g, 15, 18 - k, 10 * o.fatW, 5.3 + k, 'B');
  ell(g, 13, 21, 8, 2, 'S', ['B']);
  ell(g, 9, 16, 4, 3, 'S', ['B']);
  // rabo passando na frente
  curve(g, [[5, 19], [7, 23], [18, 23], [22, 21]], 1.2 * o.tailK, 1.0 * o.tailK, 'T');
  // patinha
  ell(g, 22, 21.5, 1.6, 0.9, 'P');
  if (o.ruff) ell(g, 21.5, 18.5, 2.5, 2.8, 'C');
  else ell(g, 21.5, 19, 2, 2.2, 'C');
  head(g, 24, 16.5 - k * 0.5, { ...o, sleep: true });
  return rows(outline(g));
}

function build(o) {
  return {
    sit: sitPose(o, false),
    blink: sitPose(o, true),
    walk: [0, 1, 2, 3].map((p) => walkPose(o, p)),
    sleep: [sleepPose(o, false), sleepPose(o, true)],
  };
}

const cookie = build({ headR: 4.6, fat: 1, fatW: 1, chestK: 1, tailK: 0.85, whiteMuzzle: true, whiteChestToLegs: false });
const millie = build({ headR: 4.8, fat: 1.12, fatW: 1.04, chestK: 1.15, tailK: 1.35, ruff: true, whiteMuzzle: false });

const out = `// Gerado por tools/gen.js — não editar à mão\nwindow.CAT_SPRITES = ${JSON.stringify({ w: W, h: H, cookie, millie })};\n`;
fs.writeFileSync(path.join(__dirname, '..', 'media', 'sprites.js'), out);
console.log('ok', W, H);
