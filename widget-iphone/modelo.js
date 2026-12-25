// Cookie & Millie: os dois gatinhos em pixel art na tela inicial
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const P = (light, dark) => ({ light, dark });
const LOVE = P("#B0124A", "#FF8FB0");
/*SPRITES*/
const GW = 48, GH = 40, SAY_MS = 120000, SECRET_MS = 90000, SLOT = 20 * 60000, HOUR = 3600000, HUNGRY_MS = 6 * HOUR, GRUMPY_MS = 40 * 60000;
const NAMES = { cookie: "Cookie", millie: "Millie" };
const WORDS = { sit: "de olho em tudo", walk: "passeando", loaf: "virou pãozinho", sleep: "dormindo", eat: "comendo" };
const SHORT = { sit: "de olho", walk: "passeia", loaf: "pãozinho", sleep: "dorme", eat: "comendo" };
// datas especiais, "MM/DD". Para pôr aniversários, acrescente aqui: "03/14": "Feliz aniversário, Cookie!"
const SPECIAL = { "12/24": "Feliz Natal!", "12/25": "Feliz Natal!", "12/31": "Feliz Ano Novo!", "01/01": "Feliz Ano Novo!", "06/12": "Feliz Dia dos Namorados!" };
const TOYS = ["ball", "yarn", "fly", "box", "fight"];
const TOY_WORD = { ball: "com a bolinha", yarn: "com o novelo", fly: "caça borboleta", box: "na caixa", fight: "brigando" };
const TOY_SHORT = { ball: "bolinha", yarn: "novelo", fly: "borboleta", box: "na caixa", fight: "briga" };
// a cor de cada hora: o céu (de cima para baixo), a colcha, a estampa e as tintas
const SKY = {
  dawn: [P("#8FA8DC", "#2B3563"), P("#F3B9B4", "#6B5480"), P("#FFE0B8", "#A87A86")], day: [P("#7DBDF0", "#1C4A78"), P("#A9D7F8", "#2F6796"), P("#DDF1FD", "#5B90B8")],
  dusk: [P("#7A78C4", "#30305F"), P("#EE9A92", "#74496F"), P("#FFC98A", "#A9695F")], night: [P("#141C42", "#0F1636"), P("#2A376F", "#232F62"), P("#5668A6", "#48599A")] };
const BED = { dawn: P("#FFF6EE", "#3A3352"), day: P("#F7F6F1", "#2A3552"), dusk: P("#FFF1E8", "#3B2C45"), night: P("#2E3966", "#222B50") };
const TOILE = { dawn: P("#9DB0D2", "#5B557C"), day: P("#9FB9D9", "#465680"), dusk: P("#B4A9CC", "#5E4A6C"), night: P("#4B5A92", "#38457A") };
const SKY_INK = { dawn: P("#231634", "#FFFFFF"), day: P("#0B2138", "#FFFFFF"), dusk: P("#1E1030", "#FFFFFF"), night: P("#FFFFFF", "#FFFFFF") };
const BED_INK = { dawn: P("#2A1830", "#F2F5FA"), day: P("#0F2238", "#F2F5FA"), dusk: P("#2A1020", "#F2F5FA"), night: P("#F2F5FA", "#F2F5FA") };
const fade = (c, a) => ({ light: c.light + a, dark: c.dark + a });
const pick = list => list[Math.floor(Math.random() * list.length)];
const rand = seed => { const r = dice(Math.abs(Math.floor(seed)) % 2147483646 + 1); r(); r(); return r(); };

