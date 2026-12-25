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

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#D6E8F6", "#18213A"), INK = P("#0F2238", "#F2F5FA"), LOVE = P("#B0124A", "#FF8FB0"), INK25 = P("#0F223840", "#F2F5FA40");
const { t, second, main, quiet, root: base } = system({ ground: GROUND, well: P("#C2DAEE", "#243052"), ink: INK, gray: P("#0F2238B3", "#F2F5FAB3"), accent: LOVE, muted: P("#0F22389E", "#F2F5FA8C") });
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const SPR = {
  cookie: {
    sit: "................................................o.....o..........................oRo...oRo.........................oRRoooRRo.........................oIRHHHRIo........................oRHHHHHHHRo.......................oHHHHHHHHHo.......................oHHGHHHGHHo.......................oHHEHHHEHHo......................oHHHHHHHHHHHo......................oHHHHNHHHHo.......................oHHHMMMHHHo......................oBBCHHMHHCo......................oBBBCCCCCCCBo.....................oBBBCCCCCCCBo.....oo.............oBBBBCCCCCCCBBo...oTTo............oBBBBCCCCCCCBBo...oTTo............oSSSSSCCCCCBBBo...oTo............oBSSSSSLLoLLBBo...oTTo............oSSSSSSLLoLLBBooooTTTo.............oSSSSSLLoLLBoTTTTTTo...............oSSSSPPoPPoTTTTTTo.................ooBBPPoPPooTTooo....................ooooooo..oo..........",
    walk1: "......................oo....oo.........................oRRo..oRRo......oo................oRRooooRRo.....oTTo...............oIRRHHRRIo.....oTTo...............oRHHHHHHRo....oTTo................oHHHHHHHHo....oTTo................oHGHHHHGHo....oTTo...............oHHEHHHHEHHo...oTTo.......ooooooo.oHHHHHHHHHHo...oTTTo...oooBBBBBBBoCHHHHHNHHHHo....oTTooooBBBBBBBBBBCCCHHHMMMHHo.....oTTTTBBBBBBBBBBBBCCCCCHHMHoo.......oTTBBBBBBBBBBBBBCCCCCCCoo..........ooBBBBBBBBBBBBBCCCCCCCo............oBBBBBBSSSSSSSCCCCCCCo.............oBLLSSSSSSSSSSCLLCCo...............oLLSSSSSSSSSSSLLCo...............oLLLFFSSSSSSSoooLLo...............oLLoFFooooooo.oFLLo...............oLLoFFo.......oFLLo...............oLLooFFo......oFLPPo.............oLPPooFo.......oFFPPo..............oPPo.o.........oooo................oo.........................",
    walk2: "......................oo....oo.........................oRRo..oRRo......oo................oRRooooRRo.....oTTo...............oIRRHHRRIo.....oTTo...............oRHHHHHHRo....oTTo................oHHHHHHHHo....oTTo................oHGHHHHGHo....oTTo...............oHHEHHHHEHHo...oTTo.......ooooooo.oHHHHHHHHHHo...oTTTo...oooBBBBBBBoCHHHHHNHHHHo....oTTooooBBBBBBBBBBCCCHHHMMMHHo.....oTTTTBBBBBBBBBBBBCCCCCHHMHoo.......oTTBBBBBBBBBBBBBCCCCCCCoo..........ooBBBBBBBBBBBBBCCCCCCCo............oBBBBBBSSSSSSSCCCCCCCo.............oBLLSSSSSSSSSSCLLCCo...............oLLSSSSSSSSSSSLLCFo................oLLoSSSSSSSoLLLFFo...............oFLLoooooooooLLoFFo...............oFLLo.......oLLoFFo...............oFLPPo......oLLooFFo..............oFFPPo.....oLPPooFo................oooo.......oPPo.o.............................oo............",
    sleep: "......................................................................................................................................................................................................................................................................................................................................oo....oo.........................oRRo..oRRo........................oRRooooRRo...............ooooooooooIRRHHRRIo............oooSBBBBBBBBBRHHHHHHRo...........oSSSSSBBBBBBBBHHHHHHHHo..........oSSSSSSSBBBBBBBHHHHHHHHo.........oSSSSSSSSBBBBBBHKKHHHHKKHo........oBSSSSSSBBBBBBBHHHHHHHHHHo.......oTTBSSSSBBBBBBBBHHHHHNHHHHo.......oTTTBSSSSSSSSSSBBHHHMMMHHo.........oTTTTSSSSSSSSSSSCCHHMHoo...........oTTTTTTTTTTTTTTPPPPoo..............oooTTTTTTTTTTToooo...................ooooooooooo..............",
  },
  millie: {
    sit: "................................................o.....o..........................oRo...oRo.........................oIRoooRIo........................oRRRHHHRRRo.......................oRHHHHHHHRo.......................oHHHHHHHHHo.......................oHHGHHHGHHo.......................oHHEHHHEHHo......................oHHHHHHHHHHHo.....................oHHHHHNHHHHHo.....................ooHHHHHHHHHo.....................oBCCCHHHHHCCCo...................oBBCCCCCCCCCCCo....oo.............oBBBBCCCCCCCBBo...oTTo............oBBBBCCCCCCCBBo...oTTo............oBBBBCCCCCCCBBo..oTTTo...........oBSSSSSCCCCCBBBo..oTTTo..........oBBSSSSSLLoLLBBBo.oTTTTo..........oBSSSSSSLLoLLBBBooTTTTo............oBSSSSSLLoLLBBTTTTTTTo.............oSSSSSPPoPPTTTTTTTTo...............oooBBPPoPPoTTTTToo...................ooooooo.ooooo........",
    walk1: ".....................oRo....oRo......ooo...............oRRo..oRRo.....oTTTo..............oIRRooRRIo.....oTTTo..............oRRHHHHRRo....oTTTTo..............oRHHHHHHRo....oTTTo...............oHHHHHHHHo....oTTTo..............oHHGHHHHGHHo..oTTTTo..............oHHEHHHHEHHo..oTTTTo....ooooooooooCHHHHHHHHHHo...oTTTo..ooBBBBBBBBBCCHHHHHNHHHHo...oTTTTooBBBBBBBBBBCCCCHHHHHHHHo.....oTTTTBBBBBBBBBBBCCCCCHHHHHHo......oTTTBBBBBBBBBBBBCCCCCCCCCoo........ooTBBBBBBBBBBBBCCCCCCCCCo...........oBBBBBBBBBBBBBCCCCCCCo.............oBLLSSSSSSSSSSCLLCCo...............oLLSSSSSSSSSSSLLCo...............oLLLSSSSSSSSSSSoLLo...............oLLoFFoooooooooFLLo...............oLLoFFo.......oFLLo...............oLLooFFo......oFLPPo.............oLPPooFo.......oFFPPo..............oPPo.o.........oooo................oo.........................",
    walk2: ".....................oRo....oRo......ooo...............oRRo..oRRo.....oTTTo..............oIRRooRRIo.....oTTTo..............oRRHHHHRRo....oTTTTo..............oRHHHHHHRo....oTTTo...............oHHHHHHHHo....oTTTo..............oHHGHHHHGHHo..oTTTTo..............oHHEHHHHEHHo..oTTTTo....ooooooooooCHHHHHHHHHHo...oTTTo..ooBBBBBBBBBCCHHHHHNHHHHo...oTTTTooBBBBBBBBBBCCCCHHHHHHHHo.....oTTTTBBBBBBBBBBBCCCCCHHHHHHo......oTTTBBBBBBBBBBBBCCCCCCCCCoo........ooTBBBBBBBBBBBBCCCCCCCCCo...........oBBBBBBBBBBBBBCCCCCCCo.............oBLLSSSSSSSSSSCLLCCo...............oLLSSSSSSSSSSSLLCFo................oLLSSSSSSSSSLLLFFo...............oFLLoooooooooLLoFFo...............oFLLo.......oLLoFFo...............oFLPPo......oLLooFFo..............oFFPPo.....oLPPooFo................oooo.......oPPo.o.............................oo............",
    sleep: "....................................................................................................................................................................................................................................................................................................o......o.........................oRo....oRo........................oRRo..oRRo........................oIRRooRRIo...............ooooooooooRRHHHHRRo............oooSBBBBBBBBBRHHHHHHRo...........oSSSSSBBBBBBBBHHHHHHHHo..........oSSSSSSSBBBBBBHHHHHHHHHHo........oSSSSSSSSBBBBBBHKKHHHHKKHo.......oTTSSSSSSBBBBBBBHHHHHHHHHHo......oTTTTSSSSBBBBBBBBHHHHHNHHHHo......oTTTTTSSSSSSSSSSBCHHHHHHHHo........oTTTTTTTSSSSSSSSTCHHHHHHo..........oTTTTTTTTTTTTTTTPPPPooo............ooTTTTTTTTTTTTTTToo.................oooTTTTTTTToooo............",
  },
};
const PAL = {
  cookie: { o: "#1C1310", R: "#3A2A22", I: "#6B4A3E", H: "#3D2C24", E: "#9FD4F5", G: "#4F86B0", K: "#A08068", N: "#22160F", M: "#F7F2EA", C: "#F7F2EA", B: "#B0845A", S: "#94693F", F: "#8A6242", T: "#3D2C24", L: "#B0845A", P: "#F7F2EA" },
  millie: { o: "#1C1310", R: "#33241D", I: "#6B4A3E", H: "#3A2A22", E: "#9FD4F5", G: "#4F86B0", K: "#A08068", N: "#22160F", M: "#3A2A22", C: "#E3CDA9", B: "#C29D76", S: "#A17C58", F: "#2E211B", T: "#3A2A22", L: "#4A362B", P: "#3A2A22" },
};
const CW = 34, CH = 24, SAY_MS = 120000, SECRET_MS = 90000, SLOT = 20 * 60000, HOUR = 3600000;
const HEART = [".pp.pp.", "ppppppp", "ppppppp", ".ppppp.", "..ppp..", "...p..."];
const WORDS = { cookie: { sit: "sentadinho", walk: "passeando", play: "brincando", sleep: "cochilando" }, millie: { sit: "acordada", walk: "passeando", play: "passeando", sleep: "dormindo" } };
const SHORT = { cookie: { sit: "sentado", walk: "passeia", play: "brinca", sleep: "cochila" }, millie: { sit: "acordada", walk: "passeia", play: "passeia", sleep: "dorme" } };
const NAMES = { cookie: "Cookie", millie: "Millie" };
// datas especiais, "MM/DD". Para pôr aniversários, acrescente aqui: "03/14": "Feliz aniversário, Cookie!"
const SPECIAL = { "12/24": "Feliz Natal!", "12/25": "Feliz Natal!", "12/31": "Feliz Ano Novo!", "01/01": "Feliz Ano Novo!", "06/12": "Feliz Dia dos Namorados!" };
const TOYS = ["bolinha", "novelo", "borboleta", "caixa", "briga"];
const TOY_WORD = { bolinha: "com a bolinha", novelo: "com o novelo", borboleta: "caça borboleta", caixa: "na caixa", briga: "brigando" };
const TOY_SHORT = { bolinha: "bolinha", novelo: "novelo", borboleta: "borboleta", caixa: "na caixa", briga: "briga" };
const HUNGRY_MS = 6 * HOUR, GRUMPY_MS = 40 * 60000;
const HAT = ["......ww.", ".....rr..", "....rrrr.", "...rrrrr.", "..rrrrrr.", ".wwwwwwww"];
const FLY = ["yy.yy", "ypypy", ".ppp.", "yy.yy"];
// o céu de cada hora: [céu, cama, tinta sobre o céu]
const SKY = { dawn: P("#F6CFB4", "#2A1F3D"), day: P("#BFE0F7", "#16233F"), dusk: P("#F2A97E", "#2B1B33"), night: P("#1B2547", "#111934") };
const BED = { dawn: P("#FBF3EC", "#3A3352"), day: P("#F4F1EA", "#2A3352"), dusk: P("#FBEFE6", "#3B2C45"), night: P("#3A4570", "#252E4F") };
const SKY_INK = { dawn: P("#2A1830", "#F2F5FA"), day: P("#0F2238", "#F2F5FA"), dusk: P("#2A1020", "#F2F5FA"), night: P("#F2F5FA", "#F2F5FA") };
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
const grumpyOn = ctx => ctx.now < (ctx.state.grumpy || 0);
const hungryOn = ctx => !isNight(ctx) && ctx.now - (ctx.state.fed || 0) > HUNGRY_MS && ctx.now >= (ctx.state.treat || 0);
const secretOn = ctx => ctx.now - (ctx.state.secret || 0) < SECRET_MS;
const fresh = (ctx, who) => { const q = ctx.state.say?.[who]; return q && ctx.now - q.at < SAY_MS ? q : null; };
const poseOf = (ctx, who) => {
  const s = ctx.state;
  if (secretOn(ctx) || ctx.now < (s.treat || 0)) return "sit";
  if (playingOn(ctx) && (who === "cookie" || toyOf(ctx) === "briga")) return "play";
  if (isNight(ctx)) return "sleep";
  const r = rand(Math.floor(ctx.now / HOUR) * 2 + (who === "cookie" ? 1 : 2));
  return who === "cookie" ? (r < 0.3 ? "sit" : r < 0.75 ? "walk" : "sleep") : (r < 0.72 ? "sleep" : r < 0.9 ? "sit" : "walk");
};
// onde cada um está, de 0 (esquerda) a 1 (direita)
const placeOf = (ctx, who, at = ctx.now) => {
  const s = ctx.state, pose = poseOf(ctx, who);
  if (secretOn(ctx) || ctx.now < (s.treat || 0) || (isNight(ctx) && pose === "sleep")) return who === "cookie" ? 0.3 : 0.7;
  if (pose === "play" && toyOf(ctx) === "briga") return who === "cookie" ? 0.36 : 0.64;
  if (who === "cookie" && pose === "play") return s.ballX > 0.5 ? 0.72 : 0.28;
  if (who === "millie") return 0.15 + 0.7 * rand(Math.floor(at / (3 * HOUR)) + 99);
  return rand(Math.floor(at / (pose === "walk" ? SLOT : HOUR)) + 7);
};
const lineOf = (ctx, who, short) => {
  const q = fresh(ctx, who), pose = poseOf(ctx, who);
  if (q) return "\u201C" + q.t + "\u201D";
  if (who === "millie" && grumpyOn(ctx)) return short ? "brava" : "emburrada";
  if (pose === "play") return (short ? TOY_SHORT : TOY_WORD)[toyOf(ctx)];
  if (hungryOn(ctx) && pose !== "sleep") return "com fome";
  return (short ? SHORT : WORDS)[who][pose];
};
const todayCount = ctx => ctx.state.days?.[dayOf(ctx.now, ctx.timeZone)] || 0;
const note = (ctx, k) => {
  const s = ctx.state, d = dayOf(ctx.now, ctx.timeZone);
  s.log = [{ k, at: ctx.now }, ...(s.log || [])].slice(0, 30);
  if (k === "cookie" || k === "millie") { s.days = { ...(s.days || {}) }; s.days[d] = (s.days[d] || 0) + 1; for (const key of Object.keys(s.days)) if (+key < d - 40) delete s.days[key]; }
};
const say = (ctx, who, text) => { ctx.state.say = { ...(ctx.state.say || {}), [who]: { t: text, at: ctx.now } }; };

