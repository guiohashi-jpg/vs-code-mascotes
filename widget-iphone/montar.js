// Junta os desenhos (arte/sprites.js) com modelo.js e grava o widget do iPhone.
const fs = require('fs'), path = require('path');
global.window = {}; require('../arte/sprites.js');
const S = window.CAT_SPRITES, USE = ['sit', 'sit2', 'happy', 'walk', 'sleep', 'loaf', 'loafBlink', 'play', 'eat', 'back', 'face', 'faceHappy'];
const cats = {};
for (const w of ['cookie', 'millie']) { cats[w] = {}; for (const k of USE) { const v = S[w][k]; if (k === 'eat') cats[w].eat = v[0]; else if (Array.isArray(v[0])) v.forEach((f, i) => (cats[w][k + i] = f)); else cats[w][k] = v; } delete cats[w].walk1; delete cats[w].walk3; }
const PRINT = ['..#...........#...', '.###.........#.#..', '..#....#......#...', '.#.#..###....###..', '.......#....#.#.#.', '.............. #..'.replace(' ', '.'), '..................'];
const js = `const CATS = {\n${Object.entries(cats).map(([w, o]) => `  ${w}: {\n${Object.entries(o).map(([k, f]) => `    ${k}: ${JSON.stringify(f)},`).join('\n')}\n  },`).join('\n')}\n};\nconst PAL = ${JSON.stringify(S.pal)};\nconst PROPS = {\n${Object.entries(S.props).map(([k, p]) => `  ${k}: ${JSON.stringify(p)},`).join('\n')}\n};\nconst PRINT = ${JSON.stringify(PRINT)};   // a estampa azul da colcha`;
const out = fs.readFileSync(path.join(__dirname, 'modelo.js'), 'utf8').replace('/*SPRITES*/', () => js);
fs.writeFileSync(process.argv[2] || path.join(__dirname, 'widget.js'), out);
console.log(out.length, 'bytes', out.split('\n').length, 'linhas');
