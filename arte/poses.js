// As poses. Todas olham para a direita; o chão é a linha 39.
const { Art, head, pack } = require('./gerar.js');
const TAIL = { cookie: { r: [1.9, 1.8, 1.7, 1.2] }, millie: { r: [2.2, 3.2, 3.6, 2.2], tuft: 9, tuftK: 1 } };
const tail = (a, who, pts, o = {}) => a.tube(pts, o.r || TAIL[who].r, 'D', { bias: -0.04, tuft: TAIL[who].tuft, tuftK: TAIL[who].tuftK, ...o });
const paw = (a, who, x, y, rx = 2.8, ry = 1.8) => a.ell(x, y, rx, ry, who === 'cookie' ? 'C' : 'D', { bias: who === 'cookie' ? 0.1 : -0.02, edge: 1 });
const BODY = (who) => (who === 'cookie' ? { bias: -0.06 } : { bias: -0.06, fur: 1 });
const T = (who, n, k) => (who === 'cookie' ? {} : { tuft: n, tuftK: k });

function sit(who, o = {}) {
  const a = new Art(), ck = who === 'cookie', x = 21, f = ck ? 1 : 1.12, by = o.breathe ? 0.5 : 0;
  tail(a, who, o.tail === 2 ? [[x + 5, 36.5], [x + 16, 39], [x + 23, 33], [x + 16, 24]] : [[x + 5, 36.5], [x + 14, 39], [x + 21, 35], [x + 18, 27]]);
  a.ell(x - 0.6, 27, 8.4 * f, 11, 'B', { ...BODY(who), ...T(who, 17, 0.12) });
  a.ell(x - 3, 32.4, 9.4 * f, 6.4, 'B', { ...BODY(who), ...T(who, 15, 0.1) });
  a.ell(x - 6.6, 33.6, 5.6 * f, 5, 'B', { ...BODY(who), edge: 'all' });
  for (const s of [0, 1]) a.tube([[x + 0.6 + s * 6, 26], [x + 0.6 + s * 6, 31], [x + 0.6 + s * 6, 36.4]], [2.6, 2.4, 2.1], 'L', { edge: 1, fade: (px, py) => (31 - py) * 0.03 });
  if (ck) { // o babador branco que afina para baixo
    a.ell(x + 3.4, 20.6, 6, 5, 'C', { bias: -0.08 });
    a.poly([[x - 2, 22], [x + 9, 22], [x + 6, 29], [x + 3.7, 36], [x + 1.6, 29]], 'C', { bias: -0.1 });
  } else {
    a.ell(x + 3, 22.5, 8.8, 6.4, 'C', { bias: -0.04, tuft: 13, tuftK: 0.22, fur: 1 });
    a.ell(x + 3.4, 27.2, 4, 4.4, 'C', { bias: -0.08, tuft: 7, tuftK: 0.3 });
  }
  for (const s of [0, 1]) paw(a, who, x + 0.9 + s * 6, 37.4);
  paw(a, who, x - 7, 37.7, 4, 1.7);
  head(a, x + 3.5, 13.8 + by, who, o);
  return pack(a.finish(), a.head);
}

// de costas, emburrada(o)
function backTurned(who) {
  const a = new Art(), ck = who === 'cookie', x = 23, f = ck ? 1 : 1.12;
  head(a, x, 14.5, who, { back: 1, earsBack: 1 });
  a.ell(x, 27, 8.6 * f, 10, 'B', { ...BODY(who), ...T(who, 17, 0.12), edge: 1 });
  a.ell(x, 32.6, 11.4 * f, 6.6, 'B', { ...BODY(who), ...T(who, 17, 0.1) });
  tail(a, who, [[x, 33], [x + 2, 40], [x + 14, 39], [x + 19, 35]], { edge: 1 });
  return pack(a.finish(), a.head);
}