const hourOf = ctx => Number(formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const phaseOf = ctx => { const h = hourOf(ctx); return h >= 5 && h < 7 ? "dawn" : h >= 7 && h < 17 ? "day" : h >= 17 && h < 19 ? "dusk" : "night"; };
const isNight = ctx => { const h = hourOf(ctx); return h >= 22 || h < 7; };
const mdOf = ctx => formatOf("en-US", { timeZone: ctx.timeZone, month: "2-digit", day: "2-digit" }).format(new Date(ctx.now));
const specialOf = ctx => SPECIAL[mdOf(ctx)] || null;
const xmasOf = ctx => { const md = mdOf(ctx); return md >= "12/01" && md <= "12/26"; };
const toyOf = ctx => TOYS[(ctx.state.toy || 0) % TOYS.length];
const playingOn = ctx => ctx.now < (ctx.state.play || 0);
const eatingOn = ctx => ctx.now < (ctx.state.treat || 0);
const grumpyOn = ctx => ctx.now < (ctx.state.grumpy || 0);
const secretOn = ctx => ctx.now - (ctx.state.secret || 0) < SECRET_MS;
const hungryOn = ctx => !isNight(ctx) && ctx.now - (ctx.state.fed || 0) > HUNGRY_MS && !eatingOn(ctx);
const fresh = (ctx, who) => { const q = ctx.state.say?.[who]; return q && ctx.now - q.at < SAY_MS ? q : null; };
// o que cada um está fazendo agora
const poseOf = (ctx, who) => {
  if (secretOn(ctx)) return "sit";
  if (eatingOn(ctx)) return "eat";
  if (playingOn(ctx) && (who === "cookie" || toyOf(ctx) === "fight")) return "play";
  if (isNight(ctx)) return "sleep";
  if (who === "millie" && grumpyOn(ctx)) return "sit";
  const r = rand(Math.floor(ctx.now / (who === "cookie" ? 2 * SLOT : HOUR)) * 2 + (who === "cookie" ? 1 : 2));
  return who === "cookie" ? (r < 0.24 ? "sit" : r < 0.7 ? "walk" : r < 0.84 ? "loaf" : "sleep") : (r < 0.55 ? "sleep" : r < 0.82 ? "loaf" : r < 0.93 ? "sit" : "walk");
};
const lineOf = (ctx, who, short) => {
  const q = fresh(ctx, who), pose = poseOf(ctx, who);
  if (secretOn(ctx)) return who === "cookie" ? "te amo" : "eu também";
  if (q) return "\u201C" + q.t + "\u201D";
  if (who === "millie" && grumpyOn(ctx)) return short ? "brava" : "emburrada";
  if (who === "millie" && pose === "loaf" && !(playingOn(ctx) && toyOf(ctx) === "box")) return short ? "na caixa" : "na caixa dela";
  if (pose === "play") return (short ? TOY_SHORT : TOY_WORD)[toyOf(ctx)];
  if (hungryOn(ctx) && pose !== "sleep") return "com fome";
  return (short ? SHORT : WORDS)[pose];
};
const todayCount = ctx => ctx.state.days?.[dayOf(ctx.now, ctx.timeZone)] || 0;
const note = (ctx, k) => {
  const s = ctx.state, d = dayOf(ctx.now, ctx.timeZone);
  s.log = [{ k, at: ctx.now }, ...(s.log || [])].slice(0, 30);
  if (k === "cookie" || k === "millie") { s.days = { ...(s.days || {}) }; s.days[d] = (s.days[d] || 0) + 1; for (const key of Object.keys(s.days)) if (+key < d - 40) delete s.days[key]; }
};
const say = (ctx, who, text) => { ctx.state.say = { ...(ctx.state.say || {}), [who]: { t: text, at: ctx.now } }; };

// ---- desenho ----
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const unpack = (d, w, flip) => {   // "3a2b" -> linhas de letras
  const all = d.replace(/(\d+)(\D)/g, (m, n, c) => c.repeat(+n)), rows = [];
  for (let i = 0; i < all.length; i += w) { const r = all.slice(i, i + w); rows.push(flip ? [...r].reverse().join("") : r); }
  return rows;
};
const grid = (data, columns, cell, label) => Dots({ data, columns, gap: 0, shape: "square", empty: "clear", width: columns * cell, height: data.length / columns * cell, ...(label ? { label } : {}) });
// os pixels, com blocos de 2x2 por baixo, meio pixel ao lado: assim não aparece risquinho entre um pixel e outro
const pixels = (rows, pal, cell, label) => {
  const w = rows[0].length, h = rows.length, at = (x, y) => pal[rows[y]?.[x]] || null, cols = Math.floor((w - 1) / 2), lines = Math.floor((h - 1) / 2), under = [];
  for (let j = 0; j < lines; j++) for (let i = 0; i < cols; i++) { let ok = true; for (let q = 0; q < 9; q++) ok = ok && at(2 * i + q % 3, 2 * j + Math.floor(q / 3)); under.push(ok ? at(2 * i + 1, 2 * j + 1) : null); }
  return ZStack({ align: "topLeading", width: w * cell, height: h * cell, frameAlign: "topLeading" }, cols > 3 && lines > 3 ? box(cell / 2, cell / 2, cols * 2 * cell, lines * 2 * cell, grid(under, cols, cell * 2)) : null, grid(rows.join("").split("").map(k => pal[k] || null), w, cell, label));
};
// um objeto da cena, com o meio em x e o pé em y
const prop = (name, cx, bottom, cell, o = {}) => { const p = PROPS[name], rows = unpack(p.d, p.w, o.flip); return box(cx - p.w * cell / 2, bottom - rows.length * cell, p.w * cell, rows.length * cell, pixels(rows, o.pal || p.pal, cell, o.label)); };
// um objeto na mesma grade do gato (a caixa: o fundo atrás, a frente na frente)
const onGrid = (name, x, floor, cell) => { const p = PROPS[name], rows = unpack(p.d, p.w); return box(x + p.x * cell, floor - (GH - p.y) * cell, p.w * cell, rows.length * cell, pixels(rows, p.pal, cell)); };
const faceOf = (who, happy, cell) => { const f = CATS[who][happy ? "faceHappy" : "face"]; return pixels(unpack(f[3], f[2]), PAL[who], cell, "Carinho " + (who === "cookie" ? "no Cookie" : "na Millie")); };

// quem está onde, em que quadro e virado para que lado (x em células, a partir da esquerda)
const stage = (ctx, cols) => {
  const s = ctx.state, room = cols - GW, mid = cols / 2, step = Math.floor(ctx.now / SLOT), toy = toyOf(ctx), n = todayCount(ctx);
  const pc = poseOf(ctx, "cookie"), pm = poseOf(ctx, "millie"), secret = secretOn(ctx), playing = playingOn(ctx) && !secret && !eatingOn(ctx);
  const c = { who: "cookie", pose: pc, flip: false, up: 0, spot: null }, m = { who: "millie", pose: pm, flip: true, up: 0, spot: null };
  const frame = who => { const p = who === "cookie" ? pc : pm; return p === "walk" ? (step % 2 ? "walk0" : "walk2") : p === "sit" ? (step % 2 ? "sit" : "sit2") : p === "sleep" ? (step % 2 ? "sleep0" : "sleep1") : p === "eat" ? "eat" : p; };
  c.f = frame("cookie"); m.f = frame("millie");
  const side = rand(Math.floor(ctx.now / (3 * HOUR)) + 99) < 0.5;   // Millie: de que lado ela se ajeitou
  if (secret || eatingOn(ctx) || (playing && toy === "fight")) {
    const gap = secret ? 7 : eatingOn(ctx) ? 5 : -3;
    c.x = mid - GW - gap; m.x = mid + gap;
    if (secret) { c.f = m.f = "happy"; } else if (!eatingOn(ctx)) { c.f = "play0"; m.f = "play1"; }
  } else {
    m.x = side ? room - 1 : 1; m.flip = side;
    m.spot = pm === "loaf" && !(playing && toy === "box") ? "box" : pm === "sleep" || pm === "loaf" ? "cushion" : null;
    const near = side ? m.x - GW + 5 : m.x + GW - 5, far = side ? 1 : room - 1;
    const r = rand(step + 7), was = rand(step + 6);
    const at = q => near + (far - near) * q;
    if (playing) { c.x = at(toy === "box" ? 0.7 : 0.55); c.flip = !side; c.f = toy === "box" ? "sit" : (n + (s.log?.length || 0)) % 2 ? "play0" : "play1"; }
    else if (pc === "sleep" && isNight(ctx)) { c.x = near + (side ? 2 : -2); c.flip = !side; }
    else { c.x = at(pc === "walk" ? r : 0.3 + 0.4 * r); c.flip = pc === "walk" ? at(r) < at(was) : !side; }
    if (fresh(ctx, "cookie") && !playing && pc !== "sleep") c.f = n % 2 ? "happy" : "play1";
    if (pc === "sleep" && fresh(ctx, "cookie") && !isNight(ctx)) c.f = "loafBlink";
    if (fresh(ctx, "millie") && (pm === "sit" || pm === "walk")) m.f = "happy";
    if (grumpyOn(ctx)) { m.f = "back"; m.spot = "cushion"; }
    if (playing && toy === "box") c.spot = "box";
  }
  for (const k of [c, m]) k.up = k.spot === "cushion" ? 8 : k.spot === "box" ? (k.f === "loaf" ? 4 : 1) : 0;
  c.x = Math.min(Math.max(c.x, 0), room); m.x = Math.min(Math.max(m.x, 0), room);
  return { c, m, playing, toy };
};

// a cena: o céu da hora, a colcha da cama, a almofada e os dois (só desenho; os carinhos ficam nos botões)
const scene = (ctx, w, h, bed, cell, o = {}) => {
  const ph = phaseOf(ctx), secret = secretOn(ctx), xmas = xmasOf(ctx), party = specialOf(ctx), pad = 6, cols = (w - 2 * pad) / cell;
  const { c, m, playing, toy } = stage(ctx, cols), floor = h - (o.foot ?? Math.round(bed * 0.3)), hz = h - bed;
  const px = col => pad + col * cell;
  const cat = k => {
    const f = CATS[k.who][k.f], rows = unpack(f[3], f[2], k.flip), x = px(k.x + (k.flip ? GW - f[0] - f[2] : f[0])), top = floor - (GH - f[1] + k.up) * cell;
    const hx = px(k.x + (k.flip ? GW - f[4] : f[4])), hy = floor - (GH - f[5] + k.up) * cell, happy = fresh(ctx, k.who) && !secret && !(k.who === "millie" && grumpyOn(ctx));
    return [
      k.spot === "cushion" ? prop("cushion", px(k.x + GW / 2), floor + 4 * cell, cell) : k.spot === "box" ? onGrid("boxBack", px(k.x), floor + 2 * cell, cell) : box(px(k.x + 5), floor - 2 * cell, (GW - 10) * cell, 4 * cell, Ellipse({ fill: { color: "#1A1030", opacity: ph === "night" ? 0.3 : 0.14 } })),
      box(x, top, f[2] * cell, rows.length * cell, Group({ id: k.who, animation: { curve: "bouncy", duration: 0.9, value: k.f + Math.round(x) } }, pixels(rows, PAL[k.who], cell, NAMES[k.who] + ", " + lineOf(ctx, k.who)))),
      k.spot === "box" ? onGrid("box", px(k.x), floor + 2 * cell, cell) : null,
      xmas && k.f !== "back" ? prop("hat", hx + (k.flip ? -1.4 : 1.4) * cell, hy - 4.6 * cell, cell, { flip: k.flip }) : null,
      happy ? prop("heart", hx + (k.flip ? -13 : 13) * cell, hy - 7 * cell, cell * 0.8) : null];
  };
  const zz = k => k.f.startsWith("sleep") ? prop("zzz", px(k.x + (k.flip ? 3 : GW - 3)), floor - (26 + k.up) * cell, cell, { pal: { Z: ph === "night" || ph === "dusk" ? "#FFFFFF" : "#2F5C8A" } }) : null;
  const toyX = px(c.x + (c.flip ? 2 : GW - 2)), sunX = w - o.sun;
  const sw = w * 0.86, sh = hz * 0.72;
  const field = (n, share, seed, opts) => box((w - sw) / 2, o.top ?? 8, sw, sh, Dots({ data: Array.from({ length: n * 9 }, (_, i) => rand(i * 31 + seed) < share && !(o.quiet && i % n < n * 0.6 && i < n * 3) ? (opts.colors ? opts.colors[i % 4] : 1) : null), columns: n, empty: "clear", width: sw, height: sh, shape: "circle", gap: 0.8, ...opts.dots }));
  const tw = Math.floor(w / 4), th = Math.max(1, Math.floor((o.print ?? bed - 6) / 4));
  return ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", },
    box(0, 0, w, h, Rectangle({ fill: { linear: SKY[ph], from: "top", to: "bottom" } })),
    ph === "night" ? field(22, 0.1, 5, { dots: { color: "#FFF6D5", gap: 0.72 } }) : null,
    prop(ph === "night" ? "moon" : "sun", sunX, ph === "dawn" || ph === "dusk" ? hz + 5 * o.sunCell : o.sunY, o.sunCell),
    ph !== "night" && !o.lite ? [prop("cloud", w * 0.52, o.sunY + 10, 1.8), prop("cloud", w * 0.2, hz * 0.62, 1.3)] : null,
    xmas && !o.lite ? field(20, 0.13, 17, { dots: { color: "#FFFFFF", gap: 0.66 } }) : null,
    party && !o.lite ? field(22, 0.16, 41, { colors: ["#FF6B8A", "#FFC53D", "#4FC48F", "#5AA0EE"], dots: { shape: "square", gap: 0.65 } }) : null,
    box(0, hz, w, bed, Rectangle({ fill: BED[ph] })), box(0, hz, w, 2, Rectangle({ fill: TOILE[ph] })),
    box((w - tw * 4) / 2, hz + 6, tw * 4, th * 4, Dots({ data: Array.from({ length: tw * th }, (_, i) => { const x = i % tw, y = Math.floor(i / tw), q = PRINT[y % PRINT.length]; return q[(x + (Math.floor(y / PRINT.length) % 2) * 9) % q.length] === "#" ? 1 : null; }), columns: tw, gap: 0, shape: "square", color: TOILE[ph], empty: "clear", width: tw * 4, height: th * 4 })),
    hungryOn(ctx) && !o.lite ? prop("bowlEmpty", w / 2, h - 4, cell * 0.9, { label: "Potinho vazio" }) : null,
    zz(m), zz(c), cat(m), playing && toy === "yarn" ? prop("yarn", toyX, floor, cell, { flip: c.flip }) : null, cat(c),
    playing && toy === "ball" ? prop("ball", toyX, floor + cell, cell) : null,
    playing && toy === "fly" ? prop("fly", toyX, floor - 24 * cell, cell) : null,
    eatingOn(ctx) && !secret ? prop("bowlFull", w / 2, floor + 2 * cell, cell, { label: "Potinho cheio" }) : null,
    secret ? prop("heart", w / 2, floor - 17 * cell, cell * 1.5, { label: "Coração" }) : null);
};