const sprite = (who, rows, cell, flip, label) => {
  const pal = PAL[who], data = [];
  for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) data.push(pal[rows[r * CW + (flip ? CW - 1 - c : c)]] || null);
  return Dots({ data, columns: CW, gap: 0, shape: "square", empty: "clear", width: CW * cell, height: CH * cell, label });
};
const heart = (cell, color = LOVE) => Dots({ data: HEART.join("").split("").map(k => (k === "p" ? 1 : null)), columns: 7, gap: 0, shape: "square", color, empty: "clear", width: 7 * cell, height: 6 * cell, label: "Coração" });

// a cena: céu, sol ou lua, estrelas, a cama e os dois gatos andando por ela (só desenho; os carinhos ficam nos botões)
const scene = (ctx, w, h, bed, cell, lite = false) => {
  const s = ctx.state, ph = phaseOf(ctx), cw = CW * cell, ch = CH * cell, span = w - 16 - cw, secret = secretOn(ctx), hc = Math.round(cell * 1.6);
  const at = who => 8 + placeOf(ctx, who) * span;
  let xm = at("millie"), xc = at("cookie");
  const gapMin = secret ? 7 * hc + 8 : 4;
  if (Math.abs(xc - xm) < cw + gapMin) {
    const total = 2 * cw + gapMin, left = Math.min(Math.max((xc + xm + cw) / 2 - total / 2, 8), Math.max(8, w - 8 - total));
    if (xc <= xm) { xc = left; xm = left + cw + gapMin; } else { xm = left; xc = left + cw + gapMin; }
  }
  const pc = poseOf(ctx, "cookie"), pm = poseOf(ctx, "millie");
  const was = 8 + placeOf(ctx, "cookie", ctx.now - SLOT) * span;
  const toy = toyOf(ctx), grumpy = grumpyOn(ctx);
  const facing = { cookie: pc === "walk" ? xc >= was : pc === "play" ? (toy === "briga" ? xm > xc : s.ballX > 0.5) : xm >= xc, millie: grumpy ? xc < xm : xc > xm };
  const frameKey = (who, pose) => pose === "sit" || (pose === "play" && toy === "caixa") ? "sit" : pose === "sleep" ? "sleep" : Math.floor(ctx.now / SLOT) % 2 ? "walk2" : "walk1";
  const frame = (who, pose) => SPR[who][frameKey(who, pose)];
  const top = rows => { for (let r = 0; r < CH; r++) { const row = rows.slice(r * CW, r * CW + CW); if (row.includes("o")) return { r, c: (row.indexOf("o") + row.lastIndexOf("o")) / 2 }; } return { r: 0, c: CW / 2 }; };
  const pix = (rows, colors, cell2) => Dots({ data: rows.join("").split("").map(k => colors[k] || null), columns: rows[0].length, gap: 0, shape: "square", empty: "clear", width: rows[0].length * cell2, height: rows.length * cell2 });
  const happy = who => !!fresh(ctx, who) && !secret;
  const floor = h - Math.max(bed * 0.45, 20), y0 = floor - ch;
  const cat = (who, pose, x) => {
    const hop = happy(who) && pose !== "sleep" ? 3 * cell : 0;
    const rows = frame(who, pose), tp = top(rows), hc0 = facing[who] ? tp.c : CW - 1 - tp.c;
    const hat = xmasOf(ctx) ? box(x + (hc0 - 4.5) * cell, y0 - hop + (tp.r - 4) * cell, 9 * cell, 6 * cell, pix(facing[who] ? HAT : HAT.map(r => [...r].reverse().join("")), { r: "#D7263D", w: "#FFFFFF" }, cell)) : null;
    const mad = who === "millie" && grumpy ? box(x + (hc0 + 3) * cell, Math.max(2, y0 - hop + (tp.r - 6) * cell), 5 * cell, 5 * cell, pix(["r...r", ".r.r.", "..r..", ".r.r.", "r...r"], { r: "#D7263D" }, cell)) : null;
    return [box(x, y0 - hop, cw, ch, Group({ id: who, animation: { curve: "smooth", duration: 1.6, value: Math.round(x) + hop } }, sprite(who, rows, cell, !facing[who], NAMES[who] + ", " + WORDS[who][pose]))),
      hat, mad,
      happy(who) && !mad ? box(x + cw / 2 - 3.5 * cell, Math.max(4, y0 - hop - 7 * cell), 7 * cell, 6 * cell, heart(cell)) : null];
  };
  const sunD = Math.round(Math.min(w, h) * 0.12), sunX = w - 20 - sunD;
  const ballD = Math.round(cell * 6), playing = playingOn(ctx), bowlW = 8 * cell, bowlH = 3 * cell, fed = !hungryOn(ctx);
  const toyX = s.ballX > 0.5 ? w - 8 - ballD : 12 + bowlW;
  const toyNode = !playing ? null : toy === "bolinha" ? box(toyX, floor - ballD, ballD, ballD, Circle({ fill: "#E8475F" }))
    : toy === "novelo" ? box(toyX, floor - ballD, ballD, ballD, Circle({ fill: "#7FB0E8" }), Circle({ stroke: "#3F6FB0", lineWidth: Math.max(1, cell * 0.6), width: ballD * 0.6, height: ballD * 0.6, offset: { x: ballD * 0.2, y: ballD * 0.2 } }))
    : toy === "borboleta" ? box(xc + (s.ballX > 0.5 ? cw - 2 * cell : -3 * cell), Math.max(4, y0 - 8 * cell), 5 * cell, 4 * cell, pix(FLY, { y: "#FFC53D", p: "#8E5BD9" }, cell))
    : toy === "caixa" ? box(xc - cell, floor - ch * 0.45, cw * 0.62, ch * 0.45, Rectangle({ fill: "#C08A4E" }), Rectangle({ fill: "#9A6A36", height: cell * 1.5 }))
    : null;
  const fight = playing && toy === "briga" ? box((xc + xm + cw) / 2 - 4 * cell, Math.max(4, y0 - 2 * cell), 8 * cell, 5 * cell, pix(["y..y...y", ".y.y..y.", "..yyy...", ".y.y.y..", "y...y..y"], { y: "#FFC53D" }, cell)) : null;
  const bowl = lite ? null : box(8, floor - bowlH + cell, bowlW, bowlH, RoundedRectangle({ radius: cell * 1.5, fill: fed ? "#4F86B0" : "#E8475F", label: fed ? "Potinho cheio" : "Potinho vazio" }));
  const party = specialOf(ctx), festive = party || xmasOf(ctx);
  const sx = Math.round(w * 0.5), sprinkle = festive && !lite && w > 300 ? box(sx, 8, w - sx - 8, (h - bed) * 0.55, Dots({ data: Array.from({ length: 96 }, (_, i) => (rand(i * 17 + 3) < (party ? 0.18 : 0.12) ? (party ? ["#FF6B8A", "#FFC53D", "#6FD3A0", "#7FB0E8"][i % 4] : "#FFFFFF") : null)), columns: 16, gap: party ? 0.6 : 0.75, shape: party ? "square" : "circle", empty: "clear", width: w - sx - 8, height: (h - bed) * 0.55, label: party ? "Confete" : "Neve" })) : null;
  const sw = w * 0.5 - 30, stars = ph === "night" ? box(w * 0.42, 20 + sunD + 8, sw, sunD * 1.4, Dots({ data: Array.from({ length: 40 }, (_, i) => (rand(i * 31 + 5) < 0.22 ? 1 : null)), columns: 10, gap: 0.7, shape: "circle", color: "#FFF6D5", empty: "clear", width: sw, height: sunD * 1.4 })) : null;
  return ZStack({ align: "topLeading", width: w, height: h },
    box(0, 0, w, h - bed, Rectangle({ fill: SKY[ph] })),
    box(sunX, 20, sunD, sunD, Circle({ fill: ph === "night" ? "#F5E6B0" : ph === "day" ? "#FFC53D" : "#FF8A3D" })),
    stars,
    box(0, h - bed, w, bed, Rectangle({ fill: BED[ph] })),
    sprinkle, bowl, toy === "borboleta" || toy === "caixa" ? null : toyNode,
    cat("millie", pm, xm), cat("cookie", pc, xc), toy === "borboleta" || toy === "caixa" ? toyNode : null, fight,
    secret ? box((Math.min(xc, xm) + cw + Math.max(xc, xm)) / 2 - 3.5 * hc, y0 + ch * 0.2, 7 * hc, 6 * hc, heart(hc)) : null);
};