// andando: phase 0..3
function walk(who, phase, o = {}) {
  const a = new Art(), ck = who === 'cookie', f = ck ? 1 : 1.14;
  const sw = [[-3, 3], [0, 0], [3, -3], [0, 0]][phase], lift = [[0, 1.6], [0, 0], [1.6, 0], [0, 0]][phase], bob = phase % 2 ? 0.6 : 0;
  const by = 24 + bob, hipX = 12, shX = 29;
  const leg = (x, dx, up, far) => {
    a.tube([[x, by + 2], [x + dx * 0.2 + (x === hipX || x === hipX + 3 ? -0.8 : 0.4), 31], [x + dx, 36.6 - up]], [3.4, 2.4, 1.9], 'L', { bias: far ? -0.26 : -0.02, edge: far ? 0 : 1, fade: (px, py) => (30 - py) * 0.03 });
    a.ell(x + dx + 0.9, 37.5 - up, 2.7, 1.7, ck ? 'C' : 'D', { bias: far ? -0.24 : ck ? 0.08 : -0.02, edge: far ? 0 : 1 });
  };
  leg(hipX + 3, sw[1], lift[1], 1); leg(shX + 3, sw[0], lift[0], 1);
  const tw = [0, 1, 0, -1][phase];
  tail(a, who, ck ? [[hipX - 2, by - 1], [2, by - 1], [1.6 + tw, by - 12], [7 + tw, by - 17]] : [[hipX - 1, by - 1], [5, by - 1], [4 + tw, by - 12], [9 + tw, by - 15]]);
  a.ell(20.5, by, 12.6, 6.4 * f, 'B', { ...BODY(who), ...T(who, 21, 0.09) });
  a.ell(13, by + 1, 6.6, 6 * f, 'B', { ...BODY(who), ...T(who, 11, 0.08) });
  a.ell(29, by - 1.4, 6, 6.6 * f, ck ? 'B' : 'C', { ...BODY(who), ...T(who, 11, 0.2) });
  if (ck) a.ell(32.4, by - 0.6, 3.8, 5.6, 'C', { bias: 0 });
  leg(hipX, sw[0], lift[0]); leg(shX, sw[1], lift[1]);
  head(a, 34.6, 13.8 + bob * 0.6, who, o);
  return pack(a.finish(), a.head);
}

// correndo: esticado / encolhido
function run(who, phase) {
  const a = new Art(), ck = who === 'cookie', f = ck ? 1 : 1.14, open = phase === 0, by = open ? 25 : 23.5;
  const L = (p, far) => { a.tube(p, [3.2, 2.3, 1.7], 'L', { bias: far ? -0.26 : -0.02, edge: far ? 0 : 1 }); const e = p[p.length - 1]; a.ell(e[0] + 0.6, e[1] + 0.6, 2.4, 1.7, ck ? 'C' : 'D', { bias: far ? -0.24 : 0.04 }); };
  if (open) { L([[14, by + 1], [8, 31], [4.4, 34]], 1); L([[32, by + 2], [38, 31], [43, 34]], 1); } else { L([[15, by + 2], [20, 31], [21, 36]], 1); L([[31, by + 2], [29, 31], [27, 36]], 1); }
  tail(a, who, ck ? [[11, by - 2], [6, by - 5], [4, by - 9], [2.8, by - 13]] : [[12, by - 2], [8, by - 4], [6, by - 8], [5, by - 12]]);
  a.ell(20.5, by, open ? 13.4 : 12, (open ? 5.8 : 6.8) * f, 'B', { ...BODY(who), ...T(who, 21, 0.09) });
  a.ell(29, by - 1, 6, 6 * f, ck ? 'B' : 'C', { ...BODY(who), ...T(who, 11, 0.2) });
  if (ck) a.ell(32.2, by + 0.4, 3.8, 5, 'C');
  if (open) { L([[12, by + 1], [6, 32], [6, 36.4]]); L([[30, by + 2], [36, 33], [40, 36.4]]); } else { L([[13, by + 2], [18, 31], [16, 36.6]]); L([[29, by + 2], [33, 31], [32, 36.6]]); }
  head(a, 35, open ? 14.5 : 13, who, {});
  return pack(a.finish(), a.head);
}

// enroladinho, dormindo
function sleep(who, breath) {
  const a = new Art(), ck = who === 'cookie', f = ck ? 1 : 1.08, k = breath ? 0.8 : 0;
  a.ell(19.5, 30.4 - k * 0.6, 16 * f, 8.8 * f + k, 'B', { ...BODY(who), ...T(who, 25, 0.08) });
  a.ell(11.5, 31.4 - k * 0.4, 8.4 * f, 7.6 + k * 0.6, 'B', { ...BODY(who), edge: 'all', ...T(who, 11, 0.05) });
  if (!ck) a.ell(28, 30, 8, 7, 'C', { bias: -0.1, tuft: 13, tuftK: 0.2, fur: 1 });
  else a.ell(27.5, 33.4, 6, 4.6, 'C', { bias: -0.04 });
  head(a, 33, 28.4 - k * 0.3, who, { eye: 'shut', turn: 1 });
  tail(a, who, [[5, 33], [6, 38.6], [16, 38], [27, 36.8]], { edge: 1, r: ck ? [2, 2, 1.8, 1.3] : [2.6, 3, 2.8, 1.8] });
  paw(a, who, 30, 37.4, 3.2, 1.7);
  return pack(a.finish(), a.head);
}