widget = {
  layout: 2,
  initialState: { log: [], days: {}, say: {}, play: 0, treat: 0, taps: [], secret: 0, ballX: 0, toy: 0, fed: 0, wakes: [], grumpy: 0 },
  refreshMinutes: 60,
  leftOut: { small: ["play", "treat", "petMillie"] },
  timeline(ctx) {
    const s = ctx.state, out = [], next = Math.floor(ctx.now / SLOT) * SLOT + SLOT;
    for (let i = 0; i < 6; i++) out.push(next + i * SLOT + 1000);
    for (const q of Object.values(s.say || {})) out.push(q.at + SAY_MS + 1000);
    out.push((s.play || 0) + 1000, (s.treat || 0) + 1000, (s.secret || 0) + SECRET_MS + 1000, (s.grumpy || 0) + 1000, (s.fed || 0) + HUNGRY_MS + 1000);
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).slice(0, 5).map(at => ({ at, state: {} }));
  },
  actions: {
    petCookie(ctx) {   // 7 carinhos em 2 minutos = segredo
      const s = ctx.state;
      s.taps = [...(s.taps || []).filter(at => ctx.now - at < 120000), ctx.now].slice(-7);
      note(ctx, "cookie");
      if (s.taps.length >= 7) { s.taps = []; s.secret = ctx.now; s.say = {}; return; }
      say(ctx, "cookie", pick(["miau!", "mrrp!", "prrr"]));
    },
    petMillie(ctx) {
      const s = ctx.state, asleep = poseOf(ctx, "millie") === "sleep";
      note(ctx, "millie");
      if (grumpyOn(ctx)) return say(ctx, "millie", "hmpf!");
      if (asleep) {   // acordar a Millie 3 vezes em meia hora deixa ela brava
        s.wakes = [...(s.wakes || []).filter(at => ctx.now - at < 30 * 60000), ctx.now];
        if (s.wakes.length >= 3) { s.wakes = []; s.grumpy = ctx.now + GRUMPY_MS; return say(ctx, "millie", "hmpf!!"); }
      }
      say(ctx, "millie", asleep ? pick(["zzz...", "mrrr..."]) : pick(["prrr", "miau"]));
    },
    play(ctx) {   // cada toque traz outra brincadeira: bolinha, novelo, borboleta, caixa, briga
      const s = ctx.state;
      s.toy = ((s.toy || 0) + (playingOn(ctx) ? 1 : 0)) % TOYS.length;
      if (toyOf(ctx) === "fight" && grumpyOn(ctx)) s.toy = 0;
      s.play = ctx.now + 15 * 60000; s.treat = 0; s.secret = 0; note(ctx, "play");
      const toy = toyOf(ctx);
      say(ctx, "cookie", toy === "fight" ? "rawr!" : toy === "box" ? "!!!" : "mrrp!");
      if (toy === "fight") say(ctx, "millie", "hss!");
    },
    treat(ctx) { const s = ctx.state; s.treat = ctx.now + 10 * 60000; s.fed = ctx.now; s.play = 0; s.secret = 0; s.grumpy = 0; s.wakes = []; note(ctx, "treat"); say(ctx, "cookie", "nhac!"); say(ctx, "millie", "nhac!"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, ph = phaseOf(ctx), secret = secretOn(ctx), n = todayCount(ctx), Wd = ctx.width, Ht = ctx.height, sk = SKY_INK[ph], bk = BED_INK[ph], party = specialOf(ctx);
    const root = { containerBackground: { linear: [BED[ph], BED[ph]] }, tint: LOVE, color: bk, design: "rounded", lineGap: 3, fullBleed: true, padding: 0, ...FULL };
    const { t, second, main, quiet } = system({ ground: BED[ph], ink: bk, gray: fade(bk, "C0"), accent: LOVE });
    const say2 = (who, short, font) => secret ? t(lineOf(ctx, who, short), font, "semibold", { color: LOVE }) : second(lineOf(ctx, who, short), font);
    const count = font => Text(party || (n === 1 ? "1 carinho hoje" : n + " carinhos hoje"), { font, weight: "semibold", color: sk, lineLimit: 1, contentTransition: "numericText" });
    const pet = who => who === "cookie" ? "petCookie" : "petMillie", CARD = fade(bk, ph === "night" ? "2B" : "1F");
    const card = (who, o) => Button({ action: pet(who), style: "plain", maxWidth: "infinity" },
      HStack({ spacing: o.gap, padding: { leading: o.lead, trailing: 8 }, height: o.h, maxWidth: "infinity", background: CARD, cornerRadius: 14 },
        faceOf(who, !!fresh(ctx, who) || secret, o.face),
        VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" }, t(NAMES[who], o.font, "semibold"), say2(who, o.short, o.font))));

    if (f === "small")   // a cena em cima e um botão só: carinho no Cookie
      return VStack({ spacing: 0, ...root }, scene(ctx, Wd, 98, 26, 1.25, { lite: true, sun: 26, sunY: 34, sunCell: 1.2, foot: 8, print: 0 }),
        HStack({ spacing: 8, height: 64, padding: { leading: 20, trailing: 16, bottom: 12 }, maxWidth: "infinity" },
          VStack({ align: "leading", spacing: 4, maxWidth: "infinity", frameAlign: "leading" }, t("Cookie", 13, "semibold"), say2("cookie", true, 13)),
          Button({ action: "petCookie", style: "plain" }, ZStack({ width: 40, height: 40, background: CARD, clip: "circle" }, faceOf("cookie", !!fresh(ctx, "cookie") || secret, 1.3)))));
    if (f === "medium") {
      const pw = 144, sw = Wd - pw, icon = (name, label, action) => Button({ action, style: "plain", maxWidth: "infinity" }, Icon(name, { label, font: 17, style: "fill", color: bk, height: 32, maxWidth: "infinity", background: CARD, cornerRadius: 12 }));
      return HStack({ spacing: 0, ...root },
        ZStack({ align: "topLeading", width: sw, height: Ht, frameAlign: "topLeading" }, scene(ctx, sw, Ht, 44, 1.8, { sun: 28, sunY: 60, sunCell: 1.4, quiet: true, top: 44 }), VStack({ align: "leading", padding: { top: 20, leading: 20 } }, count(15))),
        VStack({ spacing: 8, width: pw, padding: { leading: 10, trailing: 16 }, maxHeight: "infinity" },
          card("cookie", { h: 40, face: 1.2, font: 13, gap: 6, lead: 6, short: true }), card("millie", { h: 40, face: 1.2, font: 13, gap: 6, lead: 6, short: true }),
          HStack({ spacing: 8, maxWidth: "infinity" }, icon("tennis-ball", "Brincar com o Cookie", "play"), icon("fish", "Dar petisco", "treat"))));
    }
    const cards = HStack({ spacing: 8, maxWidth: "infinity" }, ["cookie", "millie"].map(who => card(who, { h: 56, face: 1.5, font: 15, gap: 8, lead: 10, short: true })));
    const buttons = HStack({ spacing: 8, maxWidth: "infinity" }, main("Brincar", "play", undefined, { icon: "tennis-ball", maxWidth: "infinity" }), quiet("Petisco", "treat", undefined, { icon: "fish", maxWidth: "infinity", height: 40 }));
    const week = w => {
      const today = dayOf(ctx.now, ctx.timeZone), days = daysFrom(today - 6, 7), vals = days.map(d => s.days?.[d] || 0), max = Math.max(1, ...vals), bh = 48, col = (w - 6 * 8) / 7;
      return VStack({ align: "leading", spacing: 8, width: w, margin: { horizontal: 4 } }, t("Carinhos da semana", 15, "semibold"),
        HStack({ spacing: 8, align: "bottom" }, days.map((d, i) => VStack({ spacing: 4, width: col },
          t(String(vals[i]), 13, "semibold", { color: vals[i] ? bk : fade(bk, "A0") }),
          ZStack({ align: "bottom", width: 14, height: bh }, Capsule({ fill: vals[i] > 0 || d === today ? LOVE : fade(bk, "33"), width: 14, height: Math.max(14, (vals[i] / max) * bh) })),
          t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, d === today ? "bold" : "regular", { color: d === today ? bk : fade(bk, "C0") })))));
    };
    const top = (w, h, bed, cell, o) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading" }, scene(ctx, w, h, bed, cell, { quiet: true, top: 48, ...o }), VStack({ align: "leading", padding: { top: 20, leading: 20 } }, count(17)));
    if (f === "extraWide") {
      const sw = Math.round(Wd * 0.56), pw = Wd - sw - 32;
      return HStack({ spacing: 0, align: "top", ...root }, top(sw, Ht, 96, 3.2, { sun: 52, sunY: 66, sunCell: 2.4 }),
        VStack({ align: "leading", spacing: 16, maxWidth: "infinity", maxHeight: "infinity", padding: { vertical: 20, horizontal: 16 } }, cards, week(pw - 8), Spacer({ minLength: 0 }), buttons));
    }
    const xl = f === "extraLarge", w = Wd - 32, sh = Ht - 138 - (xl ? 134 : 0);
    return VStack({ spacing: 0, ...root }, top(Wd, sh, xl ? 76 : 62, xl ? 2.9 : 2.5, { sun: 44, sunY: 62, sunCell: 2 }),
      VStack({ align: "leading", spacing: 12, padding: { top: 14, horizontal: 16, bottom: 16 }, maxHeight: "infinity" }, cards, xl ? week(w - 8) : null, Spacer({ minLength: 0 }), buttons));
  },
};
