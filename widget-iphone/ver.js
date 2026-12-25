// visualizador: desenha a cena do widget em PNG para várias horas e estados. uso: node ver.js <saida.png> [widget.js] [large|medium|small]
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const mk = (t) => (...a) => { const p = {}, k = []; const add = (x) => { if (x == null || x === false) return; if (Array.isArray(x)) return x.forEach(add); if (typeof x === 'object' && !x.$) return Object.assign(p, x); k.push(x); }; a.forEach(add); return { $: t, p, k }; };
for (const n of ['VStack', 'HStack', 'ZStack', 'Text', 'Icon', 'Button', 'Dots', 'Rectangle', 'Circle', 'Ellipse', 'Capsule', 'Spacer', 'Image']) global[n] = mk(n);
(0, eval)(fs.readFileSync(process.argv[3] || path.join(__dirname, 'widget.js'), 'utf8').replace(/^widget = /m, 'var widget = ').replace(/^const /gm, 'var '));
let gid = 0; const files = {};
const pic = (u) => (files[u] ??= 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'gatos', path.basename(u))).toString('base64'));
function svg(n, dark) {
  const col = (c) => (c == null ? 'none' : typeof c === 'string' ? c : c.light ? (dark ? c.dark : c.light) : col(c.color));
  const w = (n, W, H) => {
    if (!n || !n.$) return ''; const p = n.p, ww = p.width ?? W, hh = p.height ?? H; let o = '';
    if (n.$ === 'Image') o = `<image href="${pic(p.url || n.k[0])}" width="${ww}" height="${hh}"/>`;
    else if (['Rectangle', 'Ellipse', 'Circle', 'Capsule'].includes(n.$)) {
      let f = col(p.fill), op = p.fill?.opacity ?? 1, d = ''; const g = p.fill?.linear || p.fill?.radial;
      if (g) { const id = 'g' + gid++, t = p.fill.linear ? 'linearGradient' : 'radialGradient'; d = `<${t} id="${id}" ${p.fill.linear ? 'x1="0" y1="0" x2="0" y2="1"' : ''}>${g.map((c, i, a) => `<stop offset="${i / (a.length - 1)}" stop-color="${col(c)}" stop-opacity="${c.opacity ?? 1}"/>`).join('')}</${t}>`; f = `url(#${id})`; }
      o = d + (n.$ === 'Rectangle' || n.$ === 'Capsule' ? `<rect width="${ww}" height="${hh}" rx="${n.$ === 'Capsule' ? Math.min(ww, hh) / 2 : 0}" fill="${f}" opacity="${op}"/>` : `<ellipse cx="${ww / 2}" cy="${hh / 2}" rx="${ww / 2}" ry="${hh / 2}" fill="${f}" opacity="${op}"/>`);
    } else o = n.k.map((q) => w(q, ww, hh)).join('');
    return p.offset ? `<g transform="translate(${p.offset.x} ${p.offset.y})">${o}</g>` : o;
  };
  return w(n);
}
(async () => {
  const D = (h, m = 0, md = [2026, 11, 28]) => Date.UTC(md[0], md[1], md[2], h + 3, m), base = JSON.parse(JSON.stringify(widget.initialState)), cases = []; // hora de Brasília
  const add = (name, now, st = {}, dark = false) => cases.push([name, { state: { ...base, fed: now - 1000, ...st }, now, timeZone: 'America/Sao_Paulo', locale: 'pt-BR', family: 'large', width: 342, height: 358 }, dark]);
  for (const h of [6, 9, 10, 12, 13, 15, 16, 18, 20, 23]) add(h + 'h', D(h)); add('23h escuro', D(23), {}, true); add('14h escuro', D(14), {}, true); add('natal 16h', D(16, 0, [2026, 11, 25])); add('natal 21h', D(21, 0, [2026, 11, 25]));
  ['bolinha', 'novelo', 'borboleta', 'caixa', 'briga'].forEach((n, i) => add(n, D(14), { play: D(14, 10), toy: i }));
  add('petisco', D(14), { treat: D(14, 9) }); add('segredo', D(20), { secret: D(20) - 1000 }); add('brava', D(16), { grumpy: D(16, 30) }); add('carinho C', D(16), { say: { cookie: { t: 'prrr', at: D(16) } } }); add('carinho M', D(16), { say: { millie: { t: 'prrr', at: D(16) } } });
  const G = { large: [342, 220, 70, 2.75, { sun: 16, sunX: 46, sunY: 66, quiet: true }], medium: [198, 162, 50, 1.9, { sun: 11, sunX: 28, sunY: 56, quiet: true }], small: [162, 98, 30, 1.45, { lite: true, sun: 9, sunX: 28, sunY: 26, foot: 9 }] }[process.argv[4] || 'large'];
  const html = cases.map(([n, c, d]) => `<div><svg width="${G[0]}" height="${G[1]}" viewBox="0 0 ${G[0]} ${G[1]}">${svg(scene(c, ...G), d)}</svg><br>${n}: C ${lineOf(c, 'cookie')} / M ${lineOf(c, 'millie')}</div>`).join('');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: (G[0] + 12) * 5 + 10, height: 800 }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:6px;display:flex;flex-wrap:wrap;gap:10px;font:12px sans-serif">${html}</body>`); await p.waitForTimeout(500);
  await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close();
})();