// pãozinho: deitado de patinhas dobradas, acordado
function loaf(who, o = {}) {
  const a = new Art(), ck = who === 'cookie', f = ck ? 1 : 1.08;
  tail(a, who, [[7, 33], [2.4, 37.4], [8, 38.6], [17, 37.6]], { r: ck ? [2, 1.9, 1.7, 1.2] : [2.6, 3, 2.8, 1.6] });
  a.ell(20, 30.6, 15 * f, 8.6 * f, 'B', { ...BODY(who), ...T(who, 25, 0.08) });
  a.ell(12, 32, 7.6, 6.8, 'B', { ...BODY(who), edge: 'all' });
  if (ck) a.ell(31, 30, 5.6, 6.6, 'C', { bias: 0 }); else a.ell(29.5, 29.4, 8, 7.4, 'C', { bias: -0.06, tuft: 13, tuftK: 0.2, fur: 1 });
  paw(a, who, 29, 37.2, 3.4, 1.9); paw(a, who, 35, 37.2, 3.2, 1.9);
  head(a, 32, 20.4, who, o);
  return pack(a.finish(), a.head);
}

// brincando: bumbum para cima, patinha no ar
function play(who, up, o = {}) {
  const a = new Art(), ck = who === 'cookie', f = ck ? 1 : 1.12;
  tail(a, who, up ? [[9, 20], [4, 16], [7, 10], [ck ? 3.4 : 5, 5.6]] : [[9, 20], [ck ? 2.4 : 5, 17], [ck ? 3.4 : 5, 10], [9, 6]]);
  a.tube([[14, 26], [15, 32], [14, 36.4]], [3.4, 2.4, 1.9], 'L', { bias: -0.26 }); a.ell(15, 37.5, 2.7, 1.7, ck ? 'C' : 'D', { bias: -0.2 });
  a.tube([[11, 23], [19, 23], [29, 31]], [7 * f, 7 * f, 5.6 * f], 'B', { ...BODY(who), ...T(who, 9, 0.7) });
  a.tube([[10, 26], [10, 32], [9.4, 36.4]], [3.8, 2.6, 2], 'L', { edge: 1, bias: -0.02 }); paw(a, who, 10.4, 37.5);
  if (ck) a.ell(30.6, 31.6, 4.6, 4.6, 'C'); else a.ell(29.5, 30, 7, 6.4, 'C', { bias: -0.06, tuft: 13, tuftK: 0.2, fur: 1 });
  a.tube([[29, 33], [33, 36.6], [38, 37]], [2.8, 2.1, 1.8], 'L', { edge: 1 }); paw(a, who, 39.4, 37.3);
  if (!up) { a.tube([[31, 32], [37, 34.6], [41, 36.4]], [2.6, 2.1, 1.8], 'L', { edge: 1, bias: 0.04 }); paw(a, who, 43, 36.8); }
  head(a, 32.6, 22.6 + (o.low || 0), who, o);
  if (up) { a.tube([[35, 33], [42, 33], [43.4, 27]], [2.4, 2.1, 1.9], 'L', { edge: 1, bias: 0.04 }); a.ell(43.4, 25, 2.5, 2.4, ck ? 'C' : 'D', { bias: ck ? 0.12 : 0.02, edge: 1 }); }
  return pack(a.finish(), a.head);
}

// no colo: pendurado pelo cangote, patinhas soltas
function held(who, sw) {
  const a = new Art(), ck = who === 'cookie', f = ck ? 1 : 1.12, x = 24, k = sw ? 1 : -1;
  tail(a, who, [[x - 2, 32], [x - 6 - k, 36], [x - 12 - k, 35], [x - 13 - k * 2, 28]]);
  for (const s of [-1, 1]) { a.tube([[x + s * 3.6, 30], [x + s * 4.6, 34], [x + s * 4.2 + k * 0.8, 36.6]], [3.2, 2.5, 2], 'L', { edge: 1, bias: s < 0 ? -0.1 : 0 }); a.ell(x + s * 4.4 + k * 0.8, 37.4, 2.6, 2, ck ? 'C' : 'D', { bias: ck ? 0.1 : 0, edge: 1 }); }
  a.ell(x, 27, 6.6 * f, 8.6, 'B', { ...BODY(who), ...T(who, 17, 0.12) });
  if (ck) a.poly([[x - 4.4, 18], [x + 5, 18], [x + 3.4, 25], [x + 0.6, 31], [x - 2.4, 25]], 'C', { bias: -0.06 }); else a.ell(x + 0.4, 21.4, 7.4, 5.6, 'C', { bias: -0.04, tuft: 13, tuftK: 0.22, fur: 1 });
  for (const s of [-1, 1]) { a.tube([[x + s * 4.6, 20.4], [x + s * 6.6, 24], [x + s * 5.8 - k * 0.7, 27.4]], [2.5, 2.2, 1.9], 'L', { edge: 1 }); a.ell(x + s * 5.8 - k * 0.7, 28.6, 2.4, 1.9, ck ? 'C' : 'D', { bias: ck ? 0.1 : 0, edge: 1 }); }
  head(a, x + 0.4, 13.7, who, { eye: ck ? 'wide' : 'half', turn: 0, earsBack: 0 });
  return pack(a.finish(), a.head);
}

