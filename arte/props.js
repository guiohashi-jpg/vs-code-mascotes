// Objetos da cena, no mesmo estilo dos gatos. Cada um tem a própria paleta.
const { Art, pack, TOK } = require('./gerar.js');
const RED = ['#6E1220', '#97192C', '#BE2338', '#D8404F', '#EE7078'], YEL = ['#B96F12', '#DB8F1B', '#F2AE2B', '#FBC653', '#FFE08F'];
const WHT = ['#B9C4D6', '#D6DEEA', '#EDF1F7', '#FBFCFF', '#FFFFFF'], BLU = ['#27497E', '#3666A8', '#4F86CC', '#79A9E2', '#A9CCF2'];
const PNK = ['#9A4C74', '#B96490', '#D27FA8', '#E39CBF', '#F2BFD7'], PUR = ['#5E3F8C', '#7A56AC', '#9670C8', '#B08DDC', '#C9ACEB'], KIB = ['#4E2C17', '#6E4023', '#8E5731', '#AC7142', '#C68E5B'];
const MOON = ['#C9B98B', '#DDCFA3', '#EFE4BE', '#F9F2D6', '#FFFBEC'], VIO = ['#5B3A9E', '#7B53C4', '#9A74DE', '#BB9BEF', '#DAC6FA'];
const make = (ramps, u, draw, outline = true) => {
  const a = new Art(); draw(a);
  const pal = u ? { u } : {};
  for (const m in ramps) [...TOK[m]].forEach((t, i) => (pal[t] = ramps[m][i]));
  Object.assign(pal, draw.extra || {});
  const p = pack(a.finish(outline ? undefined : false));
  return { x: p[0], y: p[1], w: p[2], d: p[3], pal: Object.fromEntries(Object.entries(pal).filter(([k]) => p[3].includes(k))) };
};
function props() {
  const o = {};
  // a almofada vermelha e amarela da cama deles
  o.cushion = make({ B: RED, C: YEL }, '#3E0A13', (a) => {
    a.ell(24, 30, 21, 6.6, 'B', { bias: -0.12 });
    for (const x of [8, 14, 34, 40]) a.tube([[x, 27], [x + (x < 24 ? -0.5 : 0.5), 35]], [0.6, 0.6], 'B', { only: ['B'], bias: -0.3 });
    a.ell(24, 26.6, 16.4, 3.4, 'C', { bias: 0.02, edge: 1 });
    a.poly([[27, 29], [33, 28.4], [34.5, 36.5], [28, 37]], 'C', { bias: -0.1, only: ['B'] });
    a.poly([[29, 32], [32.4, 31.6], [33, 34.6], [29.6, 35]], 'B', { bias: -0.05 });
  });
  o.hat = make({ B: RED, C: WHT }, '#3E0A13', (a) => {
    a.poly([[15, 24], [20, 13], [27, 10.4], [33, 15], [28, 16.4], [31, 24]], 'B', { bias: -0.02 });
    a.tube([[14.4, 24.4], [23, 22.8], [31.6, 24.4]], [2, 2.2, 2], 'C', { bias: 0, edge: 1 });
    a.ell(33.4, 16.4, 2.6, 2.6, 'C', { edge: 1 });
  });
  o.ball = make({ B: RED, C: WHT }, '#3E0A13', (a) => { a.ell(24, 20, 5.4, 5.4, 'B'); a.tube([[18.6, 21], [24, 24], [29.4, 21]], [0.9, 0.9], 'C', { only: ['B'], bias: -0.1 }); });
  o.yarn = make({ B: BLU, D: BLU }, '#16294A', (a) => {
    a.ell(24, 20, 5.8, 5.8, 'B', { bias: 0.06 });
    for (const k of [-3, 0, 3]) a.tube([[18 + k, 23], [23 + k, 17 + k / 2], [29 + k, 15]], [0.5, 0.5], 'D', { only: ['B'], bias: -0.24 });
    a.tube([[27, 25], [33, 26.4], [35, 23], [39, 25.4]], [0.7, 0.6], 'B', { bias: 0 });
  });
  // a caixa de sapato rosa da Millie: o fundo vai atrás dela, a frente vai na frente
  o.boxBack = make({ B: PUR, C: PNK }, '#3A1E4A', (a) => { a.poly([[2, 26], [8, 20], [40, 20], [46, 26], [46, 32], [2, 32]], 'B', { bias: -0.3 }); a.poly([[2, 26], [8, 20], [9, 21], [4, 27]], 'C', { bias: 0.1 }); a.poly([[46, 26], [40, 20], [39, 21], [44, 27]], 'C', { bias: 0.1 }); });
  o.box = make({ B: PNK, D: PUR, C: PNK }, '#3A1E4A', (a) => {
    a.poly([[2, 26], [46, 26], [45, 38], [3, 38]], 'B', { bias: 0.02 });
    for (let y = 33; y < 38; y++) for (let x = 0; x < 48; x++) if (a.get(x, y) !== '.' && (y > 34 || (x + y) % 2)) a.set(x, y, y > 35 ? 'g' : 'h');
    for (let x = 2; x < 46; x++) if (a.get(x, 26) !== '.') a.set(x, 26, 'o');
    a.stamp(20, 29, ['.nn.nn.', 'nnnnnnn', '.nnnnn.', '..nnn..', '...n...']);
  });
  const bowl = (full) => make({ B: BLU, D: KIB, C: WHT }, '#16294A', (a) => {
    if (full) for (const [x, y] of [[20, 21], [24, 20], [28, 21], [22, 22], [26, 22]]) a.ell(x, y, 2.2, 1.7, 'D', { edge: 1 });
    a.poly([[15, 23], [33, 23], [31, 29.6], [17, 29.6]], 'B', { bias: 0.04 });
    a.ell(24, 23, 9, 1.3, full ? 'D' : 'B', { bias: full ? 0 : -0.35 });
    a.stamp(22, 25, ['m.m.m', '.....', '.mmm.', '.mmm.']);
  });
  o.bowlFull = bowl(1); o.bowlEmpty = bowl(0);
  o.fly = make({ B: VIO, C: YEL, D: KIB }, '#33205E', (a) => {
    a.ell(20, 17, 3.6, 3.6, 'B', { rot: 0.5 }); a.ell(28, 17, 3.6, 3.6, 'B', { rot: -0.5 }); a.ell(21, 22, 2.6, 2.4, 'B'); a.ell(27, 22, 2.6, 2.4, 'B');
    a.ell(20, 17, 1.3, 1.3, 'C'); a.ell(28, 17, 1.3, 1.3, 'C'); a.tube([[24, 15], [24, 23.4]], [0.8, 0.7], 'D');
  });
  o.sun = make({ B: YEL }, null, (a) => { a.ell(24, 20, 8, 8, 'B', { bias: 0.12 }); }, false);
  o.moon = make({ B: MOON }, null, (a) => { a.ell(24, 20, 8, 8, 'B', { bias: 0.12 }); a.ell(21.5, 17.6, 1.9, 1.7, 'B', { bias: -0.2 }); a.ell(27, 21.6, 2.4, 2.1, 'B', { bias: -0.16 }); a.ell(22, 24, 1.3, 1.1, 'B', { bias: -0.2 }); }, false);
  o.cloud = make({ C: WHT }, null, (a) => { a.ell(17, 23, 6, 4.2, 'C', { bias: 0.1 }); a.ell(24, 20, 7, 6.2, 'C', { bias: 0.1 }); a.ell(32, 22.6, 6.4, 4.6, 'C', { bias: 0.1 }); a.poly([[12, 24], [37, 24], [37, 27], [12, 27]], 'C', { bias: -0.1 }); }, false);
  o.heart = make({ B: ['#A3123F', '#D42A5C', '#F0487A', '#FF7FA3', '#FFC2D3'] }, '#5E0A24', (a) => {
    a.ell(20.6, 17.6, 4.2, 4, 'B'); a.ell(27.4, 17.6, 4.2, 4, 'B'); a.poly([[16.6, 18.6], [31.4, 18.6], [24, 27]], 'B', { bias: -0.02 });
    a.stamp(19, 15, ['ee', 'e.']);
  });
  o.zzz = { x: 0, y: 0, w: 11, d: ['......ZZZZZ', '.........Z.', '........Z..', '.......Z...', '......ZZZZZ', '...........', '.ZZZ.......', '...Z.......', '..Z........', '.ZZZ.......'].join(''), pal: { Z: '#FFFFFF' } };
  return o;
}
module.exports = { props };
