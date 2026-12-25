// visualizador simples: desenha a cena em PNG para várias horas e estados
const fs = require('fs'), { chromium } = require('playwright');
const mk = (t) => (...a) => { const p = {}, k = []; const add = (x) => { if (x == null || x === false) return; if (Array.isArray(x)) return x.forEach(add); if (typeof x === 'object' && !x.$) return Object.assign(p, x); k.push(x); }; a.forEach(add); return { $: t, p, k }; };
for (const n of ['VStack','HStack','ZStack','Text','Icon','Button','Dots','Rectangle','RoundedRectangle','Circle','Ellipse','Capsule','Spacer','Grid','GridRow','Group','Path']) global[n] = mk(n);
const file = process.argv[3] || require('path').join(__dirname, 'widget.js');
(0, eval)(fs.readFileSync(file, 'utf8').replace(/^widget = /m, 'var widget = ').replace(/^const /gm, 'var '));
let gid = 0;
function svg(n, dark) {
  const col = (c) => c == null ? 'none' : typeof c === 'string' ? c : c.light ? (dark ? c.dark : c.light) : c.color ? col(c.color) : 'none';
  const w = (n, W, H) => {
    if (!n || !n.$) return ''; const p = n.p; const ww = p.width ?? W, hh = p.height ?? H; let o = '';
    if (n.$ === 'Rectangle' || n.$ === 'Ellipse') {
      let f = col(p.fill), op = p.fill?.opacity ?? 1, d = '';
      if (p.fill?.linear) { const id = 'g' + gid++; d = `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${p.fill.linear.map((c, i, a) => `<stop offset="${i / (a.length - 1)}" stop-color="${col(c)}"/>`).join('')}</linearGradient>`; f = `url(#${id})`; }
      o = d + (n.$ === 'Rectangle' ? `<rect width="${ww}" height="${hh}" fill="${f}" opacity="${op}"/>` : `<ellipse cx="${ww / 2}" cy="${hh / 2}" rx="${ww / 2}" ry="${hh / 2}" fill="${f}" opacity="${op}"/>`);
    } else if (n.$ === 'Dots') {
      const c = p.columns, r = Math.ceil(p.data.length / c), cw = ww / c, ch = hh / r, g = p.gap || 0;
      p.data.forEach((v, i) => { if (v == null) return; const s = Math.min(cw, ch) * (1 - g), x = (i % c + 0.5) * cw, y = (Math.floor(i / c) + 0.5) * ch, f = typeof v === 'number' ? col(p.color) : col(v); o += p.shape === 'circle' ? `<circle cx="${x}" cy="${y}" r="${s / 2}" fill="${f}"/>` : `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" fill="${f}"/>`; });
    } else o = n.k.map((q) => w(q, ww, hh)).join('');
    return p.offset ? `<g transform="translate(${p.offset.x} ${p.offset.y})">${o}</g>` : o;
  };
  return w(n);
}
(async () => {
  const D = (h, m = 0, md = [2026, 11, 28]) => Date.UTC(md[0], md[1], md[2], h + 3, m); // hora de Brasília
  const base = JSON.parse(JSON.stringify(widget.initialState)); const cases = [];
  const add = (name, now, st = {}, dark = false) => cases.push([name, { state: { ...base, fed: now - 1000, ...st }, now, timeZone: 'America/Sao_Paulo', locale: 'pt-BR', family: 'large', width: 342, height: 358 }, dark]);
  add('6h', D(6)); add('10h', D(10)); add('11h20', D(11, 20)); add('13h', D(13)); add('15h40', D(15, 40)); add('18h', D(18)); add('20h', D(20)); add('23h', D(23)); add('23h escuro', D(23), {}, true); add('14h escuro', D(14), {}, true); add('18h escuro', D(18), {}, true); add('natal 16h', D(16, 0, [2026, 11, 25]));
  ['bolinha', 'novelo', 'borboleta', 'caixa', 'briga'].forEach((n, i) => add(n, D(14), { play: D(14, 10), toy: i }));
  add('petisco', D(14), { treat: D(14, 9) }); add('segredo', D(20), { secret: D(20) - 1000 }); add('brava', D(16), { grumpy: D(16, 30) }); add('carinho C', D(16), { say: { cookie: { t: 'prrr', at: D(16) } }, days: {} }); add('carinho M', D(16), { say: { millie: { t: 'prrr', at: D(16) } } }); add('fome', D(12), { fed: 0 }); add('ano novo', D(21, 0, [2026, 11, 31]));
  const mode = process.argv[4] || 'large', G = { large: [342, 220, 62, 2.5, { sun: 44, sunY: 62, sunCell: 2, quiet: true, top: 48 }], medium: [198, 162, 44, 1.8, { sun: 28, sunY: 60, sunCell: 1.4, quiet: true, top: 44 }], small: [162, 98, 26, 1.25, { lite: true, sun: 26, sunY: 34, sunCell: 1.2, foot: 8, print: 0 }] }[mode];
  const html = cases.map(([n, c, d]) => `<div><svg width="${G[0]}" height="${G[1]}" viewBox="0 0 ${G[0]} ${G[1]}">${svg(scene(c, ...G), d)}</svg><br>${n}: C ${lineOf(c, 'cookie')} / M ${lineOf(c, 'millie')}</div>`).join('');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: (G[0] + 12) * 4 + 10, height: 800 }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:6px;display:flex;flex-wrap:wrap;gap:10px;font:12px sans-serif">${html}</body>`);
  await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close();
})();