// lambendo a patinha
function groom(who, k) {
  const a = new Art(), ck = who === 'cookie', x = 21, f = ck ? 1 : 1.12;
  tail(a, who, [[x + 5, 36.5], [x + 14, 39], [x + 21, 35], [x + 18, 27]]);
  a.ell(x - 0.6, 27, 8.4 * f, 11, 'B', { ...BODY(who), ...T(who, 17, 0.12) });
  a.ell(x - 3, 32.4, 9.4 * f, 6.4, 'B', { ...BODY(who), ...T(who, 15, 0.1) });
  a.ell(x - 6.6, 33.6, 5.6 * f, 5, 'B', { ...BODY(who), edge: 'all' });
  a.tube([[x + 0.6, 26], [x + 0.6, 31], [x + 0.6, 36.4]], [2.6, 2.4, 2.1], 'L', { edge: 1, fade: (px, py) => (31 - py) * 0.03 });
  if (ck) { a.ell(x + 3.4, 21.6, 6, 5, 'C', { bias: -0.08 }); a.poly([[x - 2, 22], [x + 9, 22], [x + 6, 29], [x + 3.7, 36], [x + 1.6, 29]], 'C', { bias: -0.1 }); } else a.ell(x + 3, 23.5, 8.8, 6.4, 'C', { bias: -0.04, tuft: 13, tuftK: 0.22, fur: 1 });
  paw(a, who, x + 0.9, 37.4); paw(a, who, x - 7, 37.7, 4, 1.7);
  head(a, x + 3.5, 15.4 + k * 0.8, who, { eye: 'shut', turn: 1 });
  a.tube([[x + 7, 28], [x + 13.4, 29], [x + 9.4 + k, 23.4]], [2.6, 2.3, 2], 'L', { edge: 1, bias: 0.02 });
  a.ell(x + 7.8 + k, 21.6 - k, 2.7, 2.2, ck ? 'C' : 'D', { bias: ck ? 0.1 : 0.04, edge: 1 });
  a.set(x + 5, 21 - k, 'F'); a.set(x + 5, 22 - k, 'F');
  return pack(a.finish(), a.head);
}

// comendo: cabeça baixa
function eat(who, k) {
  const a = new Art(), ck = who === 'cookie', f = ck ? 1 : 1.12;
  tail(a, who, ck ? [[8, 33], [1.6, 36], [2.6, 27], [7, 22]] : [[9, 33], [4, 36], [5, 27], [9, 22]]);
  a.tube([[11, 30], [19, 25], [28, 28]], [8 * f, 7.4 * f, 6 * f], 'B', { ...BODY(who), ...T(who, 9, 0.7) });
  a.ell(11.5, 32.4, 6.6, 6, 'B', { ...BODY(who), edge: 'all' });
  a.tube([[25, 29], [25, 33], [25, 36.4]], [3, 2.4, 2], 'L', { edge: 1 }); paw(a, who, 26, 37.5); paw(a, who, 12, 37.6, 4, 1.7);
  if (ck) a.ell(30, 30, 4.4, 5, 'C'); else a.ell(29, 28.6, 6.6, 6.6, 'C', { bias: -0.06, tuft: 13, tuftK: 0.2, fur: 1 });
  head(a, 34.5, 26.4 + k, who, { eye: 'happy', turn: 1 });
  return pack(a.finish(), a.head);
}

// só o rosto, para os botões
function face(who, eye) { const a = new Art(); head(a, 24, 20, who, { eye, turn: 0 }); return pack(a.finish(), a.head); }

function build(who) {
  const awake = who === 'millie' ? 'half' : 'open';
  return {
    sit: sit(who), sit2: sit(who, { tail: 2 }), blink: sit(who, { eye: 'shut' }), happy: sit(who, { eye: 'happy' }),
    walk: [0, 1, 2, 3].map((p) => walk(who, p)), run: [0, 1].map((p) => run(who, p)),
    sleep: [sleep(who, 0), sleep(who, 1)], loaf: loaf(who, { eye: awake }), loafBlink: loaf(who, { eye: 'shut' }),
    play: [play(who, 1), play(who, 0)], eat: [eat(who, 0), eat(who, 1)], back: backTurned(who), face: face(who, who === 'millie' ? 'half' : 'open'), faceHappy: face(who, 'happy'), startled: sit(who, { eye: 'wide', tail: 2 }), mad: sit(who, { eye: 'mad', earsBack: 1 }),
    held: [held(who, 0), held(who, 1)], groom: [groom(who, 0), groom(who, 1)], stretch: play(who, 0, { eye: 'shut', low: 1 }),
  };
}
module.exports = { build };