widget = {
  layout: 2,
  initialState: { log: [], days: {}, say: {}, play: 0, treat: 0, taps: [], secret: 0, ballX: 0, toy: 0, fed: 0, wakes: [], grumpy: 0 },
  refreshMinutes: 60,
  leftOut: { small: ["play", "treat", "petMillie"] },
  timeline(ctx) {
    const s = ctx.state, out = [], next = Math.floor(ctx.now / SLOT) * SLOT + SLOT;
    for (let i = 0; i < 7; i++) out.push(next + i * SLOT + 1000);
    for (const q of Object.values(s.say || {})) out.push(q.at + SAY_MS + 1000);
    out.push((s.play || 0) + 1000, (s.treat || 0) + 1000, (s.secret || 0) + SECRET_MS + 1000, (s.grumpy || 0) + 1000, (s.fed || 0) + HUNGRY_MS + 1000);
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).slice(0, 9).map(at => ({ at, state: {} }));
  },
  actions: {
    petCookie(ctx) {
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
      if (toyOf(ctx) === "briga" && grumpyOn(ctx)) s.toy = 0;
      s.ballX = placeOf(ctx, "cookie") > 0.5 ? 0.1 : 0.9; s.play = ctx.now + 15 * 60000; s.treat = 0; note(ctx, "play");
      const toy = toyOf(ctx);
      say(ctx, "cookie", toy === "briga" ? "rawr!" : toy === "caixa" ? "!!!" : "mrrp!");
      if (toy === "briga") say(ctx, "millie", "hss!");
    },
    treat(ctx) { const s = ctx.state; s.treat = ctx.now + 10 * 60000; s.fed = ctx.now; s.play = 0; s.grumpy = 0; s.wakes = []; note(ctx, "treat"); say(ctx, "cookie", "nhac!"); say(ctx, "millie", "nhac!"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, ph = phaseOf(ctx), secret = secretOn(ctx), n = todayCount(ctx), Wd = ctx.width, Ht = ctx.height;
    const sk = SKY_INK[ph], bk = BED_INK[ph];
    const tx = (str, font, weight, color, o = {}) => Text(String(str), { font, weight, color, lineLimit: 1, ...o });
    const root = (ground, ink) => ({ containerBackground: { linear: [ground, ground] }, tint: LOVE, color: ink, design: "rounded", lineGap: 3, fullBleed: true, padding: 0, ...FULL });
    const status = (who, font, short, ink = sk) => VStack({ align: "leading", spacing: 0 },
      HStack({ spacing: 6 }, tx(NAMES[who], font, "semibold", ink), tx(secret ? (who === "cookie" ? "te amo" : short ? "também" : "eu também") : lineOf(ctx, who, short), font, "regular", secret ? LOVE : fade(ink, "C0"), { minScale: 0.8 })));
    const iconBtn = (icon, label, action) => Button({ action, style: "plain" }, Icon(icon, { label, font: 17, style: "fill", color: sk, width: 32, height: 32, background: fade(sk, "26"), clip: "circle" }));
    const iconBtn2 = (icon, label, action) => Button({ action, style: "plain" }, Icon(icon, { label, font: 17, style: "fill", color: BED_INK[ph], width: 36, height: 36, background: fade(BED_INK[ph], "26"), clip: "circle" }));
    const party = specialOf(ctx);
    const countText = (font, color) => party ? tx(party, font, "bold", LOVE) : tx(n === 1 ? "1 carinho hoje" : n + " carinhos hoje", font, "semibold", color, { contentTransition: "numericText" });

    if (f === "small")   // cena em cima, faixa da cama embaixo com um único botão: carinho no Cookie (7 seguidos = segredo)
      return VStack({ spacing: 0, ...root(BED[ph], BED_INK[ph]) }, scene(ctx, Wd, Ht - 76, 14, 1.6, true),
        HStack({ spacing: 8, height: 76, padding: { leading: 20, trailing: 16, bottom: 4 }, maxWidth: "infinity" },
          VStack({ align: "leading", spacing: 4, maxWidth: "infinity", frameAlign: "leading" }, tx("Cookie", 13, "semibold", bk),
            tx(secret ? "te amo" : lineOf(ctx, "cookie", true), 13, "regular", secret ? LOVE : fade(bk, "C0"))),
          iconBtn2("paw-print", "Carinho no Cookie", "petCookie")));
    if (f === "medium") {
      const pw = 112, sw = Wd - pw;
      return HStack({ spacing: 0, ...root(BED[ph], BED_INK[ph]) },
        ZStack({ align: "topLeading", width: sw, height: Ht }, scene(ctx, sw, Ht, 44, 2.2),
          VStack({ align: "leading", spacing: 6, padding: { top: 20, leading: 20 } }, status("cookie", 15, true), status("millie", 15, true), countText(13, fade(sk, "C0")))),
        Grid({ spacing: 8, width: pw, maxHeight: "infinity", padding: { leading: 12, trailing: 20 } },
          GridRow(iconBtn2("paw-print", "Carinho no Cookie", "petCookie"), iconBtn2("heart", "Carinho na Millie", "petMillie")),
          GridRow(iconBtn2("tennis-ball", "Brincar com o Cookie", "play"), iconBtn2("fish", "Dar petisco", "treat"))));
    }
    const { t, second, main, quiet } = system({ ground: BED[ph], ink: bk, gray: fade(bk, "B3"), accent: LOVE });
    const names = w => HStack({ spacing: 8, width: w }, ["cookie", "millie"].map(who => Button({ action: who === "cookie" ? "petCookie" : "petMillie", style: "plain", maxWidth: "infinity" },
      HStack({ spacing: 10, padding: { horizontal: 12 }, height: 56, maxWidth: "infinity", background: fade(bk, "24"), cornerRadius: 14 },
        Icon(who === "cookie" ? "paw-print" : "heart", { font: 17, style: "fill", color: LOVE, label: "Carinho " + (who === "cookie" ? "no Cookie" : "na Millie") }),
        VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" }, t(NAMES[who], 15, "semibold"),
          secret ? t(who === "cookie" ? "te amo" : "eu também", 15, "semibold", { color: LOVE }) : second(lineOf(ctx, who, true), 15))))));
    const buttons = w => HStack({ spacing: 8, width: w + 8, margin: { horizontal: -4 } }, main("Brincar", "play", undefined, { icon: "tennis-ball", maxWidth: "infinity" }), quiet("Petisco", "treat", undefined, { icon: "fish", maxWidth: "infinity" }));
    const week = w => {
      const today = dayOf(ctx.now, ctx.timeZone), days = daysFrom(today - 6, 7), vals = days.map(d => s.days?.[d] || 0), max = Math.max(1, ...vals), bw = 14, bh = 56, col = (w - 6 * 8) / 7;
      return VStack({ align: "leading", spacing: 8, width: w }, t("Carinhos da semana", 15, "semibold"),
        HStack({ spacing: 8, align: "bottom" }, days.map((d, i) => VStack({ spacing: 4, width: col },
          t(String(vals[i]), 13, "semibold", { color: vals[i] ? bk : fade(bk, "66") }),
          ZStack({ align: "bottom", width: bw, height: bh }, Capsule({ fill: vals[i] > 0 || d === today ? LOVE : fade(bk, "33"), width: bw, height: Math.max(bw, (vals[i] / max) * bh) })),
          t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, d === today ? "bold" : "regular", { color: d === today ? bk : fade(bk, "B3") })))));
    };
    const overlay = VStack({ align: "leading", padding: { top: 20, leading: 20 } }, countText(15, sk));
    if (f === "extraWide") {
      const sw = Math.round(Wd * 0.56), pw = Wd - sw - 40;   // pw: o miolo do painel, sem as margens
      return HStack({ spacing: 0, align: "top", ...root(BED[ph], bk) },
        ZStack({ align: "topLeading", width: sw, height: Ht }, scene(ctx, sw, Ht, 70, 3.6), overlay),
        VStack({ align: "leading", spacing: 16, maxWidth: "infinity", maxHeight: "infinity", padding: { vertical: 20, horizontal: 20 } }, names(pw), week(pw), Spacer({ minLength: 0 }), buttons(pw)));
    }
    const w = Wd - 40, xl = f === "extraLarge", sh = Ht - 172 - (xl ? 138 : 0);
    return VStack({ spacing: 0, ...root(BED[ph], bk) },
      ZStack({ align: "topLeading", width: Wd, height: sh }, scene(ctx, Wd, sh, 44, 3.6), overlay),
      VStack({ align: "leading", spacing: 12, padding: { top: 16, horizontal: 20, bottom: 20 }, maxHeight: "infinity" }, names(w), xl ? week(w) : null, Spacer({ minLength: 0 }), buttons(w)));
  },
};
